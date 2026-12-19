import {
  SmartSpectraSDK,
  ProcessingStatus,
  ValidationCode,
} from "@smartspectra/node-sdk/renderer";
import { decodeMetrics } from "@smartspectra/node-sdk/messages";
import { Signal, type Phase } from "./signal.ts";
declare global {
  interface Window {
    cameraKey: () => Promise<string | null>;
    __smartspectraBridge?: unknown;
  }
}
export type TrialSample = {
  sampleMs: number;
  receivedMs: number;
  value: number;
  stable: boolean;
  filteredValue: number | null;
  calibrationSlope: number;
  validationCode: number;
  validAtMs: number;
  running: boolean;
  phase: Phase;
  edge: Phase;
};
async function waitForSteadyFps(
  video: HTMLVideoElement,
  current: () => boolean,
) {
  const rVfc = (
    video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: (now: number) => void) => number;
    }
  ).requestVideoFrameCallback;
  if (typeof rVfc !== "function") return;
  await new Promise<void>((resolve) => {
    let start = 0,
      frames = 0;
    const deadline = setTimeout(resolve, 4000);
    const step = (now: number) => {
      if (!current()) {
        clearTimeout(deadline);
        resolve();
        return;
      }
      if (!start) start = now;
      frames++;
      const elapsed = now - start;
      if (elapsed >= 700) {
        const fps = (frames * 1000) / elapsed;
        if (fps >= 24) {
          clearTimeout(deadline);
          resolve();
          return;
        }
        start = now;
        frames = 0;
      }
      rVfc.call(video, step);
    };
    rVfc.call(video, step);
  });
}

export class Camera {
  onChest?: (t:number, filtered:number|null, scale:number)=>void;
  observe?: (point: TrialSample) => void;
  onSignalLoss?: () => void;
  signal = new Signal();
  stats = this.newStats();
  private newStats() {
    return {
      packets: 0,
      previewFps: null as number | null,
      renderFps: null as number | null,
      previewDropped: 0,
      repeated: 0,
      stale: 0,
      future: 0,
      rateConfidence: null as number | null,
      rateAt: 0,
      samples: 0,
      stable: 0,
      validation: 0,
      latest: 0,
      lastPacket: 0,
      interval: 0,
      quality: -1,
      running: false,
    };
  }
  status = "Camera off";
  sdk?: SmartSpectraSDK;
  stream?: MediaStream;
  active = false;
  preview?: HTMLVideoElement;
  private generation = 0;
  async start(
    video: HTMLVideoElement,
    emit: (p: Phase, t: number) => void,
    sessionKey = "",
    source = "default",
  ) {
    if (typeof window === "undefined" || !window.cameraKey || !window.__smartspectraBridge) {
      this.stop("Launch with Electron (npm start) for live SmartSpectra camera");
      return;
    }
    if (this.active) return;
    const id = ++this.generation;
    this.active = true;
    const stats = (this.stats = this.newStats());
    this.status = "Checking camera access…";
    const s = (this.signal = new Signal());
    const current = () => id === this.generation;
    try {
      const configuredKey = await window.cameraKey();
      if (!current()) return;
      if (configuredKey === null)
        return this.stop(
          "SmartSpectra camera runtime unavailable on this installation",
        );
      const apiKey = sessionKey || configuredKey;
      if (!apiKey)
        return this.stop(
          "Enter your Presage API key, then choose Allow camera",
        );
      const sdk = (this.sdk = new SmartSpectraSDK({
        apiKey,
        enableTelemetry: false,
        enableAccumulatedOutput: false,
      }));
      const attach = (stream: MediaStream) => {
        if (!current()) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        this.preview = video;
        this.stream = stream;
        video.srcObject = stream;
        void video.play?.().catch(() => {});
        stream.getVideoTracks()[0].onended = () => {
          if (current()) this.stop("Camera lost · reconnect and retry");
        };
      };
      sdk.on("streamAvailable", attach);
      sdk.on("processingStatus", (code) => {
        stats.running = s.running = code === ProcessingStatus.kRunning;
        if (!current()) return;
        if (!s.running) {
          s.invalidate();
          this.onSignalLoss?.();
        }
        if (current() && code === ProcessingStatus.kError)
          this.stop("Processing failed · check key and connection");
      });
      sdk.on("validationStatus", (code, us, hint) => {
        if (!current()) return;
        stats.validation++;
        stats.quality = code;
        const t = Number(us) / 1000;
        if (
          code !== ValidationCode.kOk ||
          !Number.isFinite(t) ||
          t > Date.now() + 80
        ) {
          s.invalidate();
          this.onSignalLoss?.();
          this.status = hint || "Reframe face and chest";
        } else {
          s.validAt = t;
          this.status = "Waiting for stable chest signal";
        }
      });
      sdk.on("metrics", (buf) => {
        if (!current()) return;
        try {
          const breathing = decodeMetrics(buf).breathing;
          const samples = breathing?.upperTrace ?? [];
          for (const rate of breathing?.rate ?? []) {
            const stamp = Number(rate.timestamp) / 1000;
            if (stamp > stats.rateAt) {
              stats.rateAt = stamp;
              stats.rateConfidence = rate.confidence ?? null;
            }
          }
          let event: Phase = "unknown";
          const now = Date.now();
          if (stats.lastPacket) stats.interval = now - stats.lastPacket;
          stats.lastPacket = now;
          stats.packets++;
          for (const p of [...samples].sort((a,b)=>Number(a.timestamp)-Number(b.timestamp))) {
            const stamp = Number(p.timestamp) / 1000;
            if (!Number.isFinite(stamp) || stamp > now + 80) {
              stats.future++;
              continue;
            }
            if (stamp <= stats.latest) {
              stats.repeated++;
              continue;
            }
            stats.latest = stamp;
            stats.samples++;
            if (now - stamp >= 1200) stats.stale++;
            if (p.stable) stats.stable++;
            const edge = s.sample(
              Number(p.timestamp) / 1000,
              Number(p.value),
              p.stable === true,
              now,
            );
            this.onChest?.(stamp, s.ready(now) && s.last===stamp ? s.points.at(-1)?.y ?? null : null,s.threshold/.23);
            this.observe?.({
              sampleMs: stamp,
              receivedMs: now,
              value: Number(p.value),
              stable: p.stable === true,
              filteredValue:
                s.ready(now) && s.last === stamp
                  ? (s.points.at(-1)?.y ?? null)
                  : null,
              calibrationSlope: s.threshold / 0.23,
              validationCode: stats.quality,
              validAtMs: s.validAt,
              running: s.running,
              phase: s.ready(now) ? s.phase : "unknown",
              edge,
            });
            if (edge !== "unknown") event = edge;
          }
          if (event !== "unknown" && s.phase === event && s.ready(now))
            emit(event, s.edge);
        } catch {
          s.invalidate();
          this.onSignalLoss?.();
          this.status = "Unreadable signal";
        }
      });
      sdk.on("error", (_code, message) => {
        if (current())
          this.stop(
            message
              ? "SDK error: " + String(message).slice(0, 90)
              : "SDK error · check access and retry",
          );
      });
      if (source !== "default") {
        // Device labels can be hidden until the OS has granted camera access.
        const list = () => navigator.mediaDevices.enumerateDevices();
        let inputs = await list();
        if (
          inputs.some((d) => d.kind === "videoinput" && !d.label) &&
          current()
        ) {
          const permissionStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          try {
            inputs = await list();
          } finally {
            permissionStream.getTracks().forEach((track) => track.stop());
          }
        }
        if (!current()) return;
        const chosen =
          source === "iriun"
            ? inputs.find(
                (d) => d.kind === "videoinput" && /iriun/i.test(d.label),
              )
            : source === "builtin"
              ? inputs.find(
                  (d) =>
                    d.kind === "videoinput" &&
                    !/iriun|virtual|obs/i.test(d.label),
                ) ?? inputs.find((d) => d.kind === "videoinput")
              : inputs.find(
                  (d) => d.kind === "videoinput" && d.deviceId === source,
                );
        if (!chosen)
          return this.stop(
            source === "iriun"
              ? "Iriun Webcam is unavailable. Connect the phone and reopen camera setup."
              : "Selected camera is unavailable. Choose another camera and retry.",
          );
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            deviceId: { exact: chosen.deviceId },
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30, min: 25 },
          },
        });
        attach(stream);
        if (!current()) return;
        this.status = "Stabilizing camera frame rate…";
        await waitForSteadyFps(video, current);
        if (!current()) return;
        sdk.useMediaStream(stream);
      }
      this.status = "Starting camera & SmartSpectra…";
      await sdk.start();
    } catch (err) {
      if (current()) {
        const detail =
          err instanceof Error ? err.message || err.name : String(err || "");
        this.stop(
          detail
            ? "Camera unavailable: " + detail.slice(0, 90)
            : "Camera unavailable · check camera permissions and key",
        );
      }
    }
  }
  stop(message = "Camera off") {
    ++this.generation;
    this.active = false;
    this.status = message;
    this.stats = this.newStats();
    this.signal = new Signal();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    const sdk = this.sdk;
    this.sdk = undefined;
    if (this.preview) this.preview.srcObject = null;
    this.preview = undefined;
    sdk?.destroy();
  }
}

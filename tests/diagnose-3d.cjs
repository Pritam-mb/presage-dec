const { _electron } = require("playwright-core");
const { writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");

function analyzePage(analyzer) {
  return async (page, label) => {
    const buf = await page.screenshot();
    const b64 = buf.toString("base64");
    const stats = await analyzer.evaluate(async (data) => {
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = "data:image/png;base64," + data;
      });
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const { data: px } = ctx.getImageData(0, 0, c.width, c.height);
      const cols = new Set();
      let sumR = 0,
        sumG = 0,
        sumB = 0;
      for (let i = 0; i < px.length; i += 4) {
        sumR += px[i];
        sumG += px[i + 1];
        sumB += px[i + 2];
        cols.add(
          (px[i] >> 3) + "," + (px[i + 1] >> 3) + "," + (px[i + 2] >> 3),
        );
      }
      const n = px.length / 4;
      // 6x4 grid of average colors
      const grid = [];
      const gw = 6,
        gh = 4;
      for (let gy = 0; gy < gh; gy++) {
        const row = [];
        for (let gx = 0; gx < gw; gx++) {
          let r = 0,
            g = 0,
            b = 0,
            cnt = 0;
          const x0 = Math.floor((gx / gw) * c.width);
          const x1 = Math.floor(((gx + 1) / gw) * c.width);
          const y0 = Math.floor((gy / gh) * c.height);
          const y1 = Math.floor(((gy + 1) / gh) * c.height);
          for (let y = y0; y < y1; y += 2) {
            for (let x = x0; x < x1; x += 2) {
              const i = (y * c.width + x) * 4;
              r += px[i];
              g += px[i + 1];
              b += px[i + 2];
              cnt++;
            }
          }
          row.push(
            "#" +
              [r / cnt, g / cnt, b / cnt]
                .map((v) => Math.round(v).toString(16).padStart(2, "0"))
                .join(""),
          );
        }
        grid.push(row);
      }
      // ASCII luminance map
      const ch = " .:-=+*#%@";
      const aw = 60,
        ah = 24;
      const ascii = [];
      for (let ay = 0; ay < ah; ay++) {
        let line = "";
        for (let ax = 0; ax < aw; ax++) {
          let l = 0,
            cnt = 0;
          const x0 = Math.floor((ax / aw) * c.width);
          const x1 = Math.floor(((ax + 1) / aw) * c.width);
          const y0 = Math.floor((ay / ah) * c.height);
          const y1 = Math.floor(((ay + 1) / ah) * c.height);
          for (let y = y0; y < y1; y += 2) {
            for (let x = x0; x < x1; x += 2) {
              const i = (y * c.width + x) * 4;
              l += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
              cnt++;
            }
          }
          const v = l / cnt;
          line +=
            ch[Math.min(ch.length - 1, Math.floor((v / 255) * ch.length))];
        }
        ascii.push(line);
      }
      return {
        w: c.width,
        h: c.height,
        mean: [
          Math.round(sumR / n),
          Math.round(sumG / n),
          Math.round(sumB / n),
        ],
        colors: cols.size,
        grid,
        ascii,
      };
    }, b64);
    const file = join(tmpdir(), "diag-" + label + ".png");
    writeFileSync(file, buf);
    console.log("\n== " + label + " ==", file);
    console.log(JSON.stringify(stats));
    if (stats.grid)
      for (const row of stats.grid) console.log("  " + row.join(" "));
    return stats;
  };
}

(async () => {
  const analyzerApp = await _electron.launch({ args: ["tests/window.cjs"] });
  const analyzer = await analyzerApp.firstWindow();
  const app = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const p = await app.firstWindow();
    const errors = [];
    p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning")
        errors.push(m.type() + ": " + m.text());
    });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(700);

    const shoot = analyzePage(analyzer);
    await shoot(p, "foundry");
    await p.click("#ad-start");
    await p.waitForSelector('[data-rig="loaded"]');
    const gl = await p.evaluate(() => {
      const c = document.querySelector("#ad-stage canvas");
      if (!c) return { present: false };
      const ctx =
        c.getContext("webgl2") ||
        c.getContext("webgl") ||
        c.getContext("experimental-webgl");
      return {
        present: true,
        width: c.width,
        height: c.height,
        cssWidth: getComputedStyle(c).width,
        cssHeight: getComputedStyle(c).height,
        ctx: !!ctx,
        renderer: ctx
          ? (() => {
              const ext = ctx.getExtension("WEBGL_debug_renderer_info");
              return ext
                ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)
                : "unknown";
            })()
          : null,
      };
    });
    console.log("GL:", JSON.stringify(gl));

    const rect = await p.evaluate(() => {
      const ids = [
        "#ad-stage",
        "#expedition",
        ".ad-overlay-title",
        ".ad-footer",
      ];
      const out = {};
      for (const id of ids) {
        const el = document.querySelector(id);
        if (!el) {
          out[id] = null;
          continue;
        }
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        out[id] = {
          x: Math.round(r.x),
          y: Math.round(r.y),
          w: Math.round(r.width),
          h: Math.round(r.height),
          hidden: el.hidden,
          display: s.display,
          visibility: s.visibility,
          opacity: s.opacity,
          z: s.zIndex,
        };
      }
      return out;
    });
    console.log("RECTS:", JSON.stringify(rect, null, 2));

    if (!gl.ctx) throw new Error("Missing WebGL context");
    const performance = await p.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0;
          requestAnimationFrame((start) => {
            function frame(ms) {
              frames++;
              if (ms - start >= 4000)
                resolve({
                  frames,
                  ms: ms - start,
                  fps: (frames * 1000) / (ms - start),
                });
              else requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
          });
        }),
    );
    console.log("KEYBOARD", performance);
    await shoot(p, "chapter1");
    await p.evaluate(() => {
      document
        .querySelectorAll(
          ".ad-top,.ad-footer,.ad-overlay-title,[data-station],#ad-clock",
        )
        .forEach((el) => (el.style.visibility = "hidden"));
    });
    await shoot(p, "chapter1-world-only");
    console.log("\nERRORS/WARNINGS:", errors.length ? errors : "none");
  } finally {
    await app.close();
    await analyzerApp.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

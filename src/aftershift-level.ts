export type Era = "night" | "dawn";
export type Surface = {
  x: number;
  y: number;
  w: number;
  kind: "roof" | "tram" | "sign" | "floor";
  era?: Era;
};
const surfaces: Surface[] = [];
function span(
  x: number,
  y: number,
  w: number,
  kind: Surface["kind"] = "roof",
  era?: Era,
) {
  surfaces.push({ x, y, w, kind, era });
}
// Shared roofs are safe places to stop and inspect the other moment.
span(0, 258, 400);
span(452, 244, 220);
span(732, 227, 260);
span(1052, 239, 205);
span(1320, 220, 225);
span(1600, 211, 310);
span(1945, 211, 250, "tram", "night");
span(2240, 211, 330);
// From the balcony the neon signs and the crashed tram lead to the same tower.
span(2630, 186, 98, "sign", "night");
span(2795, 160, 112, "sign", "night");
span(2974, 143, 106, "sign", "night");
span(3140, 164, 140, "sign", "night");
span(3340, 188, 135, "sign", "night");
span(3540, 205, 165, "sign", "night");
span(2592, 246, 328, "tram", "dawn");
span(2960, 256, 325, "floor", "dawn");
span(3335, 247, 230, "floor", "dawn");
span(3610, 232, 180, "floor", "dawn");
span(3760, 217, 315);
span(4140, 202, 230);
span(4430, 217, 195);
span(4690, 198, 310);
span(5070, 181, 170);
span(5306, 194, 240);
span(5606, 180, 225);
span(5890, 190, 560);
export const skyline: readonly Surface[] = surfaces;
export const checkpoints = [32, 1640, 2280, 3810, 4730, 5940];
export const finishX = 6320;
export class AftershiftRun {
  x = 32;
  y = 258;
  vy = 0;
  vx = 0;
  era: Era = "dawn";
  checkpoint = 0;
  tries = 0;
  route = "";
  finished = false;
  grounded = true;
  private grace = 0.1;
  private buffered = 0;
  jump() {
    this.buffered = 0.14;
  }
  releaseJump() {
    if (this.vy < -160) this.vy = -160;
  }
  shift() {
    if (!this.finished) this.era = this.era === "night" ? "dawn" : "night";
  }
  retry() {
    this.x = checkpoints[this.checkpoint];
    this.y = skyline.find(
      (s) => !s.era && this.x >= s.x && this.x <= s.x + s.w,
    )!.y;
    this.vy = this.vx = this.buffered = 0;
    this.grounded = true;
    this.grace = 0.1;
    this.tries++;
    if (this.checkpoint <= 2) this.route = "";
  }
  step(seconds: number, move: number) {
    if (this.finished) return;
    // Substeps keep narrow ledges and landing checks consistent at low render FPS.
    let remaining = Math.min(0.09, seconds);
    while (remaining > 0 && !this.finished) {
      const dt = Math.min(remaining, 1 / 120);
      remaining -= dt;
      const target = move * 112;
      this.vx +=
        Math.sign(target - this.vx) *
        Math.min(Math.abs(target - this.vx), dt * 1500);
      if (this.buffered > 0 && this.grace > 0) {
        this.vy = -335;
        this.grace = this.buffered = 0;
        this.grounded = false;
      }
      this.buffered -= dt;
      this.grace -= dt;
      const oldY = this.y;
      this.x = Math.max(0, this.x + this.vx * dt);
      this.vy += 790 * dt;
      this.y += this.vy * dt;
      this.grounded = false;
      for (const s of skyline) {
        if (
          (s.era && s.era !== this.era) ||
          this.x + 7 < s.x ||
          this.x - 7 > s.x + s.w
        )
          continue;
        if (this.vy >= 0 && oldY <= s.y + 0.01 && this.y >= s.y) {
          this.y = s.y;
          this.vy = 0;
          this.grounded = true;
          this.grace = 0.095;
          if (s.x >= 2592 && s.x < 3760)
            this.route = s.era === "night" ? "Neon rooftops" : "Tram depot";
          break;
        }
      }
      if (
        this.grounded &&
        this.checkpoint + 1 < checkpoints.length &&
        this.x >= checkpoints[this.checkpoint + 1]
      )
        this.checkpoint++;
      if (this.y > 405) this.retry();
      if (this.grounded && this.x >= finishX) this.finished = true;
    }
  }
}

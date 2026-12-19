export type HallSample = { x: number; signal: number; valve: boolean };
type Frame = {
  tick: number;
  x: number;
  fall: number;
  lift: number;
  echo: readonly HallSample[];
  droppedAt: number;
};
export class HallClock {
  state: Frame = { tick: 0, x: 8, fall: 0, lift: 0, echo: [], droppedAt: 0 };
  private past: Frame[] = [];
  checkpoint = this.state;
  air = 100;
  spent = 0;
  resets = 0;
  rewindSeconds = 0;
  echoes = 0;
  elapsed = 0;
  reachedValve = false;
  won = false;
  private fraction = 0;
  constructor() {
    for (let i = 0; i < 180; i++) this.forward(0);
    this.checkpoint = this.state;
  }
  get press() {
    return (1 + Math.cos((this.state.tick * Math.PI) / 180)) / 2;
  }
  get echo() {
    const s = this.state;
    return s.echo[
      Math.min(s.echo.length - 1, Math.max(0, s.tick - s.droppedAt))
    ];
  }
  drop(track: readonly HallSample[]) {
    if (!track.length) return;
    this.state = {
      ...this.state,
      echo: track.slice(),
      droppedAt: this.state.tick,
    };
    this.echoes++;
  }
  retry() {
    this.state = this.checkpoint;
    this.past = [];
    this.fraction = 0;
    this.air = 100;
    this.resets++;
  }
  private forward(move: number) {
    const s = this.state;
    this.past.push(s);
    if (this.past.length > 1200) this.past.shift();
    const x = Math.min(94, Math.max(2, s.x + move * 0.23));
    const caught = x > 39 && x < 56 && this.press < 0.22;
    const fall = s.fall || caught ? Math.min(1, s.fall + 0.045) : 0;
    const lift =
      this.echo?.valve && x >= 86 && !fall
        ? Math.min(1, s.lift + 1 / 120)
        : Math.max(0, s.lift - 1 / 120);
    this.state = { ...s, tick: s.tick + 1, x: fall ? s.x : x, fall, lift };
    if (!this.reachedValve && x >= 62 && !fall) {
      this.checkpoint = this.state;
      this.reachedValve = true;
    }
    if (lift >= 1) this.won = true;
  }
  advance(dt: number, speed: number, move: number, onForward: () => void) {
    if (this.won) return;
    this.elapsed += dt;
    const drain =
      speed < 0 ? 18 * Math.max(0.25, -speed / 4) : speed === 0 ? 8 : 0;
    this.spent += Math.min(this.air, drain * dt);
    this.air = Math.max(
      0,
      Math.min(100, this.air + (speed > 0 ? 12 : -drain) * dt),
    );
    if (this.air <= 0) {
      this.retry();
      return;
    }
    if (speed < 0) this.rewindSeconds += dt;
    this.fraction += dt * speed * 60;
    while (this.fraction <= -1) {
      this.state = this.past.pop() ?? this.state;
      this.fraction++;
    }
    while (this.fraction >= 1 && !this.won) {
      this.forward(move);
      onForward();
      this.fraction--;
    }
    if (this.state.tick >= 10800) this.retry();
  }
}

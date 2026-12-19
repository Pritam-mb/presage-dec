const { _electron } = require("playwright-core");
const { readFileSync } = require("node:fs");
const { extname } = require("node:path");

const file = process.argv[2];
if (!file) throw new Error("usage: node analyze-image.cjs <file>");
const mime = extname(file).toLowerCase() === ".jpg" ? "image/jpeg" : "image/png";
const b64 = readFileSync(file).toString("base64");

(async () => {
  const app = await _electron.launch({ args: ["tests/window.cjs"] });
  try {
    const p = await app.firstWindow();
    const stats = await p.evaluate(
      async ({ data, mime }) => {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = "data:" + mime + ";base64," + data;
        });
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const { data: px } = ctx.getImageData(0, 0, c.width, c.height);
        let sum = 0;
        const hist = new Array(8).fill(0);
        for (let i = 0; i < px.length; i += 4) {
          const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
          sum += l;
          hist[Math.min(7, Math.floor((l / 255) * 8))]++;
        }
        const n = px.length / 4;
        const ch = " .:-=+*#%@";
        const aw = 60, ah = 24;
        const ascii = [];
        for (let ay = 0; ay < ah; ay++) {
          let line = "";
          for (let ax = 0; ax < aw; ax++) {
            let l = 0, cnt = 0;
            const x0 = Math.floor((ax / aw) * c.width);
            const x1 = Math.floor(((ax + 1) / aw) * c.width);
            const y0 = Math.floor((ay / ah) * c.height);
            const y1 = Math.floor(((ay + 1) / ah) * c.height);
            for (let y = y0; y < y1; y += 2)
              for (let x = x0; x < x1; x += 2) {
                const i = (y * c.width + x) * 4;
                l += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
                cnt++;
              }
            line += ch[Math.min(9, Math.floor(((l / cnt) / 255) * 10))];
          }
          ascii.push(line);
        }
        return {
          w: c.width,
          h: c.height,
          meanLuma: Math.round((sum / n) * 10) / 10,
          hist: hist.map((v) => Math.round((v / n) * 1000) / 10),
          ascii,
        };
      },
      { data: b64, mime },
    );
    console.log(file, "meanLuma=" + stats.meanLuma, "hist%=" + JSON.stringify(stats.hist));
    for (const line of stats.ascii) console.log(line);
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

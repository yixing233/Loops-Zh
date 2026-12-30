// Development only. The extension ships with the rendered PNGs.
const { Resvg } = require("@resvg/resvg-js");
const fs = require("node:fs");
const path = require("node:path");
const manifest = require("../extension/manifest.json");
const output = path.resolve(__dirname, "../extension/icons");
fs.mkdirSync(output, { recursive: true });

for (const lang of ["zh", "en"]) {
  const svg = fs.readFileSync(path.join(__dirname, lang + ".svg"));
  const sizes = lang === "zh" ? manifest.icons : manifest.action.default_icon;
  for (const size of Object.keys(sizes)) {
    const image = new Resvg(svg, { fitTo: { mode: "width", value: Number(size) } }).render();
    fs.writeFileSync(path.join(output, lang + "-" + size + ".png"), image.asPng());
  }
}

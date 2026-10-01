// Rasterize the two rectangular paths of assets/brand-mark.svg for native app launchers.
const Jimp = require('jimp-compact');
const path = require('node:path');
const root = path.join(__dirname, '..', 'assets');
async function mark(name, background) {
  const image = new Jimp(1024, 1024, background);
  for (const [x, y, width, height] of [[300,270,110,480],[410,640,314,110],[564,300,160,160]]) {
    image.scan(x, y, width, height, function (_x, _y, i) {
      this.bitmap.data[i] = this.bitmap.data[i + 1] = this.bitmap.data[i + 2] = this.bitmap.data[i + 3] = 255;
    });
  }
  await image.writeAsync(path.join(root, name));
}
async function main() {
  await mark('lokal-icon.png', 0xc8102eff);
  await mark('lokal-foreground.png', 0x00000000);
  const icon = await Jimp.read(path.join(root, 'lokal-icon.png'));
  await icon.resize(64, 64).writeAsync(path.join(root, 'lokal-favicon.png'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });

// Rasterizes the brand SVG marks into the PNG/ICO sizes Next.js and mobile
// platforms expect. Run with `npm run generate:icons` after `npm install`.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const appIconSvg = path.join(root, "public/brand/app-icon.svg");
const faviconSvg = path.join(root, "public/brand/favicon.svg");

function buildIco(pngBuffer, size) {
  const iconDir = Buffer.alloc(6);
  iconDir.writeUInt16LE(0, 0); // reserved
  iconDir.writeUInt16LE(1, 2); // type: icon
  iconDir.writeUInt16LE(1, 4); // image count

  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 = 256)
  entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
  entry.writeUInt8(0, 2); // color count
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(pngBuffer.length, 8); // image data size
  entry.writeUInt32LE(iconDir.length + entry.length, 12); // offset

  return Buffer.concat([iconDir, entry, pngBuffer]);
}

async function main() {
  await mkdir(path.join(root, "src/app"), { recursive: true });

  const applePng = await sharp(appIconSvg).resize(180, 180).png().toBuffer();
  await writeFile(path.join(root, "src/app/apple-icon.png"), applePng);

  const icon512 = await sharp(appIconSvg).resize(512, 512).png().toBuffer();
  await writeFile(path.join(root, "public/brand/app-icon-512.png"), icon512);

  const icon192 = await sharp(appIconSvg).resize(192, 192).png().toBuffer();
  await writeFile(path.join(root, "public/brand/app-icon-192.png"), icon192);

  const favicon32 = await sharp(faviconSvg).resize(32, 32).png().toBuffer();
  await writeFile(path.join(root, "src/app/favicon.ico"), buildIco(favicon32, 32));

  console.log("Generated: src/app/apple-icon.png, src/app/favicon.ico, public/brand/app-icon-512.png, public/brand/app-icon-192.png");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

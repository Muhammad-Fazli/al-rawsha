// Generates PNG app icons (triple-arch mark) with zero dependencies.
//   node scripts/make-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BRAND = [0xb4, 0x23, 0x3c];
const WHITE = [255, 255, 255];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, sample) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const SS = 4; // supersampling for anti-aliasing
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const c = sample((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a += 255; }
        }
      const n = SS * SS, o = y * (size * 4 + 1) + 1 + x * 4;
      const cov = a / 255;
      raw[o] = cov ? r / cov : 0; raw[o + 1] = cov ? g / cov : 0; raw[o + 2] = cov ? b / cov : 0; raw[o + 3] = a / n;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Shapes in a 32-unit space (same as favicon.svg).
const arch = (u, v, x0, top) => u >= x0 && u <= x0 + 6 && v <= 25 && (v >= top + 3 || (u - (x0 + 3)) ** 2 + (v - (top + 3)) ** 2 <= 9);
const mark = (u, v) => arch(u, v, 6, 13.5) || arch(u, v, 13, 9.5) || arch(u, v, 20, 13.5);
const rounded = (u, v, r = 9) => {
  const cx = Math.min(Math.max(u, r), 32 - r), cy = Math.min(Math.max(v, r), 32 - r);
  return (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
};

const any = (scale = 1) => (x, y) => {
  // scale < 1 shrinks the mark toward the centre (maskable safe zone)
  const u = 16 + (x * 32 - 16) / scale, v = 16 + (y * 32 - 16) / scale;
  return mark(u, v) ? WHITE : BRAND;
};

mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true });
const out = (n) => new URL(`../public/icons/${n}`, import.meta.url);
const standard = (x, y) => (rounded(x * 32, y * 32) ? (mark(x * 32, y * 32) ? WHITE : BRAND) : null);
writeFileSync(out('icon-192.png'), png(192, standard));
writeFileSync(out('icon-512.png'), png(512, standard));
writeFileSync(out('icon-maskable-512.png'), png(512, any(0.72)));
console.log('icons written');

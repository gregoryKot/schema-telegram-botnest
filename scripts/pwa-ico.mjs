// /favicon.ico просят без ссылки (Bing, Яндекс): контейнер ICO с PNG нескольких размеров внутри.
import sharp from 'sharp';
import { writeFileSync } from 'fs';

export async function writeIco(svg, sizes, path) {
  const images = await Promise.all(
    sizes.map((size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer()),
  );
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2); // тип: иконка
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((size, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4); // плоскости
    head.writeUInt16LE(32, at + 6); // бит на точку
    head.writeUInt32LE(images[i].length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  });
  writeFileSync(path, Buffer.concat([head, ...images]));
  console.log('✓ favicon.ico');
}

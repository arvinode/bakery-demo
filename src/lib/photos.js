import { getImage } from 'astro:assets';

const files = import.meta.glob('../uploads/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });

// Turns "/uploads/cake.jpg" from the dashboard into small, fast WebP versions.
// A missing photo returns null, so it never stops the store from publishing.
export async function photo(path, widths) {
  const file = files['../uploads/' + String(path ?? '').replace(/^\/?uploads\//, '')];
  if (!file) return null;
  const list = widths.filter((w) => w < file.width);
  if (!list.length || list.length < widths.length) list.push(Math.min(file.width, Math.max(...widths)));
  const made = await Promise.all(list.map((width) => getImage({ src: file, width, format: 'webp', quality: 74 })));
  const last = made[made.length - 1];
  return {
    src: last.src,
    srcset: made.map((m, i) => `${m.src} ${list[i]}w`).join(', '),
    width: file.width,
    height: file.height,
  };
}

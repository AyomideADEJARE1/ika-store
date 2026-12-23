// Makes small card-size copies of the bundled product photos: public/img/products/x.webp -> public/img/products/sm/x.webp
// Runs before every build. It skips photos whose small copy is already newer, so it's quick after the first run.
// Photos uploaded through the admin page get their small copy in the browser instead (see shrink() in Admin.tsx).
import { readdir, stat, mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const SRC = "public/img/products";
const OUT = join(SRC, "sm");
const THUMB_WIDTH = 600; // 2-column phone card (~170 CSS px) at 3x density; keep in step with src/img.ts

await mkdir(OUT, { recursive: true });
let made = 0, kept = 0;
for (const name of await readdir(SRC)) {
  if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
  const from = join(SRC, name);
  const to = join(OUT, name.replace(/\.(jpe?g|png)$/i, ".webp"));
  const [a, b] = await Promise.all([stat(from), stat(to).catch(() => null)]);
  if (b && b.mtimeMs >= a.mtimeMs) { kept++; continue; }
  await sharp(from).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(to);
  made++;
}
console.log(`thumbs: ${made} made, ${kept} up to date (${OUT})`);

/**
 * Card-size copies of product photos.
 * - Bundled photos: /img/products/x.webp has /img/products/sm/x.webp (made by scripts/thumbs.mjs at build).
 * - Uploaded photos: /media/…/id.webp has /media/…/id.sm.webp (made in the browser on upload). Older uploads
 *   without one still work: the /media Function falls back to the full photo.
 */
export const THUMB_WIDTH = 600; // keep in step with scripts/thumbs.mjs
const FULL_WIDTH = 1200;

export function thumbOf(src: string): string | null {
  if (src.startsWith("/img/products/") && !src.startsWith("/img/products/sm/")) {
    return src.replace("/img/products/", "/img/products/sm/").replace(/\.(jpe?g|png)$/i, ".webp");
  }
  if (src.startsWith("/media/") && src.endsWith(".webp") && !src.endsWith(".sm.webp")) return src.replace(/\.webp$/, ".sm.webp");
  return null;
}

/** `src`/`srcSet` props for a product card: the browser picks the small copy unless the card is shown large. */
export function cardImage(src: string, sizes: string) {
  const sm = thumbOf(src);
  return sm ? { src: sm, srcSet: `${sm} ${THUMB_WIDTH}w, ${src} ${FULL_WIDTH}w`, sizes } : { src };
}

/** For small fixed-size pictures (cart lines, admin rows): always the small copy. */
export const small = (src: string) => thumbOf(src) ?? src;

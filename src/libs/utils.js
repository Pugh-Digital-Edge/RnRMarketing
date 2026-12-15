export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export function getCurrentYear() {
  return new Date().getFullYear();
}

import { getImage } from "astro:assets";

// The <link> and <img> must use the same candidates, including for a cropped
// mobile scene. Let Astro generate the descriptors and cap them at the source.
export async function getOptimizedImage(image, options = {}) {
  const { widths = [480, 720, 960, 1200, 1600], sizes = "100vw",
    quality = 80, avifQuality = 53, aspect, position = "center" } = options;
  const width = Math.min(image.width, Math.max(...widths));
  const dimensions = {
    src: image, width, widths, sizes,
    ...(aspect && { height: Math.round(width / aspect), fit: "cover", position }),
  };
  const [webp, avif] = await Promise.all([
    getImage({ ...dimensions, format: "webp", quality }),
    getImage({ ...dimensions, format: "avif", quality: avifQuality }),
  ]);
  return {
    src: webp.src, srcSet: webp.srcSet.attribute, sizes, attributes: webp.attributes,
    avif: { src: avif.src, srcSet: avif.srcSet.attribute, sizes, type: "image/avif" },
  };
}

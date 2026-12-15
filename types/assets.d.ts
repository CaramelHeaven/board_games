/*
 * Static image imports. `vite.config.ts` (the image-dimensions plugin) turns
 * every bare `.webp`/`.jpg`/`.png` import into this shape, so a cover or a
 * rulebook crop can be laid out at its real size before it has loaded.
 *
 * Declared globally because this file is the only place that can name it for
 * both the module declarations below and the code that consumes them.
 */
type ImageAsset = {
  readonly src: string;
  readonly width: number;
  readonly height: number;
};

declare module "*.webp" {
  const image: ImageAsset;
  export default image;
}

declare module "*.jpg" {
  const image: ImageAsset;
  export default image;
}

declare module "*.png" {
  const image: ImageAsset;
  export default image;
}

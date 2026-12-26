/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module 'virtual:seichi-sticker-packs' {
  const packs: {
    file: string;
    digest: string;
    bytes: number;
    entries: [string, number, number][];
  }[];
  export default packs;
}

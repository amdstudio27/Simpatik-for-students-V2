// Gambar banner diunduh sejak aplikasi dibuka, lalu disimpan di perangkat oleh sw.js.
const banners = [
  '/Desain%20tanpa%20judul_20261231_231722_0000.svg',
  '/Desain%20tanpa%20judul_20261231_233404_0000.svg',
  '/Desain%20tanpa%20judul_20270101_064939_0000.svg',
  '/Desain%20tanpa%20judul_20270101_075450_0000.svg',
];

// Referensi disimpan agar gambar tetap berada di memori.
export const preloaded = banners.map(src => {
  const image = new Image();
  image.src = src;
  void image.decode?.().catch(() => undefined);
  return image;
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}

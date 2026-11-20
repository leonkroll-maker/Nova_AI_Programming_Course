import { mkdir, cp, readdir } from 'node:fs/promises';
const out = 'public/vendor';
await mkdir(out, { recursive: true });
await cp('node_modules/pdfjs-dist/build', `${out}/pdf`, { recursive: true });
await cp('node_modules/pdfjs-dist/wasm', `${out}/pdf-wasm`, { recursive: true });
await cp('node_modules/pdfjs-dist/cmaps', `${out}/cmaps`, { recursive: true });
await cp('node_modules/pdfjs-dist/standard_fonts', `${out}/standard_fonts`, { recursive: true });
await cp('node_modules/tesseract.js/dist', `${out}/tesseract`, { recursive: true });
await mkdir(`${out}/core`, { recursive: true });
for (const name of await readdir('node_modules/tesseract.js-core')) {
  if (/\.wasm(?:\.js)?$/.test(name)) await cp(`node_modules/tesseract.js-core/${name}`, `${out}/core/${name}`);
}
await mkdir(`${out}/lang`, { recursive: true });
await cp('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', `${out}/lang/eng.traineddata.gz`);
console.log('Local PDF and English OCR assets ready.');

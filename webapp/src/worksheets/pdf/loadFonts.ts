import { fetchWithTimeout } from '../../apiClient';
import type { SheetFonts } from './renderSheet';

const FILES = { serif: 'literata-400', text: 'manrope-400', medium: 'manrope-500', bold: 'manrope-700' } as const;

let cached: Promise<SheetFonts> | null = null;

async function load(file: string): Promise<string> {
  const res = await fetchWithTimeout(`/fonts/pdf/${file}.ttf`, {});
  if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Шрифты листа — один раз на вкладку; сбой сети не запоминается, повтор грузит заново. */
export function loadSheetFonts(): Promise<SheetFonts> {
  cached ??= Promise.all([load(FILES.serif), load(FILES.text), load(FILES.medium), load(FILES.bold)])
    .then(([serif, text, medium, bold]) => ({ serif, text, medium, bold }))
    .catch((e: unknown) => { cached = null; throw e; });
  return cached;
}

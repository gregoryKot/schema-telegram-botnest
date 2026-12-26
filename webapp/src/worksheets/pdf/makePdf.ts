import { pickForm } from '../../utils/addressForm';
import { buildSheet } from '../sheets/buildSheet';
import type { SheetRequest } from '../sheets/request';
import type { AddressForm } from '../sheetLinks';
import { loadSheetFonts } from './loadFonts';
import { renderSheet } from './renderSheet';

/** Единственный вход в тяжёлую часть (jspdf и тексты листов): его грузят по нажатию. */
export async function makePdf(request: SheetRequest, form: AddressForm): Promise<File> {
  const fonts = await loadSheetFonts();
  const sheet = buildSheet(request, (ty, vy) => pickForm(form, ty, vy));
  return new File([renderSheet(sheet, fonts).output('blob')], `${sheet.file}.pdf`, { type: 'application/pdf' });
}

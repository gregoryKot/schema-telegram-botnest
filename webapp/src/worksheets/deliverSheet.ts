import { getHost } from '../../../shared/src/host';
import type { SheetRequest } from './sheets/request';
import { blankSheetPath, type AddressForm } from './sheetLinks';

/** browser_only — мессенджер не умеет ни скачать, ни передать файл: лист берут на сайте. */
export type SheetOutcome = 'saved' | 'opened' | 'shared' | 'cancelled' | 'browser_only';

function save(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Отдать лист человеку. В браузере — скачать; в мессенджере бланк открывается ссылкой, а лист с
 *  ответами уходит через системное «Поделиться»: в адрес ответы не кладём и на сервер не шлём. */
export async function deliverSheet(request: SheetRequest, form: AddressForm): Promise<SheetOutcome> {
  const host = getHost();
  const inMessenger = !host.capabilities.dataUrlFiles;
  const path = inMessenger ? blankSheetPath(request, form) : null;
  if (path) {
    host.openLink(new URL(path, window.location.origin).href); // до await: iOS-клиент открывает ссылку только из нажатия
    return 'opened';
  }
  const { makePdf } = await import('./pdf/makePdf');
  const file = await makePdf(request, form);
  if (!inMessenger) { save(file); return 'saved'; }
  if (!navigator.canShare?.({ files: [file] })) return 'browser_only';
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError' ? 'cancelled' : 'browser_only';
  }
}

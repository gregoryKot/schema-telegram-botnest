import { getHost } from '../../../shared/src/host';
import { saveBlob } from '../../../shared/src/share/saveBlob';
import { isShareAbort } from '../../../shared/src/share/shareOutcome';
import { systemShare } from '../../../shared/src/share/systemShare';
import { importByPress } from '../utils/chunkReload';
import type { SheetRequest } from './sheets/request';
import { blankSheetPath, type AddressForm } from './sheetLinks';

/** browser_only — мессенджер не умеет ни скачать, ни передать файл: лист берут на сайте.
 *  press_again — пока лист готовился, нажатие «остыло»: файл ждёт второго нажатия. */
export type SheetOutcome = 'saved' | 'opened' | 'shared' | 'cancelled' | 'browser_only' | 'press_again';

let waiting: { key: string; file: File } | null = null;

/** Отдать лист человеку. В браузере — скачать; на iPhone и в мессенджере лист уходит через системное
 *  «Поделиться» (там же «Сохранить в Файлы»), а бланк в мессенджере открывается ссылкой: в адрес
 *  ответы не кладём и на сервер не шлём. onHandOff — шторка открыта, кнопку пора отпустить. */
export async function deliverSheet(request: SheetRequest, form: AddressForm, onHandOff?: () => void): Promise<SheetOutcome> {
  const host = getHost();
  const inMessenger = host.id !== 'web';
  const path = inMessenger ? blankSheetPath(request, form) : null;
  if (path) {
    host.openLink(new URL(path, window.location.origin).href); // до await: iOS-клиент открывает ссылку только из нажатия
    return 'opened';
  }
  const key = JSON.stringify([request, form]);
  const prepared = waiting?.key === key ? waiting.file : null;
  waiting = null;
  const file = prepared ?? await (await importByPress(() => import('./pdf/makePdf'))).makePdf(request, form);
  const save = (): SheetOutcome => { saveBlob(file, file.name); return 'saved'; };
  if (!inMessenger && host.platform !== 'ios') return save();
  const giveUp = (): SheetOutcome => (inMessenger ? 'browser_only' : save());
  if (!navigator.canShare?.({ files: [file] })) return giveUp();
  try {
    await systemShare({ files: [file] }, onHandOff);
    return 'shared';
  } catch (e) {
    if (isShareAbort(e)) return 'cancelled';
    if (prepared || !(e instanceof DOMException && e.name === 'NotAllowedError')) return giveUp();
    waiting = { key, file };
    return 'press_again';
  }
}

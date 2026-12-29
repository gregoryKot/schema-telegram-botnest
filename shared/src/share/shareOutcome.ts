// Итог нажатия «Поделиться» для шитов карточек (`useShareCard`, оба фронтенда).
// `shareCanvasImage` бросает на любой неуспех, и раньше отмена системной
// шторки (человек закрыл её, ничего не выбрав) шла по пути сбоя: текст молча
// копировался в буфер и открывалась шторка с текстом. А скачанная вместо шэра
// картинка (`'downloaded'`, браузер без `navigator.share`) не давала никакого
// ответа на экране — нажатие выглядело пустым.
import { isShareAbort } from './shareAbort';
import { shareCanvasImage } from './shareImage';

export { isShareAbort };

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/** Шэр картинки со скачиванием как запасным путём; не бросает. onHandOff — шторка открыта, кнопку пора отпустить. */
export async function shareOutcome(
  canvas: HTMLCanvasElement,
  text: string,
  filename: string,
  onHandOff?: () => void,
): Promise<ShareOutcome> {
  try {
    return await shareCanvasImage(canvas, text, filename, {
      downloadFallback: true,
      onHandOff,
    });
  } catch (err) {
    return isShareAbort(err) ? 'cancelled' : 'failed';
  }
}

/** Подпись главной кнопки шита: скачанная картинка — видимое «сохранена». */
export function shareButtonLabel(sharing: boolean, saved: boolean): string {
  if (sharing) return 'Готовлю картинку…';
  return saved ? 'Картинка сохранена' : 'Поделиться';
}

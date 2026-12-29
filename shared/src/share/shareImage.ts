// Единый путь «канвас → PNG → системный шэр» для всех share-карточек
// (оба фронтенда). Каскад фолбэков: share с файлом → share текстом →
// (опционально) скачивание, где оно работает (canSaveBlob). Если ничего не
// сработало — бросает ошибку: вызывающий показывает свой текстовый фолбэк.
import { canSaveBlob, saveBlob } from './saveBlob';
import { systemShare } from './systemShare';

export async function shareCanvasImage(
  canvas: HTMLCanvasElement,
  text: string,
  filename: string,
  opts: { downloadFallback?: boolean; onHandOff?: () => void } = {},
): Promise<'shared' | 'downloaded'> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('canvas empty'))),
      'image/png',
    );
  });
  const file = new File([blob], filename, { type: 'image/png' });

  const canDownload = !!opts.downloadFallback && canSaveBlob();
  if (typeof navigator.share === 'function') {
    const withFile = navigator.canShare?.({ files: [file] });
    try {
      await systemShare(
        withFile ? { files: [file], text } : { text },
        opts.onHandOff,
      );
      return 'shared';
    } catch (err) {
      if (
        (err as { name?: unknown } | null)?.name === 'AbortError' ||
        !canDownload
      )
        throw err;
    }
  }
  if (!canDownload) throw new Error('share unavailable');
  saveBlob(blob, filename);
  return 'downloaded';
}

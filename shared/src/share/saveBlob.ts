import { getHost } from '../host';

/** Скачать файл, собранный на устройстве. Адрес живёт минуту: Safari читает его уже после click(). */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Мессенджеры молча не дают скачать; на iPhone из установленного приложения файл открывается поверх экрана. */
export const canSaveBlob = (): boolean =>
  getHost().id === 'web' && getHost().platform !== 'ios';

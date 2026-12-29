/**
 * Отмена системной шторки — не сбой: ни фолбэка, ни отчёта об ошибке.
 * `navigator.share` отклоняет промис `DOMException` с именем `AbortError`;
 * проверяем имя, а не класс — `DOMException` не везде наследует `Error`.
 */
export function isShareAbort(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { name?: unknown }).name === 'AbortError'
  );
}

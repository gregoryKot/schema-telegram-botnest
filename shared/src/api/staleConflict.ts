// 409 «строку изменили в другом окне»: клиент перечитывает и повторяет запись.
// Отказ «записанное не читается» — тоже 409, но повтор его не лечит: уходит
// наверх сразу, с текстом сервера. По статусу, а не instanceof ApiError:
// спеки мокают модуль api целиком.
import { isUnwritableError } from './unwritableError';

export function isStaleConflict(err: unknown): boolean {
  const status = (err as { status?: unknown } | null)?.status;
  return status === 409 && !isUnwritableError(err);
}

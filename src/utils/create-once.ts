import type { Prisma } from '@prisma/client';
import { isUniqueViolation } from '../prisma/unique-violation';

interface OnceKey {
  userId: bigint;
  requestKey?: string;
}

interface OnceTable<R> {
  create(args: { data: never }): PromiseLike<R>;
  findFirst(args: {
    where: { userId: bigint; requestKey: string };
  }): PromiseLike<R | null>;
}

/**
 * Создание с ключом повтора: ответ не дошёл до человека, он нажал ещё раз —
 * второй INSERT упирается в @unique по requestKey и отдаёт уже созданную
 * строку. Поиск — по (userId, requestKey): чужой ключ чужую строку не отдаст.
 */
export async function createOnce<T, R>(
  table: T & OnceTable<R>,
  data: Prisma.Args<T, 'create'>['data'] & OnceKey,
): Promise<R> {
  try {
    return await table.create({ data: data as never });
  } catch (err) {
    const { userId, requestKey } = data as OnceKey;
    if (!requestKey || !isUniqueViolation(err)) throw err;
    const row = await table.findFirst({ where: { userId, requestKey } });
    if (row === null) throw err;
    return row;
  }
}

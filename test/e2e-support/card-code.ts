// Адресация клиента в therapy-API кодом карточки (Т8) в e2e.
import type { TestApp } from './build-test-app';

type Db = TestApp['prisma'];

/** Код карточки (urlCode) клиента у терапевта — для адресации therapy-API после снятия числового id.
 *  Нет связи (чужой, выдуманный клиент) — валидный по формату, но несуществующий код: ответ 404. */
export async function codeFor(
  prisma: Db,
  therapistId: bigint | number | string,
  clientId: bigint | number | string,
  status: 'active' | 'ended' = 'active',
): Promise<string> {
  const n = BigInt(clientId);
  const rel = await prisma.therapyRelation.findFirst({
    where: {
      therapistId: BigInt(therapistId),
      status,
      ...(n < 0n ? { id: Number(-n) } : { clientId: n }),
    },
    select: { urlCode: true },
  });
  return rel?.urlCode ?? 'aaaaaaaa';
}

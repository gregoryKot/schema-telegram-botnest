// «Кража» refresh-токена идемпотентна: алерт только если revokeFamily отозвала строки (`count` > 0), иначе
// мёртвая кука повторяет DM при каждом открытии и съедает бюджет алертов.
import type { PrismaService } from '../prisma/prisma.service';

/**
 * true — это первая кража: revokeFamilyExcept реально отозвал хотя бы одну
 * живую строку, стоит будить админа. false — семья уже была мертва: это эхо
 * той же мёртвой куки, отзывать нечего, алерт был бы шумом, а не сигналом.
 */
export function shouldAlertTheft(revokedCount: number): boolean {
  return revokedCount > 0;
}

export interface TheftAlertDeps {
  prisma: PrismaService;
  /** DM админу (SecurityLogService.log('refresh_token_reuse', ...)). */
  onAlert: (userId: bigint, family: string) => void;
  /** Стабильный текст без чисел в начале строки — чтобы AlertLogger не
   * заводил новый ключ на каждый повтор. Всегда `logger.warn`, никогда DM. */
  onEcho: (message: string) => void;
}

const DEAD_FAMILY_ECHO =
  'Refresh token reuse on an already-revoked family — echo of a dead cookie, not a new theft';

/**
 * Отзывает всю family (кроме exceptHash) и решает, будить ли админа — общая
 * точка идемпотентности вердикта «кража» для
 * auth.service.ts::rotateRefreshToken.
 */
export async function revokeFamilyAndAlert(
  deps: TheftAlertDeps,
  family: string,
  userId: bigint,
  exceptHash: string | null = null,
): Promise<void> {
  const { count } = await deps.prisma.webSession.updateMany({
    where: {
      family,
      revokedAt: null,
      ...(exceptHash ? { tokenHash: { not: exceptHash } } : {}),
    },
    data: { revokedAt: new Date() },
  });
  if (shouldAlertTheft(count)) {
    deps.onAlert(userId, family);
  } else {
    deps.onEcho(DEAD_FAMILY_ECHO);
  }
}

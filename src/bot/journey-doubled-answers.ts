// Фраза себе в день, когда этой части уже ответили в дневнике, — тот же случай, не второй ответ.
import type { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { localDate } from '../utils/tz';
import { PUNITIVE_MODE_ID } from '../../shared/src/mode/modePlainWords';
import { CHILD_SELF_PHRASES } from '../../shared/src/path/childSupport';
import { userTimezone } from './user-tz';

export const ANSWERED = {
  NOT: [{ healthyResponse: null }, { healthyResponse: '' }],
};

/** Части, которым фразу говорят кнопкой с экрана поддержки: Критик и детские. */
const isSupported = (modeId: string | null) =>
  modeId === PUNITIVE_MODE_ID || (modeId ?? '') in CHILD_SELF_PHRASES;

export async function doubledSupportAnswers(
  p: PrismaService,
  userId: bigint,
): Promise<number> {
  const said = await p.userSelfAnswer.findMany({
    where: { userId },
    select: { modeId: true, createdAt: true },
  });
  const phrases = said
    .map((r) => ({ ...r, modeId: decrypt(r.modeId) }))
    .filter((r) => isSupported(r.modeId));
  if (phrases.length === 0) return 0;
  const entries = await p.modeDiaryEntry.findMany({
    where: { userId, ...ANSWERED },
    select: { modeId: true, createdAt: true },
  });
  const tz = await userTimezone(p, userId);
  const key = (modeId: string | null, at: Date) =>
    `${modeId} ${localDate(tz, at)}`;
  const days = new Set(
    entries.map((e) => key(decrypt(e.modeId), e.createdAt)),
  );
  return phrases.filter((r) => days.has(key(r.modeId, r.createdAt))).length;
}

import type { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { decryptRecord } from '../utils/crypto-record';
import { MODE_MAP_SCHEMA } from './client-mode-map';

/** Объект карточки клиента для общего поиска кабинета (⌘K): только заголовок, без полного текста. */
export interface CaseworkTitle {
  clientId: string;
  /** Код карточки (urlCode): адрес клиента вместо id (Т8). */
  urlCode: string;
  kind: 'plan' | 'task' | 'map';
  id: number;
  title: string;
}

/** Потолок строк каждого вида (свежие первыми): ответ при каждом открытии палитры не растёт без границы. */
export const TITLES_PER_KIND = 300;
/** Длина заголовка: первая строка пункта или задания, не весь текст. */
export const TITLE_MAX = 80;

export function headingOf(text: string | null | undefined): string {
  const line = (text ?? '').split('\n').find((l) => l.trim() !== '') ?? '';
  const flat = line.replace(/\s+/g, ' ').trim();
  return flat.length > TITLE_MAX
    ? `${flat.slice(0, TITLE_MAX - 1).trimEnd()}…`
    : flat;
}

// Ownership: пункты и карты — по therapistId, задания — выданные этим терапевтом; клиенты —
// только его активные связи (офлайн-клиент — -TherapyRelation.id, как в getClients).
export async function caseworkTitles(
  prisma: PrismaService,
  therapistId: bigint,
): Promise<CaseworkTitle[]> {
  const relations = await prisma.therapyRelation.findMany({
    where: { therapistId, status: 'active' },
    select: { id: true, clientId: true, urlCode: true },
  });
  const ids = relations.map((r) => r.clientId ?? -BigInt(r.id));
  if (!ids.length) return [];
  const codeOf = new Map(relations.map((r, i) => [String(ids[i]), r.urlCode]));
  const client = (id: bigint) => ({
    clientId: String(id),
    urlCode: codeOf.get(String(id)) ?? '',
  });
  const [plans, tasks, maps] = await Promise.all([
    prisma.therapyPlanItem.findMany({
      where: { therapistId, clientId: { in: ids }, status: { not: 'dropped' } },
      select: { id: true, clientId: true, text: true },
      orderBy: { id: 'desc' },
      take: TITLES_PER_KIND,
    }),
    prisma.userTask.findMany({
      where: { assignedBy: therapistId, userId: { in: ids } },
      select: { id: true, userId: true, text: true },
      orderBy: { id: 'desc' },
      take: TITLES_PER_KIND,
    }),
    prisma.modeMap.findMany({
      where: { therapistId, clientId: { in: ids } },
      select: { id: true, clientId: true, title: true },
      orderBy: { id: 'desc' },
      take: TITLES_PER_KIND,
    }),
  ]);
  const out: CaseworkTitle[] = [
    ...plans.map((p) => ({
      ...client(p.clientId),
      kind: 'plan' as const,
      id: p.id,
      title: headingOf(decrypt(p.text) ?? p.text),
    })),
    ...tasks.map((t) => ({
      ...client(t.userId),
      kind: 'task' as const,
      id: t.id,
      title: headingOf(decrypt(t.text) ?? t.text),
    })),
    ...maps.map((m) => ({
      ...client(m.clientId),
      kind: 'map' as const,
      id: m.id,
      title: headingOf(decryptRecord(m, MODE_MAP_SCHEMA).title),
    })),
  ];
  return out.filter((t) => t.title !== '');
}

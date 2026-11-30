// Выгрузка клиента: карта concept без «Показать клиенту» не выгружается, истоки — никогда.
import type { PrismaService } from '../prisma/prisma.service';
import { SHOWN_EXPORTS } from './export-shown';

const row = (id: number, kind: string) => ({
  id,
  therapistId: 1n,
  clientId: 2n,
  kind,
  title: 'Карта',
  nodes: [{ id: 'o', type: 'origin', data: { note: 'истоки-текст' } }],
  edges: [],
});

it('карта concept не открыта клиенту — в выгрузке её нет; остальные — без истоков', async () => {
  const prisma = {
    therapyRelation: {
      findMany: async () => [
        { therapistId: 1n, clientId: 2n, status: 'active', endReason: null },
      ],
    },
    modeMap: { findMany: async () => [row(1, 'concept'), row(2, 'problem')] },
    clientConceptualization: {
      findUnique: async () => ({ sharedWithClientAt: null, needLinks: null }),
    },
  } as unknown as PrismaService;
  const out = (await SHOWN_EXPORTS.ModeMap(prisma, 2n)) as { id: number }[];
  expect(out.map((m) => m.id)).toEqual([2]);
  expect(
    JSON.stringify(out, (_k, v) => (typeof v === 'bigint' ? `${v}` : v)),
  ).not.toMatch(/истоки-текст/);
});

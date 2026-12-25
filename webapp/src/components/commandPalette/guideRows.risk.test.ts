// Палитра ⌘K на запрос о суицидальном риске: первой строкой — лист о нём, даже когда имя клиента совпало с запросом.
import { describe, expect, it } from 'vitest';
import * as guide from '../../../../shared/src/schemaTherapy/guide';
import { buildReference } from '../../sections/guide/guideReferenceModel';
import { buildReferenceBody } from '../../sections/guide/guideReferenceBody';
import { codeOf } from '../therapist/clientDetail.test-helpers';
import { buildPaletteRows, type PaletteInput } from './paletteRows';

const tr = (ty: string) => ty;
const input = (query: string) => ({
  query, tr, therapist: true, therapistMode: true, screenShare: false,
  clients: [{ urlCode: codeOf(1), name: 'Порезова Анна', clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
    relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [] }],
  guide: { ref: buildReference(guide, tr), body: buildReferenceBody(guide, tr), tasks: [] },
  own: { tasks: [], plans: [] }, casework: [], articles: [], recent: [], assign: null, run: {},
}) as unknown as PaletteInput;

describe('палитра: запрос о суицидальном риске', () => {
  it.each(['порез', 'порезы', 'режет себя', 'самоповреждение', 'хочет умереть'])('«%s» → первой строкой «Суицидальные мысли»', (query) => {
    expect(buildPaletteRows(input(query))[0]).toMatchObject({ kind: 'guide', label: 'Суицидальные мысли' });
  });
});

describe('палитра: вопрос словами терапевта', () => {
  it('узнанный по вопросу лист — первый среди листов справочника', () => {
    const labels = buildPaletteRows(input('клиент обесценивает меня')).filter((r) => r.kind === 'guide').map((r) => r.label);
    expect(labels[0]).toBe('Ремонт разрыва с терапевтом');
  });
});

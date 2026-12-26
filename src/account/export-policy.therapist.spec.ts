// Гейт реестра выгрузки для therapistId-моделей (аудит 11-29, О5; правило №4):
// таблица с рабочими данными терапевта без записи здесь роняет jest.
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  THERAPIST_EXPORT_POLICY,
  undeclaredEncFields,
} from './export-policy.therapist';
import { exportTherapistSide } from './data-export.therapist-side';
import { encryptJson } from '../utils/crypto';

const schemaText = readFileSync(
  join(__dirname, '..', '..', 'prisma', 'schema.prisma'),
  'utf8',
);
const MODELS = [...schemaText.matchAll(/model\s+(\w+)\s+\{([\s\S]*?)\n\}/g)]
  .filter((m) => /^\s*therapistId\s+BigInt\??\s/m.test(m[2]))
  .map((m) => m[1]);

describe('Реестр выгрузки терапевта ↔ schema.prisma / FIELD_POLICY', () => {
  it('каждая модель с therapistId классифицирована, протухших записей нет', () => {
    expect(MODELS.length).toBeGreaterThan(5);
    expect(MODELS.filter((m) => !THERAPIST_EXPORT_POLICY[m])).toEqual([]);
    expect(
      Object.keys(THERAPIST_EXPORT_POLICY).filter((m) => !MODELS.includes(m)),
    ).toEqual([]);
  });

  it('каждое enc-поле уходит в файл расшифрованным', () => {
    expect(undeclaredEncFields()).toEqual([]);
  });

  it('omit имеет причину', () => {
    for (const d of Object.values(THERAPIST_EXPORT_POLICY))
      for (const why of Object.values(d.omit ?? {}))
        expect(why.length).toBeGreaterThan(20);
  });
});

describe('exportTherapistSide', () => {
  it('читает по therapistId, не отдаёт код приглашения, пустые таблицы пропускает', async () => {
    const findMany = (rows: unknown[]) => jest.fn().mockResolvedValue(rows);
    const prisma: Record<string, unknown> = {};
    for (const m of Object.keys(THERAPIST_EXPORT_POLICY))
      prisma[m[0].toLowerCase() + m.slice(1)] = { findMany: findMany([]) };
    const rel = findMany([{ id: 1, therapistId: 7n, code: 'SECRET' }]);
    prisma.therapyRelation = { findMany: rel };
    const data = await exportTherapistSide(prisma, 7n);
    expect(rel).toHaveBeenCalledWith(
      expect.objectContaining({ where: { therapistId: 7n } }),
    );
    expect(Object.keys(data)).toEqual(['asTherapist.TherapyRelation']);
    expect(data['asTherapist.TherapyRelation'][0]).not.toHaveProperty('code');
  });

  it('схема случая в выгрузке — с парой: ответ API её не несёт (Т8), файлу она нужна', async () => {
    const prisma: Record<string, unknown> = {};
    for (const m of Object.keys(THERAPIST_EXPORT_POLICY))
      prisma[m[0].toLowerCase() + m.slice(1)] = {
        findMany: jest.fn().mockResolvedValue([]),
      };
    const row = { id: 3, therapistId: 7n, clientId: 9n, history: [] };
    prisma.clientConceptualization = {
      findMany: jest.fn().mockResolvedValue([row]),
    };
    const data = await exportTherapistSide(prisma, 7n);
    const [concept] = Object.values(data).flat();
    expect(concept).toMatchObject({ id: 3, therapistId: 7n, clientId: 9n });
  });

  it('полная концептуализация уходит в файл расшифрованным документом', async () => {
    const prisma: Record<string, unknown> = {};
    for (const m of Object.keys(THERAPIST_EXPORT_POLICY))
      prisma[m[0].toLowerCase() + m.slice(1)] = {
        findMany: jest.fn().mockResolvedValue([]),
      };
    const doc = { person: { age: '34' } };
    // Колонка Json приходит строкой — как шифротекст (или JSON без ключа).
    prisma.fullConcept = {
      findMany: jest.fn().mockResolvedValue([{ data: encryptJson(doc) }]),
    };
    const data = await exportTherapistSide(prisma, 7n);
    expect(data['asTherapist.FullConcept']).toEqual([{ data: doc }]);
  });
});

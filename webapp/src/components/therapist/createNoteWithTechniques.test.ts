import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockApi = vi.hoisted(() => ({ createTherapistNote: vi.fn() }));
vi.mock('../../api', () => ({ api: mockApi }));

import { WORK_OPTION_GROUPS, newWorkItem } from '../../../../shared/src/therapy/sessionWork/names';
import { createNoteWithTechniques, techniqueSeedsOfWork } from './createNoteWithTechniques';

const [techniques, exercises, own] = WORK_OPTION_GROUPS.map((g) => g.options);

describe('техники записи — заготовками пунктов плана', () => {
  beforeEach(() => mockApi.createTherapistNote.mockReset());

  it('каждая техника списка даёт текст, адрес своей статьи и рубрику «На сессии»', () => {
    const seeds = techniqueSeedsOfWork(techniques.map(newWorkItem));
    expect(seeds).toHaveLength(techniques.length);
    seeds.forEach((s, i) => {
      expect(s.sourceAddress).toBe(`technique:${techniques[i].refId}/summary`);
      expect(s.text).toBe(techniques[i].name);
      expect(s.rubric).toBe('session');
    });
  });

  it('с техникой заготовки уходят шестым аргументом, упражнения и своё — нет', () => {
    const work = [techniques[0], exercises[0], own[0]].map(newWorkItem);
    void createNoteWithTechniques('code', '2026-01-05', 'x', work, [1]);
    expect(mockApi.createTherapistNote.mock.calls[0][5]).toHaveLength(1);
    void createNoteWithTechniques('code', '2026-01-05', 'x', work.slice(1), [1]);
    expect(mockApi.createTherapistNote.mock.calls[1]).toHaveLength(5);
  });
});

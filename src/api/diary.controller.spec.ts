// Дневники схем/режимов/благодарности: обязательные поля, обрезка свободного
// текста до 2000 символов (правило CLAUDE.md о свободном тексте — здесь нет
// crisisMarkers, дневник не про чувства кризиса напрямую, но лимиты и userId
// всё равно security-критичны), фоновый checkStreakTasks не должен ронять ответ.
import { BadRequestException } from '@nestjs/common';
import { DiaryController } from './diary.controller';
import type { DiaryService } from '../bot/diary.service';
import type { NotesRemovalService } from '../bot/notes-removal.service';
import type { TherapyTasksService } from '../therapy/therapy-tasks.service';

function makeReq(userId = 1n) {
  return { webUser: { userId } } as any;
}

function makeController(overrides: Partial<DiaryService> = {}) {
  const diaryService = {
    getSchemaDiaryEntries: jest.fn().mockResolvedValue([]),
    createSchemaDiaryEntry: jest.fn().mockResolvedValue({ id: 1 }),
    deleteSchemaDiaryEntry: jest.fn().mockResolvedValue(undefined),
    getModeDiaryEntries: jest.fn().mockResolvedValue([]),
    createModeDiaryEntry: jest.fn().mockResolvedValue({ id: 2 }),
    deleteModeDiaryEntry: jest.fn().mockResolvedValue(undefined),
    getModeDiaryEntry: jest
      .fn()
      .mockResolvedValue({ modeId: 'critic', fromCase: false }),
    getGratitudeDiaryEntries: jest.fn().mockResolvedValue([]),
    upsertGratitudeDiaryEntry: jest.fn().mockResolvedValue({ id: 3 }),
    deleteGratitudeDiaryEntry: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as DiaryService;
  const tasksService = {
    checkStreakTasks: jest.fn().mockResolvedValue(undefined),
    removeWithStreakRecount: jest.fn(
      async (_u: bigint, remove: () => Promise<unknown>) => {
        await remove();
        return { ok: true };
      },
    ),
  } as unknown as TherapyTasksService;
  const notesRemoval = {
    withdrawCaseContribution: jest.fn().mockResolvedValue(undefined),
  } as unknown as NotesRemovalService;
  return {
    controller: new DiaryController(diaryService, tasksService, notesRemoval),
    diaryService,
    tasksService,
    notesRemoval,
  };
}

describe('DiaryController schema diary', () => {
  it('пустой trigger → BadRequestException, запись не создаётся', async () => {
    const { controller, diaryService } = makeController();
    await expect(
      controller.createSchemaDiary(makeReq(), {
        trigger: '   ',
        emotions: [],
        schemaIds: [],
      }),
    ).rejects.toThrow(BadRequestException);
    expect(diaryService.createSchemaDiaryEntry).not.toHaveBeenCalled();
  });

  it('свободный текст доходит до сервиса целиком: лимит один, в DTO (backend#29)', async () => {
    const { controller, diaryService } = makeController();
    await controller.createSchemaDiary(makeReq(6n), {
      trigger: 'x'.repeat(3000),
      thoughts: 'y'.repeat(2500),
      emotions: [],
      schemaIds: ['abandonment'],
    });
    const [userId, saved] = (diaryService.createSchemaDiaryEntry as jest.Mock)
      .mock.calls[0];
    expect(userId).toBe(6n);
    expect(saved.trigger).toBe('x'.repeat(3000));
    expect(saved.thoughts).toBe('y'.repeat(2500));
  });

  it('успешное создание в фоне запускает checkStreakTasks, падение фона не мешает ответу', async () => {
    const { controller, tasksService } = makeController();
    (tasksService.checkStreakTasks as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const res = await controller.createSchemaDiary(makeReq(), {
      trigger: 'триггер',
      emotions: [],
      schemaIds: [],
    });
    expect(res).toEqual({ id: 1 });
    expect(tasksService.checkStreakTasks).toHaveBeenCalled();
  });

  it('delete — parseId валидирует id, userId берётся из req', async () => {
    const { controller, diaryService } = makeController();
    await controller.deleteSchemaDiary(makeReq(8n), '15');
    expect(diaryService.deleteSchemaDiaryEntry).toHaveBeenCalledWith(8n, 15);
    await expect(
      controller.deleteSchemaDiary(makeReq(8n), 'not-a-number'),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('DiaryController mode diary', () => {
  it('пустой modeId или situation → BadRequestException', async () => {
    const { controller, diaryService } = makeController();
    await expect(
      controller.createModeDiary(makeReq(), {
        modeId: '',
        situation: 'x',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      controller.createModeDiary(makeReq(), {
        modeId: 'critic',
        situation: '   ',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(diaryService.createModeDiaryEntry).not.toHaveBeenCalled();
  });

  it('валидная запись сохраняется под userId из req, чужой userId в body игнорируется', async () => {
    const { controller, diaryService } = makeController();
    await controller.createModeDiary(makeReq(3n), {
      modeId: 'critic',
      situation: 'ситуация',
      userId: 999,
    } as any);
    expect(diaryService.createModeDiaryEntry).toHaveBeenCalledWith(
      3n,
      expect.objectContaining({ modeId: 'critic', situation: 'ситуация' }),
      undefined,
    );
  });

  it('падение фонового checkStreakTasks не мешает ответу', async () => {
    const { controller, tasksService } = makeController();
    (tasksService.checkStreakTasks as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const res = await controller.createModeDiary(makeReq(), {
      modeId: 'critic',
      situation: 'ситуация',
    });
    expect(res).toEqual({ id: 2 });
    expect(tasksService.checkStreakTasks).toHaveBeenCalled();
  });

  it('delete — parseId валидирует id, userId берётся из req', async () => {
    const { controller, diaryService } = makeController();
    await controller.deleteModeDiary(makeReq(9n), '22');
    expect(diaryService.deleteModeDiaryEntry).toHaveBeenCalledWith(9n, 22);
    await expect(
      controller.deleteModeDiary(makeReq(9n), 'not-a-number'),
    ).rejects.toThrow(BadRequestException);
  });

  it('удаление записи «Что случилось» забирает её вклад из карточки режима', async () => {
    const entry = { modeId: 'critic', fromCase: true, situation: 's' };
    const { controller, notesRemoval } = makeController({
      getModeDiaryEntry: jest.fn().mockResolvedValue(entry),
    });
    await controller.deleteModeDiary(makeReq(9n), '22');
    expect(notesRemoval.withdrawCaseContribution).toHaveBeenCalledWith(
      9n,
      'critic',
      entry,
    );
  });

  it('обычная запись карточку не трогает', async () => {
    const { controller, notesRemoval, diaryService } = makeController();
    await controller.deleteModeDiary(makeReq(9n), '22');
    expect(diaryService.deleteModeDiaryEntry).toHaveBeenCalledWith(9n, 22);
    expect(notesRemoval.withdrawCaseContribution).not.toHaveBeenCalled();
  });
});

describe('DiaryController gratitude diary', () => {
  it('невалидный формат даты → BadRequestException', async () => {
    const { controller, diaryService } = makeController();
    await expect(
      controller.createGratitudeDiary(makeReq(), {
        date: '01.07.2026',
        items: ['a'],
      }),
    ).rejects.toThrow(BadRequestException);
    expect(diaryService.upsertGratitudeDiaryEntry).not.toHaveBeenCalled();
  });

  // E15 аудита 2026-11: `2026-02-30` проходил регэксп и ломал сортировку «Моего пути».
  it.each(['2026-02-30', '2026-13-01', '0000-00-00'])(
    'несуществующий день %s → BadRequestException, запись не создаётся',
    async (date) => {
      const { controller, diaryService } = makeController();
      await expect(
        controller.createGratitudeDiary(makeReq(), { date, items: ['a'] }),
      ).rejects.toThrow(BadRequestException);
      expect(diaryService.upsertGratitudeDiaryEntry).not.toHaveBeenCalled();
    },
  );

  it('пункты благодарности доходят до сервиса целиком (лимит — в DTO)', async () => {
    const { controller, diaryService } = makeController();
    await controller.createGratitudeDiary(makeReq(2n), {
      date: '2026-07-17',
      items: ['a'.repeat(600), 'короткий'],
    });
    expect(diaryService.upsertGratitudeDiaryEntry).toHaveBeenCalledWith(
      2n,
      '2026-07-17',
      ['a'.repeat(600), 'короткий'],
      undefined,
    );
  });

  it('base из тела доходит до сервиса (слияние дня на сервере)', async () => {
    const { controller, diaryService } = makeController();
    await controller.createGratitudeDiary(makeReq(2n), {
      date: '2026-07-17',
      items: ['новый'],
      base: ['старый'],
    });
    expect(diaryService.upsertGratitudeDiaryEntry).toHaveBeenCalledWith(
      2n,
      '2026-07-17',
      ['новый'],
      ['старый'],
    );
  });

  it('delete — userId из req, не из параметра', async () => {
    const { controller, diaryService } = makeController();
    await controller.deleteGratitudeDiary(makeReq(5n), '3');
    expect(diaryService.deleteGratitudeDiaryEntry).toHaveBeenCalledWith(5n, 3);
  });

  it('падение фонового checkStreakTasks не мешает ответу', async () => {
    const { controller, tasksService } = makeController();
    (tasksService.checkStreakTasks as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const res = await controller.createGratitudeDiary(makeReq(), {
      date: '2026-07-17',
      items: ['короткий'],
    });
    expect(res).toEqual({ id: 3 });
    expect(tasksService.checkStreakTasks).toHaveBeenCalled();
  });

  it('удаление идёт через пересчёт заданий-серий с userId из req (№31)', async () => {
    const { controller, diaryService, tasksService } = makeController();
    const recount = tasksService.removeWithStreakRecount as jest.Mock;
    await expect(
      controller.deleteSchemaDiary(makeReq(8n), '15'),
    ).resolves.toEqual({ ok: true });
    await controller.deleteModeDiary(makeReq(8n), '16');
    await controller.deleteGratitudeDiary(makeReq(8n), '17');
    expect(recount).toHaveBeenCalledTimes(3);
    expect(recount.mock.calls.every(([u]) => u === 8n)).toBe(true);
    expect(diaryService.deleteGratitudeDiaryEntry).toHaveBeenCalledWith(8n, 17);
  });
});

describe('DiaryController GET-эндпоинты делегируют с userId из req', () => {
  it('schema/mode/gratitude чтение', async () => {
    const { controller, diaryService } = makeController();
    await controller.getSchemaDiary(makeReq(1n));
    await controller.getModeDiary(makeReq(2n));
    await controller.getGratitudeDiary(makeReq(3n));
    expect(diaryService.getSchemaDiaryEntries).toHaveBeenCalledWith(1n);
    expect(diaryService.getModeDiaryEntries).toHaveBeenCalledWith(2n);
    expect(diaryService.getGratitudeDiaryEntries).toHaveBeenCalledWith(3n);
  });
});

import { NotesService } from './notes.service';
import { NotesRemovalService } from './notes-removal.service';
import { decryptRecord } from '../utils/crypto';

// Регрессия на инцидент «карточка сохранилась, но её не найти»:
// упражнение «Карточка схемы/режима» писало UserSchemaNote, но не добавляло
// схему в mySchemaIds, а архив «Мои записи» фильтрует карточки по коллекции —
// заметка была в БД, но невидима. upsertSchemaNote/upsertModeNote теперь
// обязаны поддерживать инвариант «заполнил карточку ⇒ она в коллекции».
//
// Тест — read-after-write через in-memory-подделку Prisma (две задействованные
// таблицы), чтобы ловить именно связку сохранение→отображение, а не только запись.

function makeDb(user: { mySchemaIds: string[]; myModeIds: string[] }) {
  const schemaNotes: any[] = [];
  const modeNotes: any[] = [];

  const upsert = (store: any[], keyField: string) =>
    jest.fn(async ({ where, create, update }: any) => {
      const key = where[Object.keys(where)[0]];
      const existing = store.find(
        (r) => r.userId === key.userId && r[keyField] === key[keyField],
      );
      if (existing) {
        Object.assign(existing, update);
        return existing;
      }
      const row = { id: store.length + 1, ...create };
      store.push(row);
      return row;
    });

  const findOne = (store: any[], keyField: string) =>
    jest.fn(async ({ where }: any) => {
      const key = where[Object.keys(where)[0]];
      return (
        store.find(
          (r) => r.userId === key.userId && r[keyField] === key[keyField],
        ) ?? null
      );
    });

  const del = (store: any[], keyField: string) =>
    jest.fn(async ({ where }: any) => {
      const i = store.findIndex(
        (r) => r.userId === where.userId && r[keyField] === where[keyField],
      );
      if (i >= 0) store.splice(i, 1);
      return { count: i >= 0 ? 1 : 0 };
    });
  const upd = (store: any[], keyField: string) =>
    jest.fn(async ({ where, data }: any) => {
      const key = where[Object.keys(where)[0]];
      const row = store.find(
        (r) => r.userId === key.userId && r[keyField] === key[keyField],
      );
      return Object.assign(row, data);
    });
  const db: any = {
    userSchemaNote: {
      deleteMany: del(schemaNotes, 'schemaId'),
      update: upd(schemaNotes, 'schemaId'),
      upsert: upsert(schemaNotes, 'schemaId'),
      findUnique: findOne(schemaNotes, 'schemaId'),
      findMany: jest.fn(async ({ where }: any) =>
        schemaNotes.filter((r) => r.userId === where.userId),
      ),
    },
    userModeNote: {
      deleteMany: del(modeNotes, 'modeId'),
      update: upd(modeNotes, 'modeId'),
      upsert: upsert(modeNotes, 'modeId'),
      findUnique: findOne(modeNotes, 'modeId'),
      findMany: jest.fn(async ({ where }: any) =>
        modeNotes.filter((r) => r.userId === where.userId),
      ),
    },
    user: {
      // getUserSettings/addToMyList both go through findUnique+select
      findUnique: jest.fn(async () => ({ ...user })),
      update: jest.fn(async ({ data }: any) => {
        Object.assign(user, data);
        return user;
      }),
    },
    _user: user,
  };
  // addToMyList теперь read-modify-write в интерактивной транзакции —
  // фейк просто исполняет колбэк на самом себе.
  db.$transaction = jest.fn(async (fn: any) => fn(db));
  // Замок строки пользователя перед чтением списка (notes-my-list.ts).
  db.$executeRaw = jest.fn(async () => 1);
  return db;
}

describe('NotesService — карточка схемы/режима попадает в коллекцию', () => {
  it('сохранённая карточка схемы находится в архиве (schemaId в mySchemaIds)', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'я плохой' });

    // 1) заметка реально сохранена и читается назад
    const notes = await svc.getSchemaNotes(1n);
    expect(notes.map((n: any) => n.schemaId)).toContain('defectiveness');

    // 2) схема добавлена в коллекцию — иначе архив «Мои записи» её отфильтрует
    // (коллекция денормализована в User.mySchemaIds — читаем/расшифровываем
    // напрямую, как это делает bot.service.getUserSettings).
    const settings = decryptRecord(db._user, {
      jsonArrays: ['mySchemaIds', 'myModeIds'],
    });
    expect(settings.mySchemaIds).toContain('defectiveness');
  });

  it('повторное сохранение той же схемы не дублирует id в коллекции', async () => {
    const db = makeDb({ mySchemaIds: ['defectiveness'], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'обновил' });

    expect(db.user.update).not.toHaveBeenCalled();
    expect(db._user.mySchemaIds).toEqual(['defectiveness']);
  });

  it('сохранённая карточка режима попадает в myModeIds', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertModeNote(1n, 'vulnerable_child', { feelings: 'страшно' });

    const settings = decryptRecord(db._user, {
      jsonArrays: ['mySchemaIds', 'myModeIds'],
    });
    expect(settings.myModeIds).toContain('vulnerable_child');
  });

  // Карточка режима донабрала origins/healthyView (зеркало полей карточки
  // схемы) — read-after-write: сохранил → прочитал теми же значениями, и
  // инвариант «карточка в myModeIds» не сломался этим изменением.
  it('origins/healthyView карточки режима: сохранил → читается теми же значениями', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertModeNote(1n, 'vulnerable_child', {
      origins: 'так реагировали в детстве',
      healthyView: 'сейчас я в безопасности',
    });

    const [note] = await svc.getModeNotes(1n);
    expect(note.origins).toBe('так реагировали в детстве');
    expect(note.healthyView).toBe('сейчас я в безопасности');

    const settings = decryptRecord(db._user, {
      jsonArrays: ['mySchemaIds', 'myModeIds'],
    });
    expect(settings.myModeIds).toContain('vulnerable_child');
  });
});

describe('NotesService.getSchemaNote/getModeNote — единичное чтение', () => {
  it('getSchemaNote: существующая карточка расшифровывается и возвращается', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'я плохой' });

    const note = await svc.getSchemaNote(1n, 'defectiveness');
    expect(note).not.toBeNull();
    expect(note!.thoughts).toBe('я плохой');
  });

  it('getSchemaNote: карточки нет → null, а не выдуманные данные', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await expect(svc.getSchemaNote(1n, 'abandonment')).resolves.toBeNull();
  });

  it('getModeNote: существующая карточка расшифровывается и возвращается', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'vulnerable_child', { feelings: 'страшно' });

    const note = await svc.getModeNote(1n, 'vulnerable_child');
    expect(note).not.toBeNull();
    expect(note!.feelings).toBe('страшно');
  });

  it('getModeNote: карточки нет → null', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await expect(svc.getModeNote(1n, 'punitive_parent')).resolves.toBeNull();
  });
});

describe('NotesService.addToMyList — денормализованная коллекция, крайние случаи', () => {
  it('пользователь не найден (гонка с удалением аккаунта) — не падает, update не вызывается', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    db.user.findUnique = jest.fn(async () => null);
    const svc = new NotesService(db);

    await expect(
      svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'x' }),
    ).resolves.toBeDefined();
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('битое/отсутствующее mySchemaIds (не массив) трактуется как пустой список, id добавляется', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    // Симулируем legacy-строку в поле вместо json-массива: decryptRecord с
    // jsonArrays попробует JSON.parse и, если результат не массив, отдаёт как есть.
    db.user.findUnique = jest.fn(async () => ({
      mySchemaIds: JSON.stringify('не массив'),
    }));
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'x' });

    expect(db.user.update).toHaveBeenCalledTimes(1);
    const settings = decryptRecord(
      (db.user.update as jest.Mock).mock.calls[0][0].data,
      { jsonArrays: ['mySchemaIds'] },
    );
    expect(settings.mySchemaIds).toEqual(['defectiveness']);
  });
});

// Инцидент 2026-10-31 (docs/INCIDENTS.md): «Познакомиться →» на сайте открывал
// опросник пустым, а опросник шлёт все поля разом — повторное сохранение
// затирало карточку пустыми строками. Сервер больше не пишет пустое поверх
// написанного, какой бы клиент ни прислал форму.
describe('NotesService — пустое поле не затирает сохранённое', () => {
  it('схема: сохранил A → сохранил пустую форму → A на месте', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', {
      triggers: 'когда критикуют',
      reality: 'меня ценят',
    });
    await svc.upsertSchemaNote(1n, 'defectiveness', {
      triggers: '',
      feelings: '',
      thoughts: '   ',
      origins: '',
      reality: '',
      healthyView: '',
      behavior: undefined,
    });

    const note = await svc.getSchemaNote(1n, 'defectiveness');
    expect(note!.triggers).toBe('когда критикуют');
    expect(note!.reality).toBe('меня ценят');
  });

  it('схема: непустое поле по-прежнему обновляется, пустые соседи не трогаются', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', {
      triggers: 'старое',
      thoughts: 'мысль',
    });
    await svc.upsertSchemaNote(1n, 'defectiveness', {
      triggers: 'новое',
      thoughts: '',
    });

    const note = await svc.getSchemaNote(1n, 'defectiveness');
    expect(note!.triggers).toBe('новое');
    expect(note!.thoughts).toBe('мысль');
  });

  it('режим: сохранил A → сохранил пустую форму → A на месте (включая alias/fear)', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertModeNote(1n, 'vulnerable_child', {
      feelings: 'страшно',
      alias: 'Малыш',
      fear: 'останусь один',
    });
    await svc.upsertModeNote(1n, 'vulnerable_child', {
      triggers: '',
      feelings: '',
      needs: '',
      modeFunction: '',
      needsMet: '',
      alias: '',
      fear: '',
    });

    const note = await svc.getModeNote(1n, 'vulnerable_child');
    expect(note!.feelings).toBe('страшно');
    expect(note!.alias).toBe('Малыш');
    expect(note!.fear).toBe('останусь один');
  });

  it('пустые поля не уходят в Prisma ни в update, ни в create', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertSchemaNote(1n, 'defectiveness', {
      triggers: '',
      thoughts: 'мысль',
    });

    const arg = (db.userSchemaNote.upsert as jest.Mock).mock.calls[0][0];
    expect(Object.keys(arg.update)).toEqual(['thoughts']);
    expect('triggers' in arg.create).toBe(false);
  });
});

// QA 2026-11, К1: «Что случилось» → «Сохранить» слало в карточку режима
// триггер и порыв одного момента, и upsert переписывал портрет, собранный в
// упражнении «Карточка режима». Поля разбора приходят с fillIfEmpty и ложатся
// только в пустое место.
describe('NotesService — разбор дополняет карточку режима, а не переписывает', () => {
  const CASE_FIELDS = ['triggers', 'feelings', 'behavior'];

  it('заполненные поля карточки остаются, пустые дополняются', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'detached_protector', {
      triggers: 'критика начальника, громкие ссоры',
      behavior: 'Ухожу в сериалы на весь вечер',
    });

    await svc.upsertModeNote(
      1n,
      'detached_protector',
      {
        triggers: 'Подруга не ответила',
        feelings: 'Страшно, тревожно',
        behavior: 'свернуть разговор',
      },
      CASE_FIELDS,
    );

    const note = await svc.getModeNote(1n, 'detached_protector');
    expect(note!.triggers).toBe('критика начальника, громкие ссоры');
    expect(note!.behavior).toBe('Ухожу в сериалы на весь вечер');
    expect(note!.feelings).toBe('Страшно, тревожно');
  });

  it('поле вне fillIfEmpty (имя части) обновляется как обычно', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'detached_protector', {
      triggers: 'старое',
      alias: 'Стена',
    });

    await svc.upsertModeNote(
      1n,
      'detached_protector',
      { triggers: 'новое', alias: 'Ракушка' },
      CASE_FIELDS,
    );

    const note = await svc.getModeNote(1n, 'detached_protector');
    expect(note!.triggers).toBe('старое');
    expect(note!.alias).toBe('Ракушка');
  });

  it('карточки ещё нет — разбор её заводит и кладёт режим в myModeIds', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);

    await svc.upsertModeNote(
      1n,
      'vulnerable_child',
      { triggers: 'тишина в ответ', feelings: 'одиноко' },
      CASE_FIELDS,
    );

    const note = await svc.getModeNote(1n, 'vulnerable_child');
    expect(note!.triggers).toBe('тишина в ответ');
    const settings = decryptRecord(db._user, { jsonArrays: ['myModeIds'] });
    expect(settings.myModeIds).toContain('vulnerable_child');
  });

  it('дополнять нечего — карточка не переписывается (дата «Тёплых слов» не сдвигается)', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'vulnerable_child', {
      triggers: 'а',
      feelings: 'б',
      behavior: 'в',
    });
    (db.userModeNote.upsert as jest.Mock).mockClear();

    await svc.upsertModeNote(
      1n,
      'vulnerable_child',
      { triggers: 'x', feelings: 'y', behavior: 'z' },
      CASE_FIELDS,
    );

    expect(db.userModeNote.upsert).not.toHaveBeenCalled();
    const note = await svc.getModeNote(1n, 'vulnerable_child');
    expect(note!.triggers).toBe('а');
  });

  it('без fillIfEmpty (упражнение «Карточка режима») поле переписывается', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'vulnerable_child', { triggers: 'старое' });

    await svc.upsertModeNote(1n, 'vulnerable_child', { triggers: 'новое' });

    const note = await svc.getModeNote(1n, 'vulnerable_child');
    expect(note!.triggers).toBe('новое');
  });
});

describe('очистка и удаление карточки: добавил → убрал → нигде нет', () => {
  const myLists = (db: any) =>
    decryptRecord(db._user, { jsonArrays: ['mySchemaIds', 'myModeIds'] });

  it('clearFields очищает поле, не тронутые остаются; пустая строка без clearFields — не очистка', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertSchemaNote(1n, 'defectiveness', {
      thoughts: 'я плохой',
      triggers: 'критика',
    });

    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: '' });
    expect((await svc.getSchemaNote(1n, 'defectiveness'))!.thoughts).toBe(
      'я плохой',
    );

    await svc.upsertSchemaNote(1n, 'defectiveness', {}, ['thoughts']);
    const note = (await svc.getSchemaNote(1n, 'defectiveness'))!;
    expect(note.thoughts).toBe('');
    expect(note.triggers).toBe('критика');
  });

  it('clearFields карточки режима очищает только названное поле', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    await svc.upsertModeNote(1n, 'vulnerable_child', {
      feelings: 'страшно',
      alias: 'Малыш',
    });
    await svc.upsertModeNote(1n, 'vulnerable_child', {}, [], ['alias']);
    const note = (await svc.getModeNote(1n, 'vulnerable_child'))!;
    expect(note.alias).toBe('');
    expect(note.feelings).toBe('страшно');
  });

  it('удаление карточки убирает строку и id из списка профиля', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    const removal = new NotesRemovalService(db);
    await svc.upsertSchemaNote(1n, 'defectiveness', { thoughts: 'x' });
    await svc.upsertModeNote(1n, 'vulnerable_child', { feelings: 'y' });

    await removal.deleteSchemaNote(1n, 'defectiveness');
    await removal.deleteModeNote(1n, 'vulnerable_child');

    expect(await svc.getSchemaNotes(1n)).toEqual([]);
    expect(await svc.getModeNotes(1n)).toEqual([]);
    expect(myLists(db).mySchemaIds).toEqual([]);
    expect(myLists(db).myModeIds).toEqual([]);
  });

  it('удалена запись «Что случилось»: её вклад уходит, переписанное поле остаётся', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    const removal = new NotesRemovalService(db);
    await svc.upsertModeNote(1n, 'vulnerable_child', {
      triggers: 'Начальник накричал',
      feelings: 'сжало грудь',
      behavior: 'замолчал',
      origins: 'как в детстве',
    });
    const entry = {
      situation: 'Начальник накричал',
      bodyFeelings: 'сжало грудь',
      actions: 'ушёл в себя',
    };

    await removal.withdrawCaseContribution(1n, 'vulnerable_child', entry);

    const note = (await svc.getModeNote(1n, 'vulnerable_child'))!;
    expect(note.triggers).toBe('');
    expect(note.feelings).toBe('');
    expect(note.behavior).toBe('замолчал'); // человек переписал сам
    expect(note.origins).toBe('как в детстве');
  });

  it('вклад был единственным текстом: карточка и id в списке уходят целиком', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    const removal = new NotesRemovalService(db);
    await svc.upsertModeNote(1n, 'angry_child', {
      triggers: 'Сцена',
      feelings: 'тело',
    });

    await removal.withdrawCaseContribution(1n, 'angry_child', {
      situation: 'Сцена',
      bodyFeelings: 'тело',
      actions: null,
    });

    expect(await svc.getModeNotes(1n)).toEqual([]);
    expect(myLists(db).myModeIds).not.toContain('angry_child');
  });

  it('короткий «…» в карточке не принимается за вклад записи', async () => {
    const db = makeDb({ mySchemaIds: [], myModeIds: [] });
    const svc = new NotesService(db);
    const removal = new NotesRemovalService(db);
    await svc.upsertModeNote(1n, 'angry_child', { triggers: '…' });

    await removal.withdrawCaseContribution(1n, 'angry_child', {
      situation: 'Любая сцена',
    });

    expect((await svc.getModeNote(1n, 'angry_child'))!.triggers).toBe('…');
  });
});

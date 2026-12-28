// Security-трипваер: НИ ОДИН новый ввод свободного текста не уходит в прод
// без кризисной детекции (правило №7 CLAUDE.md — терапевтический продукт без
// кризисного пути недопустим). Самый опасный класс регрессии — новый
// компонент с полем ввода, который забыл прогнать текст через
// detectCrisisAny/CrisisCard. Инвариант: каждый .tsx-файл (в
// webapp/shared) с <textarea> ИЛИ с <input> свободного текста —
// либо
//   (A) импортирует detectCrisis* — кризисный путь есть, либо
//   (B) в NON_THERAPEUTIC_ALLOWLIST — осознанно НЕ терапевтический свободный
//       текст (админка, запись на приём, заметки терапевта и т.п.), с
//       обоснованием строкой. Allowlist может только СОКРАЩАТЬСЯ;
//   (C) только для <input>: в INPUT_CHILD_CONTROLS — дочерний контрол, чей
//       текст проверяет названный файл-детектор (он обязан звать detectCrisis*),
//       либо в SHORT_INPUT_ALLOWLIST — короткое поле не о переживаниях (имя,
//       код, поиск, подпись), с причиной; потолок — только вниз.
// Здесь (A) — текст файла. Что карточка правда показывается для поля (A) и
// (C1), держит поведенческая сверка crisis-card-behavior.invariants.spec.ts.
//
// Какой <input> — свободный текст (аудит 2026-10, до этого трипваер смотрел
// только <textarea>): признак — src/test-support/free-text-inputs.ts.
// Свободным считается поле БЕЗ проверяемого признака структуры: `type` из
// закрытого набора (number, email, password, search, checkbox…),
// `autoComplete="one-time-code"`, `inputMode` numeric/decimal/tel/email/url,
// `readOnly`, `aria-hidden="true"` (ловушка для ботов). Без `type` или с
// `type="text"` — свободный текст, пока не доказано обратное: лишний кандидат
// стоит строки allowlist'а, пропущенный — карточки телефона доверия.
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  'webapp/src/pages/admin/styleBook/samples.tsx':
    'админка: образец поля в Книге стиля, только для чтения, никуда не уходит',
  inputTags,
  isStructuredInput,
  hasFreeTextInput,
} from '../test-support/free-text-inputs';
// Выборка файлов, регэксп детекции и дочерние контролы — общие с
// поведенческой сверкой crisis-card-behavior.invariants.spec.ts.
import {
  DETECT_CRISIS_RE,
  FREE_INPUT_FILES,
  INPUT_CHILD_CONTROLS,
  ROOT,
  TEXTAREA_FILES,
  frontendSources,
} from '../test-support/crisis-field-files';
import { uncoveredWrapperConsumers } from '../test-support/field-wrappers';
import { WRAPPER_CONSUMERS } from '../test-support/field-wrapper-consumers';

// (B) Осознанно НЕ терапевтический свободный текст — кризисная детекция тут
// не нужна по смыслу поля. Каждая запись — с обоснованием. Сокращать можно,
// добавлять — только с ревью (это терапевтический продукт, правило №7).
const NON_THERAPEUTIC_ALLOWLIST: Record<string, string> = {
  // Админка — текст пишет владелец проекта, не клиент терапии.
  'webapp/src/pages/admin/HealthyAdultImport.tsx': 'админский импорт контента',
  'webapp/src/pages/admin/HealthyAdultCheck.tsx':
    'админская проверка текста фразы перед сохранением',
  'webapp/src/pages/admin/ArticleEditor.tsx': 'админский редактор статей сайта',
  'webapp/src/pages/admin/HealthyAdultSection.tsx': 'админская секция контента',
  // Поле «Запрос» записи на приём (BookingForm и BookingPicker) здесь больше
  // не числится: посетитель описывает там своё состояние до всякого контакта,
  // это свободный текст о переживаниях — кризисный путь подключён (аудит
  // 2026-10, frontends#5; RequestField → BookingCrisisNote), запись снята.
  // PlanSheet и TaskCreateSheet («операционный текст») здесь больше не
  // числятся: в своей практике и своей цели пишут и о себе, детекция там
  // давно стоит и под поведенческой строкой — запись была протухшей (2026-11).
  // SettingsSheet распилен (правило №10): <textarea> анкеты «стать
  // терапевтом» уехал в TherapistRequestFlow (общая форма заявки), сам SettingsSheet остался
  // без свободного текста — запись переехала за полем, а не добавилась.
  'webapp/src/components/settingsSheet/TherapistRequestFlow.tsx':
    'заявка «стать терапевтом» — анкета, не дневник',
  // AccountPage распилен: <textarea> (анкета заявки терапевта) уехал в
  // TherapistRequestSection; сам AccountPage больше без свободного текста.
  'webapp/src/pages/account/TherapistRequestSection.tsx':
    'анкета заявки терапевта, не дневник',
  // Переименование узла на холсте переехало с <input> на <textarea> (перенос
  // строк): запись переехала между списками, а не добавилась по смыслу —
  // тот же класс, что ModeMapNodeEditor строкой ниже.
  'webapp/src/components/modeMap/nodeParts.tsx':
    'карта режимов: переименование узла',
  'webapp/src/components/ModeMapNodeEditor.tsx':
    'подпись узла карты режимов — короткая метка, не рефлексия',
  // Аудит холста 2026-11 (#1039): «Неудовлетворённая потребность» и «Что
  // сказал бы Здоровый Взрослый» уехали из ModeMapNodeEditor в смысловые поля
  // панели — запись переехала за полями; в редакторе остались название и заметка.
  'webapp/src/components/modeMap/NodeMeaningFields.tsx':
    'карта режимов: потребность и ответ Здорового Взрослого в узле — пишет терапевт, не клиент',
  // Колесо потребностей на холсте (2026-11): текст листа Farrell & Shaw по
  // потребности и периоду — заполняет терапевт о клиенте, как заметки узла.
  // Поле — в строке потребности панели (вынесена из WheelFields.tsx).
  'webapp/src/components/modeMap/WheelNeedRow.tsx':
    'карта режимов: текст листа колеса потребностей — пишет терапевт, не клиент',
  // Терапевтская сторона — заметки специалиста о клиенте, не собственный
  // свободный текст клиента о своём состоянии.
  'webapp/src/components/therapist/NewNoteForm.tsx':
    'заметки терапевта о сессии клиента',
  'webapp/src/components/therapist/SessionWorkItemCard.tsx':
    'терапевт: поля пункта «Что делали» в итогах сессии',
  // План работы с клиентом (#1337): пункт плана пишет терапевт о работе,
  // не клиент о своём состоянии — тот же класс, что поля итогов сессии.
  'webapp/src/components/therapist/plan/PlanAddSheet.tsx':
    'терапевт: текст пункта плана из справочника («В план»)',
  'webapp/src/components/therapist/plan/PlanItemForm.tsx':
    'терапевт: текст пункта плана работы с клиентом',
  'webapp/src/components/therapist/plan/path/PathPhaseForm.tsx':
    'терапевт: цель фазы пути клиента',
  // Вид «Поля» уехал из ClientConceptTab/ConceptSheet в отдельные файлы
  // (правило №10): запись переехала за <textarea>, а не добавилась. Поля
  // связей режимов графической концептуализации — ConceptTextField (shared,
  // общий для обоих фронтендов): тот же класс «концептуализация терапевта».
  'webapp/src/components/therapist/concept/ConceptArea.tsx':
    'концептуализация терапевта, не текст клиента',
  'shared/src/therapy/conceptGraph/ConceptTextField.tsx':
    'концептуализация терапевта (связи режимов), не текст клиента',
  // Общая обёртка поля с пределом длины (backend#29): сама ничего не знает о
  // содержании, детекция стоит у каждого вызывающего — они попадают в скан
  // через `<LimitedTextarea` (регэксп выше) и классифицируются поштучно.
  'shared/src/components/LimitedTextarea.tsx':
    'дочерний <textarea>-контрол с пределом длины, детекция у вызывающих',
};

// Файлы, где кризисная детекция ОБЯЗАНА появиться в рамках текущей задачи
// (правило №7 распространяется на новые компоненты свободного текста —
// LetterToSelf/SafePlace/дневники и т.п.). Список фиксирует ЦЕЛЕВОЕ
// состояние: пока детекцию не добавили параллельные PR-агенты, тест 3 будет
// красным — это ожидаемо и осознанно (см. отчёт), тесты 1/2 при этом не
// затрагиваются, т.к. эти файлы уже попадают в TEXTAREA_FILES и должны быть
// классифицированы отдельно (см. EXPECTED_CRISIS_FILES ниже).
const EXPECTED_CRISIS_FILES = [
  'webapp/src/components/NoteSheet.tsx',
  // «Мне плохо» (#746): шаги со свободным текстом и детекция переехали из
  // SchemaFlashcard.tsx в FlashcardSteps.tsx, оркестратор остался без <textarea>.
  'webapp/src/components/flashcard/FlashcardSteps.tsx',
  'webapp/src/components/exercises/LetterEx.tsx',
  'webapp/src/components/exercises/BeliefCheckEx.tsx',
  // Карточки схемы и режима (b17, 2026-11): вопросы со свободным текстом и детекция переехали
  // из FlashcardEx.tsx в cardFlow/CardQuestions.tsx, экраны выбора и «готово» — без <textarea>.
  'webapp/src/components/exercises/cardFlow/CardQuestions.tsx',
  // Дневниковые шиты — образец правильного пути (уже сделаны), санити-якорь
  // на случай, если грепы выше молча сломаются. В webapp форма дневника режимов
  // вынесена в ModeEntryForm — детекция живёт там (ModeEntrySheet теперь без
  // <textarea>: только выбор режима/тест).
  'webapp/src/components/diary/ModeEntryForm.tsx',
  'webapp/src/components/diary/GratitudeEntrySheet.tsx',
  'webapp/src/components/diary/SchemaEntrySheet.tsx',
  'webapp/src/components/diary/quickEntry/QuickWriteStep.tsx',
  // «Что случилось» в три шага (этап 4 простого клиента): поле сцены с
  // детекцией прямо в файле; CaseSceneScreen (старый поток) удалён с сайта.
  'webapp/src/components/caseFlow/CaseSceneStep.tsx',
];

describe('трипваер: кризисная детекция для свободного текста (правило №7)', () => {
  it('нет неклассифицированных <textarea>-файлов (новый = детекция или allowlist)', () => {
    const unclassified = TEXTAREA_FILES.filter((rel) => {
      const src = readFileSync(join(ROOT, rel), 'utf8');
      return !DETECT_CRISIS_RE.test(src) && !NON_THERAPEUTIC_ALLOWLIST[rel];
    });
    // Файлы, для которых детекцию ещё доводят параллельные агенты этого же
    // PR, не считаются «новым нарушением» — они уже явно поставлены в цель
    // (EXPECTED_CRISIS_FILES) и будут проверены отдельно тестом 3.
    const trulyUnclassified = unclassified.filter(
      (rel) => !EXPECTED_CRISIS_FILES.includes(rel),
    );
    expect(trulyUnclassified).toEqual([]);
  });

  it('allowlist не разросся сверх известного (может только сокращаться)', () => {
    // 18 → 19 (2026-08): админская проверка текста фразы перед сохранением
    // (HealthyAdultCheck). Поле админское — туда владелец вставляет фразу
    // пула, чтобы увидеть претензии до сохранения; это не свободный текст
    // клиента терапии. Потолок поднимается только так — правкой в диффе,
    // видимой на ревью, а не молча.
    // 19 → 20 (2026-08, перенос «Разбор случая» в webapp): CaseSceneScreen.tsx —
    // дочерний <textarea>-контрол потока, тот же класс, что уже допущенный
    // DiaryTextArea.tsx строкой выше (детекция стоит в родительском shared-хуке).
    // 20 → 18 (2026-10, frontends#5): поле «Запрос» формы записи получило
    // кризисную карточку — BookingForm.tsx и RequestField.tsx сняты с allowlist.
    // 18 → 19 (2026-10, backend#29): shared/LimitedTextarea.tsx — общий
    // контрол-обёртка `<textarea>` с `maxLength` и счётчиком, тот же класс
    // «дочерний контрол», что DiaryTextArea/CaseSceneScreen; вызывающие файлы
    // скан ловит по `<LimitedTextarea`.
    // 19 → 20 (2026-10, графическая концептуализация): shared/ConceptTextField —
    // поля «Откуда режим / Как проявляется / Что делаем в терапии» в кабинете
    // терапевта, тот же класс, что соседние ClientConceptFields/ConceptFieldsView
    // (их записи переехали за <textarea>, не добавились).
    // 20 → 19 (2026-10, простой клиент, этап 4): CaseSceneScreen.tsx удалён,
    // новое поле сцены (CaseSceneStep.tsx) само зовёт detectCrisisAny и стоит
    // в EXPECTED_CRISIS_FILES, а не в allowlist.
    // 19 → 20 (2026-11, карта режимов): modeMap/nodeParts.tsx — переименование
    // узла стало <textarea> (перенос строк), запись переехала из списка <input>.
    // 20 → 21 (2026-11, аудит холста #1039): modeMap/NodeMeaningFields.tsx —
    // поля потребности и ответа Здорового Взрослого вынесены из
    // ModeMapNodeEditor (правило №10); новых полей нет, у самого редактора
    // остались название и заметка, поэтому его запись тоже на месте.
    // 21 → 19 (2026-11): PlanSheet.tsx и TaskCreateSheet.tsx сняты — детекция
    // в них есть, запись «детекция не нужна» протухла (тест ниже).
    // 19 → 20 (2026-11, колесо потребностей): modeMap/WheelNeedRow.tsx (до
    // 2026-11-12 поле стояло в WheelFields.tsx — запись переехала за ним) — текст
    // листа «детский опыт / подростковый / как сейчас» по потребности; пишет
    // терапевт о клиенте на своём холсте (тот же класс, что NodeMeaningFields).
    // 20 → 21 (2026-11, «Что делали» в итогах сессии): SessionWorkItemCard.tsx —
    // тот же класс, что заметка о сессии в NewNoteForm: пишет терапевт.
    // 21 → 22 (2026-11, план работы #1337): plan/PlanItemForm.tsx — пункт плана
    // пишет терапевт, тот же класс, что SessionWorkItemCard.
    // 22 → 23 (2026-11, «В план» #1337): plan/PlanAddSheet.tsx — тот же текст
    // пункта плана, что в PlanItemForm, только взятый из справочника.
    // 23 → 24 (путь клиента #1522): plan/path/PathPhaseForm.tsx — цель фазы
    // пишет терапевт, тот же класс, что PlanItemForm.
    expect(Object.keys(NON_THERAPEUTIC_ALLOWLIST).length).toBeLessThanOrEqual(
      24,
    );
  });

  it('записи allowlist не протухли: в файле из списка нет детекции', () => {
    // Запись значит «детекция тут не нужна». Файл с детекцией и записью
    // разом молча проходил бы и после её удаления: сверка (A) не смотрит
    // дальше allowlist. Так в списке жили PlanSheet и TaskCreateSheet.
    const stale = [
      ...Object.keys(NON_THERAPEUTIC_ALLOWLIST),
      ...Object.keys(SHORT_INPUT_ALLOWLIST),
    ].filter((rel) =>
      DETECT_CRISIS_RE.test(readFileSync(join(ROOT, rel), 'utf8')),
    );
    expect(stale).toEqual([]);
  });

  it('BookingCrisisNote (форма записи на визитке) сам зовёт detectCrisisAny и карточку', () => {
    // Регэксп категории (A) засчитывает <BookingCrisisNote> как детекцию — якорь
    // против выродившегося в пустышку примитива.
    const src = readFileSync(
      join(ROOT, 'webapp/src/components/booking/BookingCrisisNote.tsx'),
      'utf8',
    );
    expect(src).toMatch(/detectCrisisAny/);
    expect(src).toMatch(/CrisisCardView/);
  });

  it('форма записи: оба экрана с полем «Запрос» и оба терминальных экрана подключают детекцию', () => {
    // RequestField — единственный <textarea> «Запроса» (BookingForm и
    // BookingPicker берут его); результат — DoneScreen/AwaitPaymentScreen и
    // «Заявка отправлена» простой формы. Потеря любого звена — карточки нет.
    for (const rel of [
      'webapp/src/components/booking/RequestField.tsx',
      'webapp/src/components/booking/BookingResultScreens.tsx',
      'webapp/src/pages/landing/BookingForm.tsx',
    ]) {
      expect(readFileSync(join(ROOT, rel), 'utf8')).toMatch(
        /BookingCrisisNote/,
      );
    }
  });

  it('санити: ключевые терапевтические шиты подключают детекцию (diary + letter/safe place и т.п.)', () => {
    const missing = EXPECTED_CRISIS_FILES.filter((rel) => {
      const src = readFileSync(join(ROOT, rel), 'utf8');
      return !DETECT_CRISIS_RE.test(src);
    });
    // ВАЖНО: до посадки правок параллельных агентов (LetterToSelf, SafePlace,
    // дневники и т.д.) этот тест красный — это ожидаемо, см. отчёт задачи.
    // Дневниковые шиты (последние 6 в EXPECTED_CRISIS_FILES) уже должны
    // проходить сегодня — это якорь, что regex/пути верны.
    expect(missing).toEqual([]);
  });
});

// ─── <input> свободного текста (аудит 2026-10) ──────────────────────────────

// (C1) Дочерние контролы (поле в одном файле, детектор — в другом) —
// INPUT_CHILD_CONTROLS в src/test-support/crisis-field-files.ts.

// (C2) Короткое поле не о переживаниях. Сокращать можно, добавлять — с ревью.
const SHORT_INPUT_ALLOWLIST: Record<string, string> = {
  'webapp/src/components/therapist/plan/path/PathPhaseForm.tsx':
    'терапевт: название фазы пути и срок в неделях',
  'webapp/src/components/therapist/plan/path/PathSaveTemplate.tsx':
    'терапевт: название своего шаблона пути',
  // Имя, контакт, код — у поля свой формат, о себе там не пишут.
  'webapp/src/pages/login/RecoveryCodeField.tsx':
    'резервный код входа 2FA (hex), о переживаниях там не пишут',
  'webapp/src/components/settingsSheet/NameAddressSections.tsx':
    'имя пользователя, до 50 символов',
  'webapp/src/components/BookingPicker.tsx':
    'имя в записи на приём; «Запрос» — RequestField с BookingCrisisNote',
  'webapp/src/components/booking/ContactChannelField.tsx':
    'контакт для связи (телефон, @ник)',
  'webapp/src/components/settingsSheet/PartnerSection.tsx':
    'код приглашения пары',
  'webapp/src/components/settingsSheet/TherapistCodeForm.tsx':
    'код приглашения терапевта',
  // Поиск по готовому списку (клиенты, режимы, команды) — текст никуда не сохраняется.
  'webapp/src/components/appShell/SidebarClients.tsx':
    'поиск клиента в шапке кабинета',
  'webapp/src/components/therapist/ClientListView.tsx':
    'поиск клиента в списке',
  'webapp/src/components/therapist/guide/marks/ClientRosterPick.tsx':
    'поиск клиента в списке при выборе из справочника',
  // Терапевтская сторона — имя клиента, подписи концептуализации.
  'webapp/src/components/therapist/AddClientForm.tsx':
    'терапевт: имя нового клиента',
  'webapp/src/components/therapist/ClientHeader.tsx':
    'терапевт: переименование клиента',
  'webapp/src/components/therapist/SessionWorkItemCard.tsx':
    'терапевт: название своего упражнения в пункте «Что делали»',
  'shared/src/therapy/conceptGraph/ConceptAliasField.tsx':
    'концептуализация терапевта: своё имя режима клиента',
  // Карта режимов — короткие подписи узлов, стрелок и дорожек. Тот же класс,
  // что ModeMapNodeEditor в NON_THERAPEUTIC_ALLOWLIST; нужна ли там карточка —
  // решение владельца (docs/open/audit-2026-10.md).
  'webapp/src/components/ModeMapCoupleLanes.tsx':
    'карта режимов: имя партнёра на дорожке',
  'webapp/src/components/ModeMapPalette.tsx':
    'карта режимов: поиск режима или схемы в палитре',
  'webapp/src/components/ModeMapSelector.tsx': 'карта режимов: название карты',
  'webapp/src/components/modeMap/CustomModesPalette.tsx':
    'карта режимов: название своего режима',
  'webapp/src/components/modeMap/ModeMapEdgeEditor.tsx':
    'карта режимов: подпись стрелки',
};

describe('трипваер: кризисная детекция для <input> свободного текста (правило №7)', () => {
  it('нет неклассифицированных файлов с <input> свободного текста', () => {
    const unclassified = FREE_INPUT_FILES.filter((rel) => {
      const src = readFileSync(join(ROOT, rel), 'utf8');
      return (
        !DETECT_CRISIS_RE.test(src) &&
        !NON_THERAPEUTIC_ALLOWLIST[rel] &&
        !INPUT_CHILD_CONTROLS[rel] &&
        !SHORT_INPUT_ALLOWLIST[rel]
      );
    });
    expect(unclassified).toEqual([]);
  });

  it('allowlist коротких полей не разросся (может только сокращаться)', () => {
    // 24 (2026-11, первый обход <input>): имена, коды (в т.ч. резервный код
    // 2FA из #897), поиск, терапевтская сторона, подписи карты режимов, админка.
    // 25 («Что делали» в итогах сессии): название своего упражнения, пишет терапевт.
    expect(Object.keys(SHORT_INPUT_ALLOWLIST).length).toBeLessThanOrEqual(25);
  });

  it('записи <input>-классификации не протухли: в файле ещё есть свободное поле', () => {
    const stale = [
      ...Object.keys(SHORT_INPUT_ALLOWLIST),
      ...Object.keys(INPUT_CHILD_CONTROLS),
    ].filter((rel) => !FREE_INPUT_FILES.includes(rel));
    expect(stale).toEqual([]);
  });

  it('у каждого дочернего контрола детектор реально зовёт detectCrisis*', () => {
    const blind = Object.values(INPUT_CHILD_CONTROLS)
      .map((c) => c.detector)
      .filter(
        (rel) => !/detectCrisis/.test(readFileSync(join(ROOT, rel), 'utf8')),
      );
    expect(blind).toEqual([]);
  });

  it('скан не ослеп: известные поля свободного текста попадают в выборку', () => {
    // Контрольный образец: без него сломанный разбор тегов дал бы пустую
    // выборку и зелёный тест выше.
    expect(FREE_INPUT_FILES).toContain(
      'webapp/src/components/exercises/beliefCheck/EviList.tsx',
    );
  });
});

it('освобождённое поле под своим именем тега не прячет потребителей (правило №7)', () => {
  const excused = {
    ...NON_THERAPEUTIC_ALLOWLIST,
    ...SHORT_INPUT_ALLOWLIST,
    ...INPUT_CHILD_CONTROLS,
  };
  const files = frontendSources();
  expect(
    uncoveredWrapperConsumers(
      files,
      [...TEXTAREA_FILES, ...FREE_INPUT_FILES],
      (p) => p in excused || DETECT_CRISIS_RE.test(files[p]),
      (src) => DETECT_CRISIS_RE.test(src),
    ),
  ).toEqual(Object.keys(WRAPPER_CONSUMERS).sort());
});

describe('признак свободного текста у <input> (free-text-inputs.ts)', () => {
  const one = (jsx: string) => {
    const tags = inputTags(jsx);
    expect(tags).toHaveLength(1);
    return isStructuredInput(tags[0]);
  };

  it('свободный текст: без type, type="text", стрелка в обработчике не режет тег', () => {
    expect(
      one(
        '<input value={v} onChange={e => set(e.target.value)} placeholder="Своё слово" />',
      ),
    ).toBe(false);
    expect(one('<input type="text" maxLength={60} />')).toBe(false);
    expect(one("<input type={'text'} />")).toBe(false);
    // Контроль: readOnly={false} — поле редактируется, это свободный ввод.
    expect(one('<input readOnly={false} value={v} />')).toBe(false);
  });

  it('структура: формат, код, поиск, только-чтение, ловушка для ботов', () => {
    expect(one('<input type="email" />')).toBe(true);
    expect(one('<input type="number" min={10} />')).toBe(true);
    expect(one('<input type="search" />')).toBe(true);
    expect(
      one(
        '<input type="checkbox" checked={a} onChange={e => b(e.target.checked)} />',
      ),
    ).toBe(true);
    expect(one('<input autoComplete="one-time-code" maxLength={6} />')).toBe(
      true,
    );
    expect(one('<input inputMode="numeric" />')).toBe(true);
    expect(one('<input readOnly value={url} />')).toBe(true);
    expect(one('<input type="text" tabIndex={-1} aria-hidden="true" />')).toBe(
      true,
    );
  });

  it('файл: одно свободное поле среди структурных — кандидат', () => {
    expect(
      hasFreeTextInput('<input type="email" /><input value={name} />'),
    ).toBe(true);
    expect(
      hasFreeTextInput('<input type="email" /><input inputMode="numeric" />'),
    ).toBe(false);
  });
});

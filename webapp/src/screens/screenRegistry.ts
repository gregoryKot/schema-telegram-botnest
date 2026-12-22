// Реестр экранов: каждый полноэкранный лист, диалог, шаг потока и рамка сайта — файл и как
// открыть (маршрут + действие). Сверку держит scripts/check-screen-registry.mjs; порядок — по file.

export type ScreenKind = 'sheet' | 'dialog' | 'frame' | 'step' | 'menu';

export interface ScreenEntry {
  id: string;
  file: string;
  kind: ScreenKind;
  /** Маршрут страницы, где живёт кнопка; '*' — рамка, открывается потребителями. */
  route: string;
  /** Действие: «Раздел → «Кнопка»». */
  open: string;
  /** То же шагами после перехода на route (e2e-browser/screen-registry.spec.ts); stepsPhone — на телефоне (<768px). */
  steps?: readonly OpenStep[]; stepsPhone?: readonly OpenStep[];
  /** Кто открывает на стабе: клиент (по умолчанию), гость, терапевт; «-new»/new — подсказки первого входа не видены. */
  who?: 'guest' | 'therapist' | 'therapist-new' | 'new';
  /** Знак открытого листа «text:…» или «css:…»; по умолчанию — новый слой поверх страницы. */
  see?: string;
}

/** «вид:значение»: btn/link/tab — роль и подстрока имени, text — текст, tid — data-testid,
 *  css — селектор, rclick — правый клик по селектору, key — клавиша, type — ввод с клавиатуры, size — окно «ШxВ». */
export type OpenStep = `${'btn' | 'link' | 'tab' | 'text' | 'tid' | 'css' | 'rclick' | 'key' | 'type' | 'size'}:${string}`;

export const SCREENS: readonly ScreenEntry[] = [
  { id: 'achievement-detail', file: 'webapp/src/components/AchievementDetail.tsx', kind: 'dialog', route: '/profile', open: 'Профиль → «Достижения» → выбрать значок', steps: ['btn:Достижения', 'css:.cpf-dlg-grid > *'], see: 'css:[aria-label="Первый шаг"]' },
  { id: 'address-form-picker', file: 'webapp/src/components/AddressFormPicker.tsx', kind: 'step', route: '/today', open: 'Первый вход: выбор формы обращения, идёт раньше согласий', steps: [], see: 'css:[aria-label="Как удобнее общаться?"]' },
  { id: 'bottom-sheet-shell', file: 'webapp/src/components/BottomSheetShell.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'celebration-dialog', file: 'webapp/src/components/CelebrationDialog.tsx', kind: 'dialog', route: '/today', open: 'Сегодня → «Трекер» → оценить все пять потребностей (первый раз за день): окно праздника серии', steps: ['btn:ТРЕКЕР', 'btn:Наполовину'], see: 'css:[aria-label$=" подряд"]' },
  { id: 'check-in-sheet', file: 'webapp/src/components/CheckInSheet.tsx', kind: 'dialog', route: '/diary', open: 'История потребностей при просроченном плане: окно «как прошёл шаг»', steps: ['btn:Трекер:'], see: 'text:Получилось?' },
  { id: 'command-palette', file: 'webapp/src/components/CommandPalette.tsx', kind: 'menu', route: '/today', open: 'Верхняя панель → «Поиск» или ⌘K / Ctrl+K', steps: ['btn:Перейти к'], stepsPhone: ['btn:Поиск'] },
  { id: 'confirm-dialog', file: 'webapp/src/components/ConfirmDialog.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'consent-screen', file: 'webapp/src/components/ConsentScreen.tsx', kind: 'step', route: '/today', open: 'Первый вход (или обновление согласий): экран согласий после выбора формы обращения', steps: [], see: 'css:[aria-label="Приветствие"]' },
  { id: 'delete-account-dialog', file: 'webapp/src/components/DeleteAccountDialog.tsx', kind: 'dialog', route: '/profile', open: 'Профиль → «Удалить аккаунт» (также Настройки → Данные)', steps: ['btn:Удалить аккаунт'] },
  { id: 'dialog', file: 'webapp/src/components/Dialog.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'diaries-overlay', file: 'webapp/src/components/DiariesOverlay.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Задания и цели» → задание-дневник', steps: ['btn:Задания и цели', 'css:.sk-overlay .cp-task'], see: 'css:.cd-sheet-scroll' },
  { id: 'donate-nudge', file: 'webapp/src/components/DonateNudge.tsx', kind: 'dialog', route: '/today', open: 'Сам появляется раз в ~30 дней, не новичку (после 3 дней)', steps: [], see: 'css:[aria-label="Поддержать проект"]' },
  { id: 'dropdown', file: 'webapp/src/components/Dropdown.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'fallback-text-sheet', file: 'webapp/src/components/FallbackTextSheet.tsx', kind: 'sheet', route: '/diary', open: 'История потребностей → «Карточка недели» → «Поделиться» (если не вышло)', steps: ['btn:Трекер:', 'tab:Неделя', 'btn:Карточка недели', 'btn:Поделиться'], see: 'text:Поделиться текстом' },
  { id: 'history-confirm-dialog', file: 'webapp/src/components/HistoryConfirmDialog.tsx', kind: 'dialog', route: '/practice', open: 'Практики → «Планы» → у плана «Убрать»', steps: ['btn:Планы поддержки', 'btn:Убрать'] },
  { id: 'history-sheet', file: 'webapp/src/components/HistorySheet.tsx', kind: 'sheet', route: '/diary', open: 'Записи → запись трекера → история; из трекера «История →»', steps: ['btn:Трекер:'] },
  { id: 'index-info-sheet', file: 'webapp/src/components/IndexInfoSheet.tsx', kind: 'sheet', route: '/diary', open: 'История потребностей → центр колеса дня', steps: ['btn:Трекер:', 'css:svg.nw circle.u-pointer'] },
  { id: 'join-confirm-sheet', file: 'webapp/src/components/JoinConfirmSheet.tsx', kind: 'step', route: '/today?startapp=therapy_ABCDEF123456', open: 'Ссылка-приглашение с ?startapp=therapy_КОД или pair_КОД', steps: [], see: 'text:Присоединиться' },
  { id: 'journey-sheet', file: 'webapp/src/components/JourneySheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Мой путь» (или Профиль → плитка «Мой путь»)', steps: ['btn:Мой путь'] },
  { id: 'mode-map-context-menu', file: 'webapp/src/components/ModeMapContextMenu.tsx', kind: 'menu', route: '/cabinet/:clientId/maps', open: 'Кабинет → клиент → «Карты» (с компьютера) → ПКМ по холсту или узлу; у клиента карта только для чтения', steps: ['size:1280x844', 'btn:Свободный холст', 'rclick:.react-flow__pane'], who: 'therapist', see: 'css:.mm2-ctx' },
  { id: 'mode-picker-sheet', file: 'webapp/src/components/ModePickerSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Режимы → «+ Добавить режим»', steps: ['css:.cs-block:has(h3:text-is("Мои режимы")) .ds-link'], stepsPhone: ['tab:Режимы', 'btn:+ Добавить режим'] },
  { id: 'need-advice-modal', file: 'webapp/src/components/NeedAdviceModal.tsx', kind: 'dialog', route: '/diary', open: 'История потребностей → потребность → «?» у «Попробуй сегодня»', steps: ['btn:Трекер:', 'btn:Привязанность', 'btn:Пояснение'] },
  { id: 'need-detail-sheet', file: 'webapp/src/components/NeedDetailSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Потребности → тап по потребности', steps: ['btn:Привязанность'], stepsPhone: ['tab:Потребности', 'btn:Привязанность'] },
  { id: 'need-history-sheet', file: 'webapp/src/components/NeedHistorySheet.tsx', kind: 'sheet', route: '/diary', open: 'История потребностей → тап по потребности в колесе дня', steps: ['btn:Трекер:', 'css:svg.nw path[fill=transparent]'] },
  { id: 'need-today-sheet', file: 'webapp/src/components/NeedTodaySheet.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → «Трекер» → вопрос → «Подробнее о потребности»', steps: ['btn:ТРЕКЕР', 'btn:Подробнее о потребности'] },
  { id: 'note-sheet', file: 'webapp/src/components/NoteSheet.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → «Трекер» → оценить день → «Заметка»', steps: ['btn:ТРЕКЕР', 'btn:Наполовину', 'btn:Заметка'] },
  { id: 'overlay-frame', file: 'webapp/src/components/OverlayFrame.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'plan-sheet', file: 'webapp/src/components/PlanSheet.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Планы» → плитка потребности (также Трекер → «Совсем нет» → шаг на завтра)', steps: ['btn:Планы поддержки', 'btn:Привязанность'] },
  { id: 'plans-screen', file: 'webapp/src/components/PlansScreen.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Планы»', steps: ['btn:Планы поддержки'] },
  { id: 'practices-screen', file: 'webapp/src/components/PracticesScreen.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Что питает»', steps: ['btn:Маленькие действия'] },
  { id: 'schema-detail-sheet', file: 'webapp/src/components/SchemaDetailSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Схемы → «Выраженные схемы» → тап по схеме', steps: ['btn:Покинутость / Нестабильность'] },
  { id: 'schema-flashcard', file: 'webapp/src/components/SchemaFlashcard.tsx', kind: 'sheet', route: '/today', open: 'Верхняя панель → «Мне плохо» (также Практики)', steps: ['btn:Мне плохо'], stepsPhone: ['link:Ещё', 'btn:Практики', 'css:.cr-row:has-text("Мне плохо")'] },
  { id: 'schema-info-sheet', file: 'webapp/src/components/SchemaInfoSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → «Библиотека»', steps: ['btn:Библиотека'] },
  { id: 'schema-picker-sheet', file: 'webapp/src/components/SchemaPickerSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Схемы → «+ Добавить схему»', steps: ['btn:+ Добавить'] },
  { id: 'settings', file: 'webapp/src/components/SettingsSheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Настройки» (на ПК: подвал меню слева)', steps: ['btn:Настройки'] },
  { id: 'task-create-sheet', file: 'webapp/src/components/TaskCreateSheet.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Задания и цели» → «+ Поставить цель»', steps: ['btn:Задания и цели', 'btn:Поставить цель'], see: 'css:.sk-create-head' },
  { id: 'therapist-privacy-disclaimer', file: 'webapp/src/components/TherapistPrivacyDisclaimer.tsx', kind: 'step', route: '/cabinet', open: 'Первый вход терапевта в кабинет: одноразовая памятка о приватности', steps: [], who: 'therapist-new', see: 'css:.sk-priv' },
  { id: 'tracker-overlay', file: 'webapp/src/components/TrackerOverlay.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → «Трекер»', steps: ['btn:ТРЕКЕР'] },
  { id: 'weekly-card-sheet', file: 'webapp/src/components/WeeklyCardSheet.tsx', kind: 'sheet', route: '/diary', open: 'История потребностей → «Карточка недели →»', steps: ['btn:Трекер:', 'tab:Неделя', 'btn:Карточка недели'] },
  { id: 'why-sheet', file: 'webapp/src/components/WhySheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Зачем это всё»', steps: ['btn:Зачем это всё'] },
  { id: 'ysq-test-sheet', file: 'webapp/src/components/YSQTestSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → плитка теста на схемы (или Библиотека → тест)', steps: ['btn:Начать тест'] },
  { id: 'app-overlays', file: 'webapp/src/components/appShell/AppOverlays.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'client-booking-sheet', file: 'webapp/src/components/booking/ClientBookingSheet.tsx', kind: 'sheet', route: '/profile', open: 'Профиль → карточка терапевта → «Записаться на сессию»' },
  { id: 'case-done-screen', file: 'webapp/src/components/caseFlow/CaseDoneScreen.tsx', kind: 'step', route: '/today', open: 'Сегодня → «Что случилось» → пройти до конца → «Записано»', steps: ['btn:Что случилось', 'css:textarea', 'type:Ссора', 'btn:Дальше', 'btn:Спокойно, хорошо', 'btn:Записать так'], see: 'text:Записано' },
  { id: 'case-flow-screen', file: 'webapp/src/components/caseFlow/CaseFlowScreen.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → «Что случилось»', steps: ['btn:Что случилось'] },
  { id: 'case-step-screen', file: 'webapp/src/components/caseFlow/CaseStepScreen.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'customize-sheet-frame', file: 'webapp/src/components/customize/CustomizeSheetFrame.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'gratitude-entry-sheet', file: 'webapp/src/components/diary/GratitudeEntrySheet.tsx', kind: 'sheet', route: '/diary', open: 'Записи → «Записать» → тег «Благодарность» (или ⌘K → «Благодарность»)', steps: ['btn:Записать', 'css:[role=radio]:has-text("Благодарность")', 'btn:Заполнить подробно'], see: 'css:[aria-label="Дневник благодарности"]' },
  { id: 'mode-doubt-sheet', file: 'webapp/src/components/diary/ModeDoubtSheet.tsx', kind: 'sheet', route: '/diary', open: 'Дневник режима → выбрать режим → «Сомневаешься? Сравни с похожими»', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно', 'btn:Знаю режим', 'btn:Уязвимый Ребёнок', 'btn:Сомневаешься'] },
  { id: 'mode-entry-done', file: 'webapp/src/components/diary/ModeEntryDone.tsx', kind: 'step', route: '/diary', open: 'Дневник режима → сохранить запись → экран «Сохранено»', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно', 'btn:Знаю режим', 'btn:Уязвимый Ребёнок', 'css:textarea', 'type:Спор', 'btn:Сохранить'], see: 'text:сохранена' },
  { id: 'mode-entry-form', file: 'webapp/src/components/diary/ModeEntryForm.tsx', kind: 'step', route: '/diary', open: 'Дневник режима → выбрать режим → форма записи', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно', 'btn:Знаю режим', 'btn:Уязвимый Ребёнок'], see: 'text:Сомневаешься? Сравни с похожими' },
  { id: 'mode-entry-sheet', file: 'webapp/src/components/diary/ModeEntrySheet.tsx', kind: 'sheet', route: '/diary', open: 'Записи → «Записать» → тег «Режим» → «Заполнить подробно →»', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно'], see: 'css:[aria-label="Дневник режимов"]' },
  { id: 'mode-select-screen', file: 'webapp/src/components/diary/ModeSelectScreen.tsx', kind: 'step', route: '/diary', open: 'Дневник режима → первый шаг: выбор режима', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно'], see: 'text:Знаю режим' },
  { id: 'diary-quick-entry', file: 'webapp/src/components/diary/QuickEntrySheet.tsx', kind: 'sheet', route: '/diary', open: 'Записи → «Записать» (также Сегодня → «Дневник»)', steps: ['btn:Записать'] },
  { id: 'schema-entry-sheet', file: 'webapp/src/components/diary/SchemaEntrySheet.tsx', kind: 'sheet', route: '/diary', open: 'Записи → «Записать» → тег «Схема» → «Заполнить подробно →»', steps: ['btn:Записать', 'css:[role=radio]:has-text("Схема")', 'btn:Заполнить подробно'], see: 'css:[aria-label="Дневник схем"]' },
  { id: 'belief-check', file: 'webapp/src/components/exercises/BeliefCheckEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Проверка убеждения»', steps: ['btn:Проверка убеждения'] },
  { id: 'childhood-wheel', file: 'webapp/src/components/exercises/ChildhoodWheelEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Колесо детства» (также Мои паттерны → Потребности)', steps: ['btn:Колесо детства'] },
  { id: 'ex-done-page', file: 'webapp/src/components/exercises/ExDonePage.tsx', kind: 'step', route: '/practice', open: 'Любое упражнение → дойти до конца → экран «Готово»', steps: ['btn:Безопасное место', 'css:textarea', 'type:Дача', 'css:#safe-place-see', 'type:Веранда', 'btn:Сохранить место'], see: 'text:Закрыть' },
  { id: 'ex-screen', file: 'webapp/src/components/exercises/ExScreen.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'flashcard-ex', file: 'webapp/src/components/exercises/FlashcardEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Карточка схемы» или «Карточка режима»', steps: ['btn:Карточка схемы'] },
  { id: 'letter-ex', file: 'webapp/src/components/exercises/LetterEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Письмо себе в детстве»', steps: ['btn:Письмо себе в детстве'] },
  { id: 'phrase-check', file: 'webapp/src/components/exercises/PhraseCheckEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Критик или забота?»', steps: ['btn:Критик или забота'] },
  { id: 'safe-place', file: 'webapp/src/components/exercises/SafePlaceEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Безопасное место»', steps: ['btn:Безопасное место'] },
  { id: 'warm-words', file: 'webapp/src/components/exercises/WarmWordsEx.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Тёплые слова» (также Профиль → «Мои тёплые слова»)', steps: ['btn:Тёплые слова'] },
  { id: 'childhood-fill', file: 'webapp/src/components/exercises/childhoodWheel/ChildhoodFill.tsx', kind: 'step', route: '/practice', open: 'Колесо детства → «Начать» → оценки по потребностям', steps: ['btn:Колесо детства', 'btn:Оценить детство'], see: 'text:Посмотреть результат' },
  { id: 'childhood-intro', file: 'webapp/src/components/exercises/childhoodWheel/ChildhoodIntro.tsx', kind: 'step', route: '/practice', open: 'Практики → «Колесо детства» → вводный экран', steps: ['btn:Колесо детства'] },
  { id: 'childhood-result', file: 'webapp/src/components/exercises/childhoodWheel/ChildhoodResult.tsx', kind: 'step', route: '/practice', open: 'Колесо детства → оценить все потребности → итог', steps: ['btn:Колесо детства'], see: 'text:Изменить' },
  { id: 'childhood-delete-dialog', file: 'webapp/src/components/exercises/childhoodWheel/useChildhoodDelete.tsx', kind: 'dialog', route: '/practice', open: 'Колесо детства → итог → удалить результаты', steps: ['btn:Колесо детства', 'btn:Удалить'] },
  { id: 'phrase-history-card', file: 'webapp/src/components/exercises/phraseCheckEx/PhraseHistoryCard.tsx', kind: 'sheet', route: '/practice', open: '«Критик или забота?» → история фраз → тап по строке', steps: ['btn:Критик или забота', 'btn:Открыть разбор'] },
  { id: 'flashcard-frame', file: 'webapp/src/components/flashcard/FlashcardFrame.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'journey-detail-layer', file: 'webapp/src/components/journey/JourneyDetailLayer.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Мой путь» → открыть запись', steps: ['btn:Мой путь', 'btn:Трекер: 14 отметок', 'btn:Открыть: Трекер'], see: 'text:Поделиться карточкой' },
  { id: 'mode-about-sheet', file: 'webapp/src/components/patternSheet/ModeAboutSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → тап по режиму → «О режиме»', steps: ['btn:Уязвимый Ребёнок карточка', 'btn:О режиме'], stepsPhone: ['tab:Режимы', 'btn:Уязвимый Ребёнок', 'btn:О режиме'] },
  { id: 'pattern-sheet', file: 'webapp/src/components/patternSheet/PatternSheet.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → тап по своей схеме или режиму в списке', steps: ['btn:Покинутость карточка'] },
  { id: 'breathing-sheet', file: 'webapp/src/components/practice/BreathingSheet.tsx', kind: 'sheet', route: '/today', open: '⌘K → «Дыхание 4-4-6» (также итог разбора, «Что поможет» паттерна)', steps: ['btn:Перейти к', 'css:.cmd-panel input', 'type:Дыхание', 'key:Enter'], stepsPhone: ['btn:Поиск', 'css:.cmd-panel input', 'type:Дыхание', 'key:Enter'], see: 'css:.qb--sheet' },
  { id: 'step-flow-sheet', file: 'webapp/src/components/practice/StepFlowSheet.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Заземление 5-4-3-2-1» или «Техника «Стоп»»', steps: ['btn:Заземление'] },
  { id: 'mode-checkin-overlay', file: 'webapp/src/components/schemaInfoSheet/ModeCheckinOverlay.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → «Библиотека» → Режимы → чек-ин «Режим прямо сейчас»', steps: ['btn:Библиотека', 'css:.ss-sheet button:text-is("Режимы")', 'btn:Режим прямо сейчас'] },
  { id: 'ss-sheet', file: 'webapp/src/components/schemaSheets/SsSheet.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'self-map-overlay', file: 'webapp/src/components/selfMap/SelfMapOverlay.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → знак «Карта себя» (также Ещё; Режимы → «Где это на карте себя →»)', steps: ['btn:Карта себя'] },
  { id: 'self-map-screen', file: 'webapp/src/components/selfMap/SelfMapScreen.tsx', kind: 'step', route: '/today', open: 'Сегодня → знак «Карта себя» → сама карта', steps: ['btn:Карта себя'] },
  { id: 'about-sheet', file: 'webapp/src/components/settingsSheet/AboutSheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Настройки» → «О приложении»', steps: ['btn:Настройки', 'btn:О приложении'] },
  { id: 'my-subscription-row', file: 'webapp/src/components/settingsSheet/MySubscriptionRow.tsx', kind: 'dialog', route: '/more', open: 'Настройки → Данные → «Отменить подписку» (при активной подписке)', steps: ['btn:Настройки', 'btn:Отменить подписку'], see: 'text:Отменить подписку?' },
  { id: 'sub-screen', file: 'webapp/src/components/settingsSheet/SubScreen.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'therapist-sections', file: 'webapp/src/components/settingsSheet/TherapistSections.tsx', kind: 'dialog', route: '/more', open: 'Настройки → «Мой терапевт» → «Отключиться от терапевта» (при связи)', steps: ['btn:Настройки', 'btn:Отключиться от терапевта'] },
  { id: 'ysq-data-delete-button', file: 'webapp/src/components/settingsSheet/YsqDataDeleteButton.tsx', kind: 'dialog', route: '/more', open: 'Настройки → Данные → «Конфиденциальность» → «Удалить результаты теста»', steps: ['btn:Настройки', 'btn:Конфиденциальность', 'btn:Удалить результаты теста'] },
  { id: 'settings-ui', file: 'webapp/src/components/settingsSheet/ui.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'step-up-dialog', file: 'webapp/src/components/stepUp/StepUpDialog.tsx', kind: 'dialog', route: '/account', open: 'Аккаунт с 2FA: привязка способа входа → запрос кода', steps: ['btn:Привязать'], see: 'css:.su-head' },
  { id: 'concept-fullscreen-sheet', file: 'webapp/src/components/therapist/ConceptFullscreenSheet.tsx', kind: 'frame', route: '*', open: 'рамка: открывается потребителями' },
  { id: 'session-work-picker-sheet', file: 'webapp/src/components/therapist/SessionWorkPickerSheet.tsx', kind: 'sheet', route: '/cabinet/:clientId/sessions', open: 'Клиент → «Сессии» → «+ что делали на сессии» (телефон)', steps: ['size:390x844', 'btn:+ что делали на сессии'], who: 'therapist' },
  { id: 'former-client-card', file: 'webapp/src/components/therapist/former/FormerClientCard.tsx', kind: 'step', route: '/cabinet', open: 'Кабинет → «Бывшие клиенты» → карточка клиента в списке', steps: ['btn:Бывшие клиенты', 'css:.fc-page .tc-tile'], who: 'therapist' },
  { id: 'former-clients-sheet', file: 'webapp/src/components/therapist/former/FormerClientsSheet.tsx', kind: 'sheet', route: '/cabinet', open: 'Кабинет терапевта → «Бывшие клиенты»', steps: ['btn:Бывшие клиенты'], who: 'therapist', see: 'css:.fc-page' },
  { id: 'specialist-sheet', file: 'webapp/src/components/therapy/SpecialistSheet.tsx', kind: 'sheet', route: '/practice', open: 'Практики → карточка «Терапия» → «Специалист» (без терапевта)', steps: ['btn:Специалист'] },
  { id: 'talk-sheet', file: 'webapp/src/components/therapy/TalkSheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Поговорить с кем-то» (без терапевта)', steps: ['btn:Поговорить с кем-то Если'] },
  { id: 'first-run-tour', file: 'webapp/src/components/tour/FirstRunTour.tsx', kind: 'sheet', route: '/today', open: 'Сегодня → «Зачем это?» (новичку открывается сам)', steps: [], who: 'new', see: 'css:[role=dialog]' },
  { id: 'tracker-completion', file: 'webapp/src/components/trackerOverlay/CompletionScreen.tsx', kind: 'step', route: '/today', open: 'Сегодня → «Трекер» → оценить все пять потребностей', steps: ['btn:ТРЕКЕР', 'btn:Наполовину'], see: 'text:Поправить ответы' },
  { id: 'ysq-question', file: 'webapp/src/components/ysq/YsqQuestion.tsx', kind: 'step', route: '/schemas', open: 'Тест на схемы → вопросы теста', steps: ['btn:Начать тест', 'css:button:text-is("Начать тест")'], see: 'css:.ss-test [role=radio]' },
  { id: 'product-mobile-menu', file: 'webapp/src/pages/landing/ProductMobileMenu.tsx', kind: 'menu', route: '/', open: 'Гость на телефоне: шапка лендинга → бургер «Открыть меню»', steps: ['size:390x844', 'btn:Открыть меню'], who: 'guest' },
  { id: 'crisis-contacts-sheet', file: 'webapp/src/sections/practice/CrisisContactsSheet.tsx', kind: 'sheet', route: '/more', open: 'Ещё → «Мне очень плохо»', steps: ['btn:Мне очень плохо'] },
  { id: 'self-help-sheet', file: 'webapp/src/sections/practice/SelfHelpSheet.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Важное о самопомощи»', steps: ['btn:Важное о самопомощи'] },
  { id: 'achievements-dialog', file: 'webapp/src/sections/profile/AchievementsDialog.tsx', kind: 'dialog', route: '/profile', open: 'Профиль → «Достижения»', steps: ['btn:Достижения'] },
  { id: 'best-day-dialog', file: 'webapp/src/sections/profile/BestDayDialog.tsx', kind: 'dialog', route: '/profile', open: 'Профиль → блок паттернов → «?» у «Лучший день»', steps: ['btn:Что такое лучший день'] },
  { id: 'portrait-sheet', file: 'webapp/src/sections/profile/PortraitSheet.tsx', kind: 'sheet', route: '/profile', open: 'Профиль → «Мой портрет»', steps: ['btn:Мой портрет'] },
  { id: 'my-path-sheet', file: 'webapp/src/sections/profile/MyPathSheet.tsx', kind: 'sheet', route: '/profile', open: 'Профиль → карточка «Терапевт» → «Путь терапии» (терапевт включил показ)', steps: ['btn:Путь терапии'], see: 'css:[aria-label="Путь терапии"]' },
  { id: 'mode-ex-overlay', file: 'webapp/src/sections/schemas/ModeExOverlay.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Режимы → режим в карте (телефон: карточка «Познакомься с Критиком»)', steps: ['btn:Детские режимы', 'btn:Уязвимый Ребёнок'], stepsPhone: ['tab:Режимы', 'btn:Все режимы', 'btn:Детские режимы', 'btn:Уязвимый Ребёнок'] },
  { id: 'mode-map-banner', file: 'webapp/src/sections/schemas/ModeMapBanner.tsx', kind: 'sheet', route: '/schemas', open: 'Мои паттерны → Режимы → «Графические карты» (если карты есть)', steps: ['btn:Графические карты'], stepsPhone: ['tab:Режимы', 'btn:Графические карты'] },
  { id: 'all-tasks-overlay', file: 'webapp/src/sections/today/AllTasksOverlay.tsx', kind: 'sheet', route: '/practice', open: 'Практики → «Задания и цели»', steps: ['btn:Задания и цели'] },
  { id: 'share-card-sheet', file: 'webapp/src/share/ShareCardSheet.tsx', kind: 'sheet', route: '/today', open: 'Трекер → финал → «Поделиться днём» (также Достижения → значок → «Поделиться»)', steps: ['btn:ТРЕКЕР', 'btn:Наполовину', 'btn:Поделиться днём'] },
  { id: 'share-pick-sheet', file: 'webapp/src/share/SharePickSheet.tsx', kind: 'sheet', route: '/diary', open: 'Дневник режима → «Сохранено» → «Поделиться»', steps: ['btn:Записать', 'css:[role=radio]:has-text("Режим")', 'btn:Заполнить подробно', 'btn:Знаю режим', 'btn:Уязвимый Ребёнок', 'css:textarea', 'type:Спор', 'btn:Шаг 8', 'css:textarea', 'type:Слова', 'btn:Сохранить запись', 'btn:Поделиться'] },
];

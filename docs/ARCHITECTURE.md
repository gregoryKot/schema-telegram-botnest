# Карта проекта

> Читать первым, до кода. Здесь только оглавление: куда идти по задаче и что где лежит.
> Подробности — в `docs/architecture/<область>.md`, по разделу на модуль. Карта врёт или
> молчит — исправь строку в том же PR и запиши промах в [docs/agent/NAV_LOG.md](agent/NAV_LOG.md).
> Полноту карты держит гейт `check-agent-docs.mjs`: новый каталог модуля или гейт без строки
> здесь (или в `docs/architecture/`) краснит CI.

| Файл | Что внутри |
|---|---|
| [architecture/backend-core.md](architecture/backend-core.md) | Бутстрап (`src/main.ts`, `src/app.module.ts`), хосты, бот и доменный слой, уведомления, канал, аналитика, статьи, тесты-квизы, деньги (донаты, подписки), логгер |
| [architecture/backend-platform.md](architecture/backend-platform.md) | Вход и сессии, HTTP-API и гарды, безопасность, кабинет терапевта, запись и оплата, инфраструктура (кроны, env, самопроверка), Prisma, утилиты, тест-хелперы |
| [architecture/frontends.md](architecture/frontends.md) | webapp (роутинг, кабинет, токены), мини-апп (навигация без роутера, «Назад», сборка), shared (все подкаталоги), игра, подводные камни |
| [architecture/data-deploy-ci.md](architecture/data-deploy-ci.md) | Модели БД по доменам, миграции, Dockerfile и супервизор, джобы CI, nightly, смок прода, раскладка тестов |
| [architecture/gates.md](architecture/gates.md) | Таблица всех гейтов CI (что ловит, бейслайн, `--update`, джоба) и команды для локальной проверки |
| [architecture/glossary.md](architecture/glossary.md) | Словарь: как говорит владелец («Мой путь», «ЗВ», «визитка») → где это в коде |

## Куда идти по задаче

| Задача | Начни с | Правило темы |
|---|---|---|
| Новый раздел кабинета сайта | `webapp/src/App.tsx` (`appRoutes`, роут с `element: null`) + `webapp/src/components/appShell/navigation.ts` + `webapp/src/sections/` | frontend, frontend-visual, texts |
| Код или контент для обоих фронтендов | `shared/src/<область>/`; фронты импортируют относительным путём | frontend |
| Метод API для обоих фронтендов | `shared/src/api/sharedApi.ts` (`buildSharedApi`) | frontend |
| Картинка или «бумажный» блок на экране сайта (герой между линиями, квадраты цветной бумаги, пустое состояние с картинкой) | примитивы `pp-*` в `webapp/src/styles/paper.css`, мотивы `webapp/src/components/art/PaperArt*.tsx`, правила, язык знаков и сцены — [design/PAPER_2026-11.md](design/PAPER_2026-11.md), таблица «Мотив → смысл» — [design/PAPER_MOTIFS_2026-11.md](design/PAPER_MOTIFS_2026-11.md); эталон — `webapp/src/sections/today/HomeTiles.tsx` | frontend-visual |
| Перевести экран приложения на «живую бумагу» (лист-герой, разворот, «лист готово», сбой строкой, пусто со сценой) | вид сущности — `shared/src/theme/entityLook.ts`, знак по ключу — `webapp/src/components/art/SignArt.tsx`, заготовки — `webapp/src/components/paper/`, стили — `webapp/src/styles/paper-app.css`; принципы, ENTITY_LOOK словами и решения — [design/APP_2026-11.md](design/APP_2026-11.md), сданные партии b01–b35 — [archive/APP_2026-11.md](archive/APP_2026-11.md) | frontend-visual |
| Концептуализация клиента: вкладки в облике справочника, запись — листом, лист «Схема» поверх (одни данные `ClientConceptualization`, правка через `clientConceptLinks`; «Графические карты» — другая таблица `ModeMap`) | `webapp/src/components/therapist/ClientConceptTab.tsx`, `concept/ConceptRecordSheet.tsx`, `ConceptSchemaSheet.tsx`, `useClientConceptGraph.ts`, `shared/src/therapy/conceptGraph/` | frontend |
| Полноэкранный лист сайта | `webapp/src/hooks/useHistorySheet.ts` | frontend |
| Вид экрана сайта «в одном стиле» (шапка листа и «Назад», кнопки, карточки с ярлыком, строки-переходы, раскрывашки, пустые состояния) | примитивы `ds-*` в `webapp/src/styles/cabinet.css` (тест-сверка `webapp/src/styles/dsPrimitives.test.ts`), раскрывашка — компонент `shared/src/components/Disclosure.tsx` (вид сайта — `DS_FOLD`), токены и кегли — `docs/design/REDESIGN_2026-10.md`, принципы тишины — issue #906; цвета сущностей — `shared/src/theme/entityHue.ts` (`DOMAIN_HUE`, `MODE_GROUP_HUE`, `NEED_HUE`, `toneHex`; на сайте реэкспорт `webapp/src/lib/tone.ts`); вид общих компонентов концептуализации на сайте — классы — контекст `shared/src/therapy/conceptGraph/conceptSkin.ts` + `webapp/src/components/therapist/concept/conceptSiteSkin.ts`, детали бумаги (знаки, чипы, листы) — контекст `shared/src/therapy/conceptGraph/conceptPaper.tsx` + `webapp/src/components/therapist/concept/ConceptPaperProvider.tsx` | frontend-visual |
| Новый эндпоинт | контроллер в `src/api/api.module.ts`, гард `src/api/telegram-auth.guard.ts`, `uid(req)` из `src/api/request-utils.ts`, DTO; e2e-смок ownership в `test/` | backend-api, tests |
| Публичная ручка без входа | `src/security/controller-classification.ts` (`PUBLIC_BY_DESIGN`) | backend-api, security |
| Вход, сессии, привязка, слияние | `src/auth/auth-flow.service.ts`, `src/auth/providers/registry.ts`, `src/auth/merge.service.ts`; записи за один день при слиянии объединяются — `src/auth/merge-combine.ts` (правила — `merge-combine-rules.ts`, число для экрана — `countCombinable`), а что удалится без объединения — `src/auth/merge-lost.ts` (`countLost`, на экране — `webapp/src/pages/merge/LostOnMergeNote.tsx`) | security |
| Запись дневника или упражнения по id, страницы дневника («Мой путь», «Показать ещё» в «Записях») | `src/bot/diary-page.ts`, GET `…/:id` в `src/api/diary.controller.ts` и соседях, клиент — `shared/src/api/entryApi.ts`, открытие из ленты — `shared/src/journey/journeyContent.ts` (`BY_ID`) | data |
| Оценка трекера без сети, откат несохранённой | очередь — `shared/src/utils/ratingOutbox.ts`, отправка — `shared/src/api/ratingApi.ts`, «оценено ли» — `shared/src/needs/ratingRecord.ts` (`isRated`, `withRating`); заметка дня — `webapp/src/hooks/useDayNote.ts` | frontend |
| Действие, которое у пользователя с 2FA просит код (привязка и отвязка входа, link-token, approve) | сервер — `src/auth/step-up.ts` (`StepUpGuard`, 403 `totp_required`), лимит неверных кодов — `src/auth/totp-attempts.ts`; сайт — `webapp/src/components/stepUp/` (`StepUpProvider`, `useStepUpFetch`), разбор ответа — `shared/src/auth/stepUp.ts` | security |
| Данные пользователя (доменная логика) | `src/bot/` — это НЕ Telegram-бот, а доменный слой: `src/bot/bot.service.ts`, `src/bot/bot.module.ts` | data |
| Новая таблица с `userId` | `prisma/schema.prisma`, `src/bot/user-data-tables.ts`, `src/auth/user-owned-tables.ts`, `src/utils/encryption-policy.ts` | data, security |
| Миграция | `prisma/migrations/<ГГГГММДДччммсс>_<имя>/migration.sql` | data |
| Запрос упирается в таймаут БД, долгая операция | `src/prisma/statement-timeout.ts` (`withStatementTimeout`, `DB_STATEMENT_TIMEOUT_MS`) | data |
| Команда или кнопка бота | `src/telegram/telegram.service.ts` и соседние `src/telegram/telegram.*.service.ts` (хендлеры регистрируются в `onModuleInit`) | telegram, texts |
| Текст уведомления | `src/notification/notification.templates.ts`, форма ты/вы — `src/notification/address-form.ts` | texts |
| Письмо: привязка адреса, владельцу, резервный алерт; почтовая площадка | `src/auth/email.service.ts` (текст — `src/auth/email-link.letter.ts`), `src/utils/admin-alert.ts`; транспорт Yandex Cloud Postbox — `src/infra/postbox-mail.ts`; что делать при отказе — [RUNBOOKS.md](RUNBOOKS.md), «Yandex Cloud Postbox — почта» | ops, texts |
| Сообщение владельцу в Telegram (карточка брони, заявки, доната, подписки, событие безопасности) | без данных человека — они в письме: общее `src/utils/owner-card.ts` (`OwnerNotice`, ссылка на `/admin`), форматтеры `src/**/*-owner-card.ts` и `src/therapy/therapist-request.card.ts`, `src/auth/security-log-alert.ts`; тест — маркеры `src/test-support/pii-markers.ts` | texts, security |
| Куда уходит уведомление (в приложение, Telegram, MAX) | `src/bot/notify-channel.ts` (выбор канала, одна функция на очередь и `GET /api/settings`), очередь — `src/telegram/telegram.schedule-queue.ts`, пуш — `src/push/push.service.ts`; нет ни пуша, ни Telegram — MAX (`telegram.schedule-queue.max.ts`, `MAX_TYPES`; отправка — `src/notification/max-direct.ts`); только в приложение, без Telegram — `PUSH_ONLY_TYPES` (`src/notification/notification.types.ts`) | backend-api, security |
| Уведомления в приложение на сайте: тумблер «На этом устройстве», service worker | `webapp/src/push/` (`pushState.ts` — состояния, `pushSubscription.ts` — включение и отписка при выходе, `usePushDevice.ts`), строка — `webapp/src/components/settingsSheet/PushDeviceRow.tsx`, воркер — `webapp/public/sw.js` (без обработчика `fetch`: кэша нет; подписку, сменённую браузером, отдаёт анонимной `POST /api/push/rotate`), канал и тексты — `shared/src/settings/notifyReach.ts` | frontend, texts, ops |
| Обращение ты/вы во фронте | `shared/src/utils/addressForm.ts` (`useTr`) | texts |
| Новый крон | `src/infra/cron-leader.service.ts` (`claimRun`), `scripts/cron-leader-baseline.json`, `src/infra/self-check/cron-lease-registry.ts`; обход, который доделывается после рестарта, — `finishRun` (`src/infra/cron-run-done.ts`) и `COMPLETING_LEASES` (`src/infra/self-check/cron-lease-done.ts`), образец — `src/telegram/telegram.midnight-planner.ts` | ops |
| Событие аналитики и блок `/stats` | `src/analytics/analytics.constants.ts`, `src/api/analytics-meta.sanitize.ts`, `src/bot/stats-report.service.ts`, `src/bot/stats-report.blocks.ts`, `src/bot/stats-sections.ts`, «заход» (`AppActivity`) — `src/bot/app-activity.ts`, `src/telegram/bot-activity.middleware.ts`, `shared/src/share/analytics.ts` (события шеринга), `shared/src/analytics/homeTile.ts` (плитки главной, «что дальше»); события плана и пути клиента — `src/analytics/{plan,path}-events.constants.ts`, `shared/src/share/{plan,path}Analytics.ts`, `src/bot/{plan,path}-metrics.*` | analytics |
| Запись на консультацию, оплата | `src/booking/booking.service.ts`, `src/booking/slot.service.ts`, `src/booking/payment.controller.ts` | backend-api, data |
| Цена консультации в админке, где она продублирована вручную | `webapp/src/pages/admin/PricesManager.tsx`, `webapp/src/pages/admin/externalPricePlatforms.ts` (список площадок), `src/booking/pricing.service.ts` | frontend, backend-api |
| Кабинет терапевта | `src/therapy/therapy-relations.service.ts` (`assertHasClient`), `shared/src/therapy/` | security |
| Подсказки терапевту по режимам и схемам («Обычно в методе» в редакторе режима и схемы, листы режима, схемы и техники) | `shared/src/schemaTherapy/guide/` (тексты: `modes/*`, `schemas/*`, `techniques/*`; полка книг-источников — `sources.ts`, наполнение из книги — навык `.claude/skills/book-to-guide/`; сторож базы знаний — `kb/`: реестр таблиц по id, связи и обратные функции, дыры `gaps.ts`, правило `.claude/rules/knowledge-base.md`), `shared/src/therapy/conceptGraph/conceptGuide.ts` + `ConceptGuideHint.tsx` (плашка, одна на режим и схему), история «давали …» / «делали …» — `guideHistory.ts`, `techniqueMarks.ts` (отметки «Делали сегодня» в `done` связей), `webapp/src/components/therapist/guide/` (листы, «Дать заданием», `guideJournal.ts`) | frontend, texts |
| Отметки «Про клиента» (раздел справочника → карточка клиента, блок «Из справочника» под схемой случая) | `webapp/src/components/therapist/guide/marks/` (кнопка у раздела, лист, блок; выделенный текст — `GuideSelectionBar.tsx` + `guideSelection.ts`), API — `shared/src/therapy/guideMarks/guideMarksApi.ts`, бэкенд `src/therapy/guide-marks.*` | frontend, texts |
| Порядок и названия секций листа справочника (один шаблон на все семь видов записей), суть в шапке | `shared/src/schemaTherapy/guide/address/addressSlots.ts` (смыслы по порядку, поле → смысл), `webapp/src/components/therapist/guide/guideLede.ts`, сверка — `guideSectionOrder.test.tsx`; вкладки — `guideTabsModel.ts` | frontend, texts |
| «Справочник» терапевта (`/cabinet/guide`: режимы, схемы, потребности, техники, запросы и расстройства, путь терапии, «Для терапевта» без клиента) | `webapp/src/sections/TherapistGuideSection.tsx` + `webapp/src/sections/guide/` (`guideReferenceModel.ts` — реестр вкладок `REFERENCE_TABS` и списки, группы техник и «Для терапевта» — `shared/src/schemaTherapy/guide/guideGroups.ts`, `guideReferenceConcerns.ts` — вкладка «Запросы» (статьи — `shared/src/schemaTherapy/guide/concerns/`; какие запросы должны быть и их статус — каталог `shared/src/schemaTherapy/kb/catalogConcerns.ts` (темы без книги — `catalogConcernsNeedSource.ts`), какие книги и главы кормят запрос — `docs/guide-sources/README.md`, новый запрос заводится пачкой «запрос: <id>» по чек-листу `.claude/rules/knowledge-base.md`, разделы 5 и 7, лист `ConcernGuideSheet.tsx`, листы потребности и запроса — `useListSheets.tsx`), `guideReferencePhases.ts` — вкладка «Путь терапии» (id `path`, вид `phase`: фазы нумерованной лентой, тексты — `shared/src/schemaTherapy/guide/phases/`, лист `PhaseGuideSheet.tsx` с переходами на режим, технику и заметку, открытие — `usePhaseSheet.tsx`), `guideReferenceTechniques.ts` — две группы техник: схема-терапия и «Из других подходов», всего 41, `guideReferenceSearch.ts` + `guideReferenceBody.ts` — поиск по названиям и текстам листов, `guideReferenceAnswer.ts` + `GuideAnswerCard.tsx` — карточка-ответ над выдачей, события `cabinet_guide_answer_*`, строка /stats — `src/bot/guide-answer-metrics.ts`); листы — те же `webapp/src/components/therapist/guide/` (`useConceptGuide` с `track`); вкладки листа — `GuideTabs.tsx`, раскладка «поле статьи → вкладка» — `guideTabsModel.ts`, связи строками — `GuideLinkRows.tsx`, карточки каналов и заданий — `GuideCard.tsx`; пункт меню — `webapp/src/components/appShell/MobileNav.tsx` и `Sidebar.tsx`, экран по адресу — `AppSections.tsx`; /stats — `src/bot/guide-reference-metrics.*`; шаблоны пути клиента (#1522) — `shared/src/therapy/path/templates/` (файл на шаблон, реестр `index.ts`), свои шаблоны терапевта — таблица `TherapistPathTemplate`, `src/therapy/path-templates.*`, `therapy-path.from-own.ts`, `shared/src/therapy/path/ownTemplate*.ts`, кнопка `PathSaveTemplate.tsx`, листы «Шаблоны пути» вкладки из них собирает `shared/src/schemaTherapy/guide/phases/templateSheets.ts`, сквозные темы вкладки — `phases/topics*.ts` | frontend, texts, analytics |
| Текст листа справочника: свёртка длинного пункта «ещё», блок «Источники» (книга названием и главами, без «бокс/табл.»), «В план клиента» на листе техники | `webapp/src/components/therapist/guide/guideTextModel.ts` (`foldFirstSentence`), `shared/src/schemaTherapy/guide/sourceRows.ts` → `GuideSources.tsx`, `guidePlan.ts` (`techniqueDraft`) → `PlanAddSheet` (фаза пути по умолчанию — `plan/path/pathView.ts` `suggestPhaseId`, веса этапов по связям записи — `shared/src/therapy/path/phaseLinks.ts`), реестр кнопок `shared/src/therapy/plan/planRegistry.ts`, подбор рубрики `planRubricGuess.ts`, кнопки в листах `guide/guidePlanAction.tsx`, блок «Справочник советует» `plan/PlanAdviceBlock.tsx` (счёт — `planAdviceCount.ts`); сверка текстов записей — `shared/src/schemaTherapy/guide/guideDataClean.test.ts` |
| Адрес раздела «Справочника» (`schema:<id>/coping.surrender`): перечисление, текст по адресу, реестр переименований, куда ложится отметка «Про клиента» | `shared/src/schemaTherapy/guide/address/` (`listAddresses`, `resolveAddress`, `addressRenames.ts`, `addressTargets.ts`; сторож — `address.test.ts` + `scripts/guide-addresses-baseline.json`) | theory |
| Общий поиск (палитра ⌘K, кнопка поиска в шапке): что ищется, вес и группы строк, переход к листу справочника, вкладке клиента, «Дать задание» | `webapp/src/components/CommandPalette.tsx` + `commandPalette/paletteRows.ts` (сборка строк), в кабинете — `clientTabRows.ts` (вкладки карточки клиента; «Иван путь» — `clientPathRow.ts` → план в раскладке «По фазам», адрес `?layout=phases` разбирает `therapist/plan/planLayoutParam.ts`), `caseworkRows.ts` (пункты плана, выданные задания, карты по заголовку из ответа concept-index — `src/therapy/casework-titles.ts`), `taskRows.ts` (задания из справочника), `cabinetActionRows.ts` (дать задание, добавить клиента, показ экрана), в режиме клиента — `clientModeRows.ts` (сборка), `patternRows.ts` (схемы, режимы, упражнения), `ownRows.ts` (свои задания и планы), у обеих ролей — `commonRows.ts` (сборка), `settingsRows.ts` (разделы листа «Настройки» из `settingsSheet/settingsNav.ts`, аккаунт, выход), `articleRows.ts` (статьи), открыть лист на разделе — `settingsSheet/settingsLaunch.ts`, данные — `usePaletteClientData.ts`, приём перехода — `sections/schemas/patternRoute.ts` и `sections/practice/practiceRoute.ts`, кнопка-лупа на телефоне — `components/FindButton.tsx`; `usePaletteActions.ts` (действия строк и второй шаг «Кому дать задание?»), `runPaletteRow.ts` (запуск строки), найденное на открытом листе или статье (подсветка, прокрутка, полоса «2 из 5») — `components/findInPage/` (`requestFind` ставят палитра и список «Справочника»), `paletteTexts.ts`; состояние маршрута → действие один раз — `webapp/src/hooks/useRouteStateOnce.ts`, приём в карточке — `therapist/cabinetRouteActions.ts`; `shared/src/search/` (`searchQuery.ts` — разбор запроса и стем, `rankRows.ts` — вес строки, `keyboardLayout.ts` — чужая раскладка, `typo.ts` — одна опечатка, `highlight.ts` + `wordRanges.ts` — подсветка совпадения), «Недавнее» — `commandPalette/paletteRecent.ts` (ключ `search_recent`: виды и id строк, без текста запроса) и `recentRows.ts`, высота над экранной клавиатурой — `webapp/src/hooks/useVisualViewportHeight.ts`, листы — `webapp/src/sections/guide/guideReferenceSearch.ts` (`rankReference`) и `guideSheetRoute.ts` (состояние маршрута → лист); событие `search_result_open` — `src/bot/search-metrics.*` | frontend, texts, analytics |
| Env-переменная | `src/infra/env-registry.ts` + `docs/ENV.md` | ops |
| Внешняя интеграция | проба в `src/infra/self-check/registry.ts` | ops |
| Хост, редирект, визитка; что визитка показывает поисковикам | `src/practice-domain.middleware.ts`, `src/practice-domain.surface.ts`, `src/practice-domain.seo.ts` (robots, sitemap, `PRACTICE_INDEXED_PAGES`), `src/practice-jsonld.ts` (граф визитки; профили на площадках для `sameAs` — `src/practice-profiles.ts`), `src/practice-index-html.ts` (canonical и карточка ссылки на страницах визитки; на `/` — текст в `#root`), `src/practice-landing.content.ts` (текст визитки, общий с фронтом), `src/practice-landing.render.ts` (HTML для робота без JS), `src/practice-preview.ts` (карточка ссылки визитки: `og:*`/`twitter:*`), `src/infra/canonical-host.ts` | backend-api |
| Что schemehappens.ru показывает поисковикам: 404 на чужой путь, свои meta и canonical страницы | `src/infra/spa-not-found.ts` (маршруты сайта — зеркало `appRoutes`), `src/infra/seo-page.middleware.ts` (`/tests` — `src/quiz/quiz-seo.render.ts`, `/install` — `src/infra/install-seo.ts`), `src/site-pages.routes.ts` (порядок до ServeStatic) | backend-api |
| Статья сайта | `src/articles/articles.seed.ts` (+ поднять `SEED_VERSION` в `src/articles/articles.service.ts` и записать пару в `src/articles/articles.seed.lock.json`), [docs/ARTICLES.md](ARTICLES.md); обложка — бумага по slug в `webapp/src/components/art/articleCoverModel.ts` и сцена в `articleCoverScenes.ts` (рисунки `ArticleScenes*.tsx`, таблица «Обложки статей» в [design/PAPER_MOTIFS_2026-11.md](design/PAPER_MOTIFS_2026-11.md)) | texts, telegram, frontend-visual |
| Фраза канала «Здоровый Взрослый» | `src/bot/healthy-adult.data.ts` + миграция; площадки — `src/channel/channel.providers.ts` | telegram, texts |
| Красный CI | [architecture/gates.md](architecture/gates.md) → строка гейта → его шапка | gates |
| PR с auto-merge висит в BEHIND или в конфликте, очередь мержа | `.github/workflows/merge-queue.yml` → `scripts/merge-queue.mjs` (правила — `merge-queue-plan.mjs`, сведение конфликта — `merge-queue-conflict.mjs`; поезд из ≥2 зелёных — `merge-train.mjs`, посадка PR «в полёте» и прибытие — `merge-train-stops.mjs`, «тот же груз» пассажира после вливания `main` — `merge-train-cargo.mjs`, выключатель — переменная репозитория `MERGE_TRAIN`); dry-run — dispatch с `dry_run` | gates |
| Конфликт слияния | `git fetch origin main && git merge origin/main` локально | gates (№13) |
| Прод лёг, деплой не доехал | `deploy/entrypoint.mjs`, [docs/RUNBOOKS.md](RUNBOOKS.md) (grep по сервису) | ops |
| Задача размыта | `/grill-me` | — |
| Где живёт X (шире одного grep) | субагент `scout` | — |
| Перед PR | субагент `rules-reviewer` по диффу | все темы диффа |
| Контекст на исходе, задача переезжает | `/handoff` | — |
| Задача закончена, поиск шёл долго | `/retro` + `node scripts/agent/session-report.mjs` | docs |

«Правило темы» — файл `.claude/rules/<тема>.md`; подгружается сам, когда открываешь файлы области.

## Как устроено целиком

- **Один бэкенд, один фронтенд.** NestJS в `src/` отдаёт `/api/*` и статику: сайт (сборка webapp) на `/` — в Telegram и MAX кнопки бота открывают его же, старый адрес мини-аппа `/app/*` отвечает 302 в `/today` (`src/unified-frontend.middleware.ts`); игру на `/game/`. Telegram-бот (Telegraf, long polling) живёт в том же процессе.
- **Путь запроса:** компонент → `api.метод()` (`webapp/src/api.ts`, общая часть — `shared/src/api/sharedApi.ts`) → `authedFetch` → `/api/...` → гард `src/api/telegram-auth.guard.ts` (Bearer JWT или initData Telegram/MAX) → контроллер → сервис → Prisma.
- **Данные общие, если совпадает `userId`.** Приложение внутри Telegram входит по подписи initData: `userId = telegramId`. На сайте входят через VK ID и Яндекс ID (внутри MAX — по его подписи) — отдельный веб-`userId`; аккаунт ищется только по паре «способ входа + id у площадки», совпавшая почта аккаунты не склеивает. Входа на сайт через Telegram и Google нет с 2026-11 (запрос РКН; правила — `src/auth/login-ticket/site-login.ts`), по ссылке на почту — тоже (решение владельца, ч. 10 ст. 8 149-ФЗ): почта только привязывается к аккаунту. Кто открывал приложение только в Telegram, добавляет там в «Аккаунте» VK ID или Яндекс ID — способ входа ложится на тот же `userId`; почту — кодом из письма (`src/auth/email-link-code.ts`), для писем, а не для входа. Данные мини-аппа к веб-аккаунту подтягиваются карточкой «Подключить Telegram» в `/account` (подтверждение в боте) и подтверждённого слияния (`src/auth/merge.service.ts` переносит строки по всем `USER_OWNED_TABLES` в транзакции).
- **Слои:** логика — в `src/bot/` (доменный слой), Telegram-UI — в `src/telegram/`. Не смешивай: новая функциональность — сначала логика в `src/bot/bot.service.ts` (или соседнем сервисе), потом UI в `src/telegram/telegram.service.ts`.
- **Хосты:** приложение — только `schemehappens.ru`; `kotlarewski.gr` — визитка практики (allow-list в `src/practice-domain.surface.ts`), всё остальное с неё 301 на канонический хост.
- **Деплой:** мерж в `main` — предпрод; раз в сутки в 20:00 UTC `release.yml` доводит ветку `production` до зелёного `main` (выбор — `scripts/release-pick.mjs`), её и собирает Amvera: `Dockerfile` (webapp и игра собираются в образе); контейнер стартует `deploy/entrypoint.mjs`: ждёт БД → `prisma/recover-p3009.sql` → `prisma migrate deploy` → приложение.

## Харнесс агентов

| Что | Где | Когда работает |
|---|---|---|
| Карта правил | `CLAUDE.md` | всегда в контексте (бюджет — `check-agent-docs.mjs`) |
| Полные тексты правил | `.claude/rules/<тема>.md` | сами, по маске `paths:` при чтении файла области |
| Навыки | `.claude/skills/` — `/grill-me`, `/retro`, `/handoff` | по вызову; в контексте только описание |
| Субагенты | `.claude/agents/` — `scout` (haiku, поиск по карте), `ci-doctor` (разбор красного CI), `rules-reviewer` (ревью диффа по правилам) | по делегированию; `scout` и `ci-doctor` без `CLAUDE.md` |
| Настройки | `.claude/settings.json` — модель субагентов `sonnet`, потолки вывода Bash/Read/MCP, запрет чтения dist и lock-файлов, хуки | всегда |
| Замер контекста | хук `.claude/hooks/log-tool-use.mjs` → журнал .claude/state/tool-log.jsonl (локальный, не в git) → `scripts/agent/session-report.mjs` | каждый вызов инструмента и загрузка правила |
| Проверка перед пушем | `scripts/agent/precheck.mjs` (список гейтов — из `ci.yml`, логика — `precheck-lib.mjs`, `precheck-tree.mjs`) | перед `git push` и в `rules-reviewer`: быстрые гейты CI в чистом worktree, вывод — только красное |
| Сторож длинной сессии | хук `.claude/hooks/context-guard.mjs` — новую задачу не начинать, начатую передать новой сессии с запиской или довести здесь, когда контекст больше 120 тыс. токенов или уже сжимался (порог — `CLAUDE_CONTEXT_GUARD_TOKENS`) | каждое сообщение владельца, старт после сжатия, мерж PR |
| Подсказка на старте | хук `.claude/hooks/session-start.mjs` — одна строка, только если чего-то не хватает (нет `node_modules`) | начало сессии |
| Журнал промахов карты | [docs/agent/NAV_LOG.md](agent/NAV_LOG.md) | дописывает агент, разбирает `/retro журнал` |

## Каталоги репозитория

| Каталог | Что |
|---|---|
| `src/` | NestJS-бэкенд и бот; модули — таблица ниже |
| `webapp/` | Сайт schemehappens.ru и визитка (React + Vite, react-router); сборка webapp живёт только в Docker-образе |
| `shared/` | Общий код обоих фронтендов: типы, логика, хуки, контент, компоненты, CSS-токены (не npm-пакет) |
| `prisma/` | `prisma/schema.prisma`, миграции, `prisma/recover-p3009.sql` |
| `test/` | e2e бэкенда (`test/*.e2e-spec.ts`), `test/e2e-support/`, записанные ответы площадок `test/fixtures/recorded/`, замер планов `test/perf/` |
| `e2e-browser/` | Playwright-смоки (nightly); `e2e-browser/live/` — живой стенд связи клиент↔терапевт (джоба `browser-live`: Postgres + `test/e2e-support/live-stand.ts` + прод-сборка сайта, пользователи и вход — `live/helpers.ts`; как поднять — [data-deploy-ci.md](architecture/data-deploy-ci.md)) |
| `scripts/` | Гейты CI `scripts/check-*.mjs`, их бейслайны, merge-драйверы, хуки git (`scripts/git-hooks/`, ставит `scripts/setup-git-hooks.mjs`), бэкапы |
| `deploy/` | Супервизор контейнера, бэкапы (`backup-scheduler.cjs`), Cloudflare Worker (`deploy/threads-relay/`) |
| `docs/` | Документация: индекс — [docs/README.md](README.md), открытое — `docs/open/`, архив — `docs/archive/` |
| `game/` | Игра «Неделя» (Phaser): под eslint- и file-size-храповиками; юнит-тесты — `npm test --prefix game` (vitest под node, модули без Phaser и DOM); смок — `e2e-browser/game-smoke.spec.ts`; сцена `scenes/WeekScene.ts`, главы данными — `game/src/week/monday.ts`, `wednesday.ts`, `friday.ts`, `sunday.ts`, эпилог `first.ts` (тип и общие правила — `chapter.ts`, порядок и хеши `#wed`, `#fri`, `#sun`, `#first` — `chapters.ts`), чем кончается глава — `week/ending.ts`: карточка хука `card.ts`, без зова — `endCard.ts`, финальная с режимами — `finalCard.ts`; тексты — `game/src/i18n/week.ts`, эпилога и финала — `i18n/first.ts`; ссылка в приложение в меню — `game/src/menu.ts`, кризисная строка (карточка хука, вся глава «Воскресенье») — `week/crisis.ts`, автобег (скорость, темп отрезков) — `week/run.ts`, цена привычек и ПАУЗА — `week/habits.ts`, `week/pause.ts` (срыв ПАУЗЫ «Пятницы» показывает `week/slip.ts`), тач-раскладка — `week/touch.ts`, арт: загрузка листов и анимации — `week/art.ts`, какой кадр показать (поза Саши, стопка, кусок фона в кадре; тест) — `week/look.ts`, слои фона и проявление сбоя — `week/backdrop.ts` (офис), `week/flatBackdrop.ts` (квартиры «Среды», «Пятницы», «Воскресенья», кабинет эпилога), выбор — `week/scenery.ts`, преграды и люди — `week/world.ts`; концепт — `game/GAME_CONCEPT.md` |
| `game/art/` | Генератор пиксель-арта игры (Python + Pillow): `cd game/art && python3 build.py [--install]` → превью в `out/`, ассеты в `game/src/assets/`; арт «Недели» — `week.py` собирает ассеты `*wk_*` и превью `out/week_*.png`: свет и палитра фонов — `week_tone.py`, риг и состав людей — `week_rig.py`, `week_cast.py`, офис и сбой — `week_office.py`, город — `week_city.py`, квартира и улица — `week_street.py`, вещи — `week_props.py`; «Среда» — `week_wed.py` (вечерняя квартира `week_flat.py`, мама и стена звонка `week_mom.py`); «Пятница» — `week_fri.py` (квартира друзей `week_party.py`, гости, Женя с тортом, посуда и стена масок `week_guests.py`); «Воскресенье» — `week_sun.py` (своя квартира днём и её пустота `week_quiet.py`, маленький Саша `week_little.py`) |
| `assets/` | Шрифты для карточек шаринга и корневой сертификат для MAX (`assets/ca/russian-trusted-root.pem`) |

## Модули бэкенда (`src/`)

| Модуль | Отвечает за | Подробно |
|---|---|---|
| `src/bot/` | Доменный слой: потребности, оценки, дневники, YSQ, упражнения, практики, пары, «Мой путь», пул фраз канала, метрики `/stats` | backend-core |
| `src/telegram/` | Telegraf: `/start`, онбординг, тесты, настройки, админ-команды, отправка очереди уведомлений | backend-core |
| `src/channel/` | Посты канала «Здоровый Взрослый» в Telegram, VK, MAX, Threads, Pinterest | backend-core |
| `src/notification/` | Очередь и планировщик напоминаний, адаптивная частота, шаблоны, ты/вы бэкенда | backend-core |
| `src/push/` | Уведомления в приложении (веб-пуши): подписки браузеров, отправка, список push-сервисов; канал выбирает `src/bot/notify-channel.ts` | backend-core |
| `src/analytics/` | Allow-list событий и запись `AnalyticsEvent`; счётчик заходов роботов нейросетей (`crawler-hits.ts`) | backend-core |
| `src/articles/` | Статьи сайта, SEO для краулеров (статьи и главная: текст в `#root`), `sitemap.xml`; анонс новой статьи на стену VK-сообщества практики — `practice-vk-announce.ts` (проба `practiceVk`); текст продуктового лендинга — `home-landing.content.ts` (читают сайт и сервер) | backend-core |
| `src/indexnow/` | IndexNow: файл ключа `/<ключ>.txt` на обоих хостах, пинг Яндекса и Bing о правке статьи (`ArticlesService`) и о главных после деплоя; проба `indexNow` | ops |
| `src/search-console/` | Ночной снимок Яндекс.Вебмастера, Google Search Console и Bing Webmaster по двум сайтам (индекс, показы, клики, запросы) в `bookingSetting`; блок «Поисковики» в `/stats` и в админке сайта (`src/bot/search-engines-metrics.*`, `webapp/src/pages/admin/analytics/SearchEnginesTab.tsx`); три пробы самопроверки | ops |
| `src/quiz/` | Публичные мини-тесты (бот и сайт) | backend-core |
| `src/site-content/` | Редактируемые блоки лендинга | backend-core |
| `src/account/` | Выгрузка всех данных пользователя | backend-core |
| `src/donation/` | Донаты через Robokassa | backend-core |
| `src/subscription/` | Подписки с рекуррентными списаниями; «моя подписка» и отмена без токена — `subscription-mine*.ts`, строка настроек — `webapp/src/components/settingsSheet/MySubscriptionRow.tsx` | backend-core |
| `src/logger/` | `AlertLogger`: `logger.error` → DM админу с троттлингом | backend-core |
| `src/types/` | Расширение `express.Request` полями гардов | backend-core |
| `src/auth/` | Вход (на сайте — VK ID и Яндекс ID; внутри Telegram и MAX — по подписи мессенджера), привязка почты, JWT + refresh, 2FA, билеты входа, слияние | backend-platform |
| `src/api/` | Пользовательский `/api/*`: контроллеры, единый гард, троттлинг | backend-platform |
| `src/security/` | Классификация маршрутов, CSP, спеки-трипваеры безопасности | backend-platform |
| `src/therapy/` | Кабинет терапевта: связи, заметки, концептуализация, задания, заявки | backend-platform |
| `src/booking/` | Запись, слоты, оплата, CalDAV, встречи, заявки с формы | backend-platform |
| `src/infra/` | Аренда кронов, env-реестр, самопроверка, HTTP-края, бэкапы | backend-platform |
| `src/prisma/` | `PrismaService` (глобальный), предел запроса `statement-timeout.ts`, «проверка + запись» в Serializable с ретраем `serializable-retry.ts`, фильтр ошибок Prisma, волны дошифровки | backend-platform |
| `src/utils/` | Шифрование и его реестр, админ-алерты, лимиты текста, таймзоны | backend-platform |
| `src/cli/` | Ротация `ENCRYPTION_KEY` | backend-platform |
| `src/test-support/` | Хелперы jest, фейки Prisma/S3/Telegram; `src/test-support/gates/` — тесты гейтов | backend-platform |

Корневые файлы `src/`: `src/main.ts` (бутстрап), `src/app.module.ts`, `src/practice-domain.middleware.ts` (визитка), `src/unified-frontend.middleware.ts` (увод `/app/*` в кабинет за флагом).

## Фронтенды — верхний уровень

Подробно, включая все подкаталоги `shared/src/*/`, — [architecture/frontends.md](architecture/frontends.md).

- **webapp:** `webapp/src/App.tsx` — все роуты (`personalRoutes` для визитки, `appRoutes` для продукта); `webapp/src/pages/` — страницы-роуты; `webapp/src/sections/` — разделы кабинета; `webapp/src/components/` — остальной UI; `webapp/src/hooks/`, `webapp/src/utils/`, `webapp/src/auth/`, `webapp/src/host/`, `webapp/src/styles/`; `webapp/src/push/` — веб-пуши на устройстве (состояние, подписка, отписка при выходе).
- **shared:** `shared/src/<область>/` — по каталогу на фичу (`shared/src/therapy/`, `shared/src/journey/`, `shared/src/practices/`…), `shared/src/theme/` — CSS-токены, `shared/src/api/` — общий API.

## Команды

```bash
npx tsc --noEmit -p tsconfig.build.json   # типы бэкенда (голый tsc из корня падает на e2e-browser/ — норма)
npx jest src/путь/x.spec.ts               # один спек; npx jest — все
npm test --prefix webapp                  # vitest; так же --prefix shared
node scripts/check-<имя>.mjs              # любой гейт; список — architecture/gates.md
npx prisma generate                       # после правки prisma/schema.prisma
```

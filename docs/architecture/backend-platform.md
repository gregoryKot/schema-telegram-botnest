# Карта: бэкенд — вход, API, безопасность, терапия, запись, инфраструктура

> Подробности к [docs/ARCHITECTURE.md](../ARCHITECTURE.md). Читай раздел нужного модуля
> (`grep -n '^### ' docs/architecture/backend-platform.md`), а не весь файл. Карта врёт или
> молчит — исправь строку в том же PR и запиши промах в [docs/agent/NAV_LOG.md](../agent/NAV_LOG.md).

### `src/auth/`
Идентификация и сессии: вход (на сайте — VK, Яндекс и e-mail; внутри Telegram и MAX — подпись мессенджера), JWT + refresh, 2FA (TOTP), билеты входа, привязка/слияние аккаунтов.
- Входы:
  - `src/auth/auth.service.ts` — токены, findOrCreateUserByProvider (refresh-логика вынесена в `refresh-*.ts`)
  - `src/auth/auth-flow.service.ts` — signInOrLinkOrMerge: единый исход любого входа
  - `src/auth/jwt.guard.ts` — JwtAuthGuard и OptionalJwtGuard
  - `src/auth/merge.service.ts` — слияние аккаунтов: перенос данных source→target
  - `src/auth/providers/registry.ts` — реестр провайдеров; новый способ входа — сюда
  - `src/auth/oauth-callback.service.ts` — общий хвост OAuth-колбэков (VK, Яндекс): сверка `state` с кукой → обмен кода → вход, привязка или объединение → событие `login_oauth` → экран по исходу; отказ — `/auth/error?reason=<id>_failed`
  - `src/auth/email.service.ts` — `EmailService`: письмо привязки адреса (текст — `email-link.letter.ts`), письма владельцу (`sendAdminNotification`); отправляет транспорт `src/infra/postbox-mail.ts`
- Связи: Prisma (User, AuthProvider, WebSession, EmailToken, LoginTicket), analytics, `src/utils/crypto.ts` (PII провайдеров), `src/infra/cron-leader.service.ts` (watchdog домена бота); экспорты AuthModule (AuthService, JwtAuthGuard, SecurityLogService, TotpService, MaxProvider, LoginTicketService, TicketLinkService) используют api/, booking/, therapy/, telegram/.
- Подводные камни:
  - userId Telegram-пользователя = telegramId; веб-аккаунты (VK/Яндекс/MAX/почта и прежние аккаунты Google) получают id из [1e15, 9e15) (`src/auth/user-id-range.ts`, `isWebUserId`) — писать в Telegram-чат по такому id нельзя.
  - Слияние переносит таблицы из `USER_OWNED_TABLES` (`src/auth/user-owned-tables.ts`, правится с каждой новой user-таблицей, сверяется спеком); WebSession/EmailToken/LoginTicket при слиянии удаляются, 2FA исходного аккаунта не переезжает.
  - Merge и привязка почты требуют доказательства личности через `CallerIdentityService` (`src/auth/caller-identity.ts`: Bearer-JWT ИЛИ живая refresh-кука); link-токен — только httpOnly-кука `link_token` (`?link_token=` убран). Refresh-кука: `path=/api/auth`, SameSite=strict, для iframe (MAX, Telegram Web) — None (`src/auth/auth-http.util.ts`).
- Потоки входа:
  - Mini-app Telegram: заголовок `x-telegram-init-data` → `TelegramAuthGuard` (`src/api/telegram-auth.guard.ts`, тело — `src/api/init-data-paths.ts`), подпись проверяет единый `src/auth/telegram-init-data.ts`; обмен на JWT-сессию — POST `/api/auth/telegram/webapp` (`src/auth/auth-account.controller.ts`). MAX mini-app: `x-max-init-data` (`src/auth/max-init-data.ts`, `src/auth/providers/max.provider.ts`, токен `MAX_BOT_TOKEN`), POST `/api/auth/max/webapp` (`src/auth/auth-max.controller.ts`).
  - Входа на сайт через Telegram нет с 2026-11 (запрос РКН, п. 4 ч. 10 ст. 8 149-ФЗ) — правила в одном месте, `src/auth/login-ticket/site-login.ts`: виджет и редирект на `oauth.telegram.org` удалены вместе с ручками; билет входа выписывается только под `vk`/`yandex`, бот его не видит и не подтверждает (на прежнюю ссылку `login_<КОД>` отвечает подсказкой — `src/telegram/login-payload.ts`); одобрить билет входа (`confirm-login`) может только аккаунт со входом VK ID, Яндекс ID или MAX; handoff — только из MAX и только аккаунту со входом из MAX. `TelegramProvider` в реестре — одно имя (нужен отвязке).
  - Второй фактор на билете: аккаунту с включённой 2FA опрос (`ticket/poll`, `login` и `handoff`) отдаёт `totp_required` с вызовом вместо сессии — `src/auth/login-ticket/ticket-session.ts`; сессию выдаёт `POST /api/auth/2fa/challenge`. Фронт разбирает ответ опроса в `shared/src/auth/ticketOutcome.ts` и уводит на экран `/auth/2fa`.
  - Вход в приложении через открытый кабинет: приложение выписывает билет `provider: 'cabinet'` и показывает код (`webapp/src/pages/login/CabinetLogin.tsx`), человек вводит его по короткому адресу `/code` или из «Аккаунта» → `/auth/confirm` без кода в адресе (`webapp/src/pages/service/CabinetCodeConfirm.tsx`): `login-preview` показывает устройство, `confirm-login` одобряет своей сессией, приложение забирает её опросом `ticket/poll`. Ручки общие с MAX, права — `assertSiteAccount`.
  - Привязка почты из приложения внутри Telegram/MAX: ссылка из письма открывается в другом браузере, где аккаунт не открыт, поэтому письмо несёт ещё и код — POST `/api/auth/email/link-code` (`src/auth/auth-email-code.controller.ts`, `src/auth/email-link-code.service.ts`, код считается из хеша токена — `src/auth/email-link-code.ts`); вводится на экране «Аккаунт» (`webapp/src/pages/account/EmailLinkCodeForm.tsx`).
  - Сайт, VK OAuth: `src/auth/auth-oauth.controller.ts` (GET `vk` + `/callback`) → `AuthFlowService.oauthRedirect`, возврат — `OAuthCallbackService.complete` (`src/auth/oauth-callback.service.ts`); `src/auth/providers/vk.provider.ts` (PKCE-верификатор в куке шага 1 — `src/auth/vk-pkce.ts`; `src/auth/providers/vk-state.ts`), разбор ответа с проверкой формы — `src/auth/providers/vk-response.ts`, `state` подписан (`src/auth/oauth-state.ts`).
  - Сайт, Яндекс ID (с 2026-11): тот же контроллер (GET `yandex` + `/callback`, параметры возврата — `src/auth/dto/oauth-callback.dto.ts`) и те же старт и хвост, что у VK; `src/auth/providers/yandex.provider.ts` — ссылка входа (`scope` — только `login:email login:info`; при привязке `force_confirm=yes`), обмен кода с `client_secret`, профиль с заголовком `Authorization: OAuth`. Из профиля берётся `id`, `default_email`, `first_name`; `client_id` ответа сверяется с нашим; токены Яндекса не хранятся. PKCE и аналога `vk-state.ts` нет: клиент конфиденциальный, `state` Яндекс возвращает как есть (запись — `test/fixtures/recorded/yandex-id-oauth.json`). Env — `YANDEX_CLIENT_ID`, `YANDEX_CLIENT_SECRET`, `YANDEX_REDIRECT_URI`; без них вход выключен (`src/auth/oauth-provider-switch.ts` → `yandex_disabled`). Склейки по почте нет ни у VK, ни у Яндекса: аккаунт ищется по паре (`provider`, `providerId`), прежний аккаунт добавляют привязкой из «Аккаунта» (`src/auth/oauth-callback.seam.spec.ts`).
  - Первый вход на сайт (незнакомая личность из VK, Яндекса или из MAX по ссылке `login_<код>`): аккаунт сразу не создаётся. `src/auth/first-login/first-login.service.ts` кладёт личность в подписанную httpOnly-куку `first_login`, номер — в `FirstLoginNonce`; фронт спрашивает «Первый раз здесь?» (`webapp/src/pages/firstLogin/`, `/auth/first`; в MAX — `max/webapp` отвечает 409 `first_login`, экран рисует `RequireAuth`), ответ — POST `/api/auth/first-login`. «Есть в Telegram» ведёт в бота: `/start signin` (`src/telegram/signin-payload.ts`) → `/install` внутри Telegram, шаг «добавь вход» (`webapp/src/pages/install/SiteLoginStep.tsx`). Счёт ответов — `src/stats/login-first-choice-metrics.ts`.
  - Новый OAuth-провайдер: файл в `src/auth/providers/` → `src/auth/providers/registry.ts` и `src/auth/auth.login-providers.ts` → маршруты `GET <id>` и `GET <id>/callback` в `auth-oauth.controller.ts` (записи в `src/security/optional-auth-routes.ts` и `src/security/anonymous-routes.ts`) → env в `src/auth/oauth-provider-switch.ts`, `src/auth/oauth-redirect-config.ts`, `src/infra/env-check.oauth.ts`, `src/infra/env-registry.entries.oauth.ts` и `docs/ENV.md` → проба в `src/infra/self-check/registry.oauth.ts` → `LOGIN_OAUTH_PROVIDERS` (`src/analytics/login-oauth.constants.ts`) и имя в блоке `/stats` (`src/stats/oauth-login-metrics.ts`) → имя в уведомлениях (`src/auth/security-notice.texts.ts`) и билет входа (`src/auth/login-ticket/site-login.ts`, `src/auth/dto/login-ticket.dto.ts`) → записанная фикстура ответов площадки (№23).
  - Входа через Google нет с 2026-11 (запрос РКН): строки `AuthProvider(provider='google')` остались, отвязка `google` — `src/auth/auth-link.controller.ts`. Входа по ссылке на почту тоже нет (решение владельца, ч. 10 ст. 8 149-ФЗ): ручки `email/link` нет, письмо — только привязка адреса к открытому аккаунту (`link_email_auth`: выдача — `src/auth/magic-link.ts`, погашение без сессии — `src/auth/email-token.service.ts`, старый токен входа — 401); билет входа (PWA ↔ браузер; бот подтверждает только привязку `link_<КОД>`) — `src/auth/login-ticket/`, `src/auth/auth-ticket.controller.ts`, `src/auth/auth-login-confirm.controller.ts`; передача сессии из сайта внутри MAX во внешний браузер (кнопка «Установить приложение» → `/install#h=<код>`; из Telegram сессия не передаётся) — тот же билет, сразу подтверждённый, `intent: 'handoff'`, POST `/api/auth/ticket/handoff` (120 с, одноразовый, забирается обычным `ticket/poll`).
  - Слияние: при конфликте providerId `signInOrLinkOrMerge` отдаёт подписанный mergeToken → POST `/api/auth/merge` (`src/auth/auth-account.controller.ts`; OptionalJwtGuard + CallerIdentityService + TOTP источника) → `src/auth/merge.service.ts`.
  - Личность запроса: `JwtAuthGuard` (Bearer access-JWT 15 мин, проверяет что User жив), `OptionalJwtGuard` (аноним или link-кука), `TelegramAuthGuard` в `src/api/` (Bearer ИЛИ initData Telegram/MAX, ставит `req.webUser`); refresh 30 дн — POST `/api/auth/refresh` с ротацией (`src/auth/refresh-rotation.ts`).
- Волна 6: код ошибки OAuth для DM — `oauth-error-code.ts`; отвязка почты — ветка `email` в `auth-link.controller.ts` (шов — `unlink-providers.seam.spec.ts`).

### `src/api/`
Пользовательский HTTP-API мини-аппа и сайта (`/api/*`): один гард на все контроллеры, глобальный троттлинг (в т.ч. общий Postgres-счётчик).
- Напоминание плана практики — местный день плана и местный час (`src/api/plan-reminder.ts`, `zonedWallClockToUtc`; старое поле `reminderUtcHour` принимается).
- Контроллеры: api (user-flags, profile, disclaimer), ysq, pairs, plans/practices, exercises (healthy-phrase, belief-checks, letters, safe-place, flashcards), notes, tracker (needs, ratings, streak, insights, achievements), diary, phrase-checks, settings, journey, practice-sessions, analytics; без гарда: quiz, public-events, client-errors, health, booking (лид-форма); AccountApiModule — export/delete аккаунта.
- Входы:
  - `src/api/telegram-auth.guard.ts` — единый гард: Bearer JWT / Telegram / MAX initData
  - `src/api/init-data-paths.ts` — тела Telegram- и MAX-веток гарда
  - `src/api/api.module.ts` — реестр контроллеров (+ `src/api/account-api.module.ts`)
  - `src/api/throttler.guard.ts` — UserThrottlerGuard (глобальный APP_GUARD)
  - `src/api/hybrid-throttle-storage.ts` — память или Postgres (`ThrottleHit`) по префиксу ключа
  - `src/api/throttle-error-message.ts` — текст 429 по-русски со сроком из счётчика (`errorMessage` в `throttler-module-options.ts`)
  - `src/api/request-utils.ts` — `uid()` и `parseId()` для контроллеров
- Связи: гард зависит от `src/auth/` (AuthService, MaxProvider, SecurityLogService) и `src/analytics/`; ApiModule импортирует Bot/Notification/Telegram/Therapy/Auth/Analytics/IntroLead; diary и tracker зовут `src/therapy/therapy-tasks.service.ts`; `src/api/throttler-module-options.ts` подключает `src/app.module.ts`.
- Подводные камни:
  - пользователь запроса — канонический BigInt `uid(req)` (`req.webUser.userId`), id из path — `parseId` (Int-колонки) или `parseUserId` (`src/api/parse-user-id.ts`, BigInt); отрицательные id — виртуальные клиенты терапевта.
  - Бакет троттлинга строится только по проверенной подписи (JWT/initData), иначе по IP (`src/api/throttler-identity.ts`); денежные и кодовые ручки обязаны быть с `@PersistentThrottle()` / `@PersistentThrottleLimit` — решение по каждой ручке с `@Throttle` проверяет CI-гейт `scripts/check-persistent-throttle.mjs`.
  - Контроллер без гарда допустим только из `PUBLIC_BY_DESIGN` (`src/security/controller-classification.ts`) и обязан быть в `controllers` какого-то модуля; `src/api/booking.controller.ts` (POST /api/booking) зарегистрирован в `src/booking/intro-lead.module.ts`, а не в ApiModule.

### `src/security/`
Защита от регрессий безопасности: реестры классификации маршрутов и площадок, конфиг helmet/CSP и 21 спек-«трипваер» (`*.invariants.spec.ts`: route-auth, csrf, log-leak, ssrf, injection, dto-validation, crisis-path и crisis-card-behavior по фронтендам).
- Входы:
  - `src/security/controller-classification.ts` — контроллеры: guarded / admin-key / PUBLIC_BY_DESIGN
  - `src/security/anonymous-routes.ts` — анонимные методы внутри guarded-контроллеров
  - `src/security/optional-auth-routes.ts` — методы под `OptionalJwtGuard` (аноним проходит; защитой трипваер его не считает)
  - `src/test-support/free-text-inputs.ts` — признак однострочного поля свободного текста для трипваера `crisis-path.invariants.spec.ts` (правило №7)
  - `src/test-support/crisis-field-files.ts` — выборка полей свободного текста фронтендов, регэксп детекции и дочерние контролы: общая для `crisis-path.invariants.spec.ts` (текст файла) и `crisis-card-behavior.invariants.spec.ts` (у каждого поля с детекцией есть строка харнесса `describeCrisisField`)
  - `src/security/helmet-config.ts` — CSP и заголовки helmet (подключает `src/infra/configure-app.ts`)
  - `src/security/embedders.ts` — площадки-iframe: CSP frame-ancestors, SameSite=None и платформы запуска, по которым вход Telegram узнаёт iframe
  - `src/security/collect-source-files.ts` — единственный обход дерева исходников
- Связи: спеки читают исходники всего `src/` (и `.tsx` фронтендов) и используют `src/test-support/route-method-auth.ts`; `src/security/helmet-config.ts` — прод-код; `src/security/embedders.ts` сверяется с куками `src/auth/auth-http.util.ts` через `src/security/csrf.invariants.spec.ts`.
- Подводные камни:
  - Новый `*.controller.ts` без `@UseGuards(TelegramAuthGuard|JwtAuthGuard|OptionalJwtGuard)`, `assertAdminKey` или записи в реестр — красный `src/security/route-auth.invariants.spec.ts`; allowlist'ы только сокращаются, добавление — с ревью безопасности.
  - Рекурсивный обход `src/` в спеках — только через `collectSourceFiles` (гейт `src/test-support/gates/source-walk.spec.ts`).
  - Свободный порт для спеков, поднимающих сервер, — `src/test-support/ephemeral-port.ts` (не захардкоженный номер: гонка между сьютами).

### `src/therapy/`
Кабинет терапевта: связь терапевт↔клиент (код-приглашение, виртуальные офлайн-клиенты), заметки по сессиям, концептуализация, карты режимов, задания клиенту, заявка на роль терапевта (`therapist-request.*`).
- Входы:
  - `src/therapy/therapy-relations.service.ts` — связи; `assertHasClient`/`assertRelation` (барьер доступа)
  - `src/therapy/concept-store.ts` — запись концептуализации с шифрованием и снимком истории (общий путь `saveConceptualization` и append); `src/therapy/concept-append.ts` + `concept-append.controller.ts` — `POST conceptualization/:clientId/append`: холст «Графических карт» дописывает режимы, схемы и связи, объединение без удалений (#963)
  - `src/therapy/full-concept.service.ts` — «Полная концептуализация» (`GET`/`PUT /api/therapy/full-concept/:clientId`, `FullConcept`): свой документ пары, только терапевту; форма и пределы — `shared/src/therapy/fullConcept/`; при конфликте пары (слияние, перенос офлайн-карточки) недостающие главы берутся из проигравшего — `full-concept.absorb.ts`, `full-concept.fold.ts`
  - `src/therapy/concept-needs.ts` — колесо потребностей клиента (`POST conceptualization/:clientId/needs`, replace, без снимка истории); нормализация и шифрование — `src/therapy/concept-need-links.ts` (поле `needLinks` вне общего кодека: полное сохранение и история его не трогают, клиенту не отдаётся — `client-concept-view.ts`); общий вход терапевта для append и needs — `src/therapy/concept-access.ts`.
  - `src/therapy/client-map-authors.ts` — кого из авторов карт режимов клиент видит: связь `active` или `ended` (терапевт отказался от роли, #865); отключился сам — карт нет
  - `src/therapy/client-map-visibility.ts` — что из карт закрыто от клиента: вид `concept` — пока выключен «Показать клиенту» (`sharedWithClientAt`), узел `origin` («Опыт детства») — всегда; один фильтр на `my-mode-maps`, карту по id и выгрузку (`export-shown.ts`)
  - `src/therapy/therapy-connection.controller.ts` — invite/join/relation/former-therapist/clients/request/become-therapist/therapist-role
  - `src/therapy/therapist-request.service.ts` — заявка на роль специалиста (`POST/GET /api/therapy/request`): submit, approve (выдаёт роль), reject; уведомление владельцу — `therapist-request.notify.ts`
  - `src/therapy/therapy-invites.controller.ts` — живые приглашения терапевта (`GET invites`, `DELETE invites/:id`) и предпросмотр кода для экрана согласия (`POST invite/preview`); логика — `src/therapy/therapy-invite-list.ts`
  - `src/therapy/therapy-client-data.service.ts` — данные клиента для терапевта, запрос YSQ
  - `src/therapy/therapy-tasks.service.ts` — задачи (свои и назначенные), стрик-прогресс
  - `src/therapy/streak-progress.ts` — прогресс задания-серии: дни с дня назначения по календарю клиента; один расчёт для /tasks клиента, карточки у терапевта и авто-закрытия; окно `[день назначения, + targetDays)` и просрочка — `src/therapy/streak-window.ts` (у закрытого окно замирает в `completedAt`)
  - `src/therapy/assigned-task.ts` — удаление и отметка «выполнено» задания терапевтом (офлайн-клиенту выполнить его некому); доступ — задание назначено этим терапевтом и связь активна, иначе 403
  - `src/therapy/dto/not-future-day.ts` — валидатор `NotFutureDay`: «начало терапии» не позже самого позднего «сегодня» на Земле (UTC+14)
  - `src/therapy/therapist-request.service.ts` — заявка на роль терапевта
  - `src/therapy/former-clients.controller.ts` + `former-clients.ts` — «бывшие клиенты» терапевта: `GET /api/therapy/former-clients` и под-ресурсы только чтения (заметки, концептуализация, карты, план, путь); бывший = последняя связь пары `ended`/`client_left`; данных клиента нет; уведомление `client_left`, событие `cabinet_former_clients_open`
  - `src/therapy/therapist-exit.service.ts` — отказ от роли (`DELETE therapist-role`, событие `therapist_resigned`) и бывший терапевт клиента (`GET former-therapist`, `former-therapist-info.ts`)
  - `src/therapy/therapy-plan.service.ts` — план работы с клиентом (`/api/therapy/plan`, `TherapyPlanItem`): только терапевт, создание сразу нескольким клиентам
  - `src/therapy/therapy-path.service.ts` — «Путь клиента» (`/api/therapy/path`, `TherapyPath`, `TherapyPathPhase`): только терапевт, фазы и сроки плана работы
  - `src/therapy/therapy-notes.*` + `src/therapy/session-work*.ts` — итоги сессии и «Что делали»; связь итогов с планом — `TherapistNote.planItemIds` (без FK), отмеченные `planned` становятся `active`, чтение `GET notes/:clientId/plan-work` — `src/therapy/note-plan-work.ts`; техники записи → пункт идущей фазы пути (`createdPlanItemIds`) — `src/therapy/note-plan-techniques.ts`, откат — `note-plan-link.ts`
- Связи: Prisma (TherapyRelation, TherapistNote, TherapyPlanItem, TherapyPath, TherapyPathPhase, ClientConceptualization, FullConcept, ModeMap, TherapistCustomMode, UserTask, TherapistRequest); импортирует Bot/Notification/Auth/Analytics; сервисы зовут `src/api/` (diary, tracker → TherapyTasksService) и `src/telegram/`; все 6 контроллеров — `/api/therapy/*` под `TelegramAuthGuard`.
- Подводные камни:
  - Доступ терапевта к чужим клиническим данным закрыт только `assertHasClient`; виртуальный клиент = отрицательный id `-TherapyRelation.id` (`clientId: null`, `src/therapy/relation-where.ts`), его `UserTask` лежат с отрицательным userId без FK и чистятся вручную (`src/therapy/remove-client.ts`).
  - Вместо id клиента ручки принимают код карточки `urlCode` (у вошедших через Telegram id = Telegram ID): `ClientRefGuard` в `@UseGuards` после входа меняет код на id в `:clientId` и в теле до ValidationPipe, ищет только среди связей терапевта (`src/therapy/client-ref.guard.ts`; гард на каждом контроллере — `client-ref.sync.spec.ts`). Сайт держит клиента по коду и шлёт его во всех ручках (`shared/src/therapy/therapistClientApi.ts`); числовой id ещё принимается и стоит в ответах — уходит в Т8 (В).
  - Записи карточки (заметки, схема случая, карты режимов, путь, пункты плана, отметки справочника) номеров пары в ответах не несут — `withoutPairIds` (`src/therapy/pair-ids.ts`); выгрузка терапевта пару возвращает (`src/account/data-export.therapist-side.ts`).
  - `RelationStatus`: pending/active/ended — `ended` с `endedAt`/`endReason` (`src/therapy/relation-end-reason.ts`: отказ от роли — `src/therapy/end-therapist-relations.ts`; терапевт убрал клиента и клиент отключился сам — `src/therapy/end-client-relations.ts`, открытые задания терапевта там же становятся личными целями) не оживает и доступа не даёт; строка по причине — `src/therapy/former-therapist-info.ts`; карты бывшего терапевта клиент видит только после отказа от роли (`src/therapy/client-map-authors.ts`); срок кода-приглашения считается по `createdAt` (колонки expiresAt нет), захват кода атомарный (`src/therapy/therapy-invite-claim.ts`).
  - Задание в ответе — без `userId`, `assignedBy` — признак `'therapist'` (`src/therapy/task-view.ts`); клиенту «Написать терапевту» — готовая ссылка `therapistChatUrl` при активной связи, Telegram ID терапевта не отдаётся (`src/therapy/therapist-chat.ts`).
  - Код приглашения — 12 hex-знаков, длина одна с полями ввода фронтов (`INVITE_CODE_LENGTH` ↔ `shared/src/therapy/inviteCode.ts`, сверка `src/therapy/therapy-invite-code.parity.spec.ts`). Каждый `POST invite` — новый код; живых не больше `MAX_LIVE_INVITES` (409 `too_many_invites`). Имя из «Новый клиент» едет в `clientAlias` приглашения — офлайн-карточка при этом не создаётся: её данные висят на `-TherapyRelation.id` и в связь с аккаунтом не переезжают (инцидент 2026-10-26).
- Ленивое закрытие просроченной серии — один код на клиента и психолога: `src/therapy/streak-expire.ts`.

### `src/booking/`
Запись на консультации и деньги: слоты, бронь, оплата Robokassa, .ics, админка записи, календарь CalDAV, ссылки на встречи (Zoom/Jitsi), подписки/донаты, заявки с формы знакомства (IntroLead).
- Входы:
  - `src/booking/booking.service.ts` — бронь: создание, подтверждение, отмена, cron `expireHolds`
  - `src/booking/client-key.ts` + `contact-normal-form.ts` — ключ клиента из контакта (телефон с «+», почта); `client-key-rekey.service.ts` — проход на старте, переносит строки со старых ключей «только цифры»
  - `src/booking/whole-price.ts` — строгий разбор целой цены (`1e+22`, мусор → отказ); на нём `parsePrice` и `src/subscription/subscription-price.ts`
  - `src/booking/booking.transitions.ts` — переходы статуса брони (CAS)
  - `src/booking/booking-calendar-reconcile.service.ts` — крон раз в 15 минут под арендой: повторный DELETE в iCloud по броням, отменённым за сутки (оборванный PUT после DELETE отмены, упавший DELETE)
  - `src/booking/slot.service.ts` — свободные слоты: правила, брони, override, CalDAV
  - `src/booking/calendar-busy.service.ts` (`CalendarBusyService`) — единая занятость для записи: iCloud (`caldav.service.ts`) + Google (`google-ics.service.ts`: GET секретной iCal-ленты `GOOGLE_CALENDAR_ICS_URL`, разбор ical.js в `google-ics-busy.ts` — RRULE/EXDATE/RECURRENCE-ID, `CANCELLED` и `TRANSPARENT` время не занимают); у каждого источника свой кэш 60 с (`caldav-busy-cache.ts`); `getBusyTimes` — fail-open (админка), `getVerifiedBusyTimes` — fail-closed для слотов и записи при `CALENDAR_BLOCK_SLOTS`: нет свежего удачного чтения подключённого источника — 503 `CALENDAR_UNAVAILABLE` (`calendar-unavailable.ts`, фронт — `shared/src/booking/calendarUnavailable.ts`, строка «напишите в Telegram»); `readErrorText()` называет упавший источник; потребители: `slot.service.ts`, `booking-calendar-guard.ts` (409/503), `admin-calendar.service.ts`, `booking-admin.calendar.ts`; флаг `CALENDAR_BLOCK_SLOTS` один на оба; проба `googleCalendar` — `src/infra/self-check/probe-google-ics.ts`
  - `src/booking/slot-range.ts` — диапазон публичного `/slots` (прошлое, перевёрнутый, за горизонтом 92 дня — 400) и окно занятости; `caldav-busy-cache.ts` — одно широкое окно iCloud раз в 60 с, ответы нарезаются из него (S17)
  - `src/booking/session-event.ts` — длина события сессии (CalDAV, .ics, страница записи): знакомство 15 минут, слот сетки занят целиком (`Booking.durationMin`)
  - `src/booking/payment.controller.ts` — вебхук Robokassa: брони, донаты, подписки
  - `src/booking/robokassa-sign.ts` — подписи и чек `Receipt` (один на первый платёж и продление), сверка подписи не строкой → false
  - Валюта цены — `resolvePriceCurrency` (`src/booking/price-region.ts` = копия `shared/src/booking/priceRegion.ts`): явный выбор (`BookDto.currency`) действует только при поясе без места (Р5); на сайте — `webapp/src/components/booking/CurrencyChoice.tsx` + `priceCurrency.ts` (и в листе записи из приложения — `ClientBookingPrice.tsx`, `ClientBookDto.currency`); пометка «по выбору клиента» владельцу — `src/booking/booking-notify.price.ts`; строка `/stats` — `src/stats/booking-currency-metrics.ts`
  - `src/booking/payment.result-guard.ts` — разбор ResultURL до подтверждения: формат InvId (эхом только число, ответ `text/plain`), подпись, `IsTest=1` на боевом магазине не подтверждается
  - `src/booking/rule-slot-match.ts` (`ruleOffersSlot`) — бронь принимается только ровно слотом сетки правила (длина = `sessionDuration`, старт на `expandRuleForDay`); зовёт `booking.availability.ts`
  - `src/booking/client-booking.controller.ts` + `client-booking.service.ts` — запись клиента владельца практики из приложения (#546): под `TelegramAuthGuard`, свой префикс `/api/client-booking` (на визитке не открывается), та же цепочка `BookingService.book` с `account` (пишет `Booking.userId` и `clientTelegramId` из подписи); имя и контакт — `client-booking.identity.ts`; владелец практики — `src/utils/practice-owner.ts` (`ADMIN_ID` с учётом слияния)
  - `src/booking/caldav-owner-event.ts` — что уходит в iCloud владельца: только UID брони, время и тип записи; Zoom — `ZOOM_TOPIC` в `src/booking/meeting.service.ts`
  - `src/booking/retry-cache.ts` — кэш промиса без запоминания пустого результата: сбой обнаружения календаря CalDAV повторяется на следующем вызове
- Связи: Prisma (Booking, AvailabilityRule, SlotOverride, BookingSetting, ClientMeeting, IntroLead); `src/booking/booking.registry.ts` собирает BookingModule вместе с `src/donation/` и `src/subscription/`; `src/booking/intro-lead.module.ts` — отдельный модуль (контроллер в `src/api/booking.controller.ts`); `src/booking/admin-key.util.ts` используют admin-контроллеры `src/articles/` и `src/site-content/`.
- Подводные камни:
  - Публичные ручки без JWT: доступ к брони — capability-токен (`by-token`, `ics`, `cancel/:token`); админка `/api/booking/admin/*` — заголовок `x-admin-key` = `ADMIN_BOOKING_KEY` (≥32 символов). Страница управления записью `/booking/manage?token=` есть только на визитке — ссылку на неё строит сервер от `SITE_URL`.
  - Связь брони с аккаунтом — только у записи из приложения (`Booking.userId`): удаление аккаунта отвязывает (`src/bot/account.delete.ts`), слияние переносит (`USER_OWNED_TABLES`), выгрузка — `src/account/export-policy.booking.ts`.
  - Статус (HELD→CONFIRMED→CANCELLED/COMPLETED) меняется только CAS: `updateMany` с текущим статусом в WHERE, эффекты — по `count===1`; создание — под `pg_advisory_xact_lock` (`src/booking/booking-slot-lock.ts`); HELD сгорает по крону раз в минуту под leader-lease.
  - Один вебхук `/api/payment/result` роутит по диапазону InvId (подписки, донаты, брони); без настроенной Robokassa в проде платный путь отдаёт 503 (`src/booking/payment-guard.ts`); PII брони зашифрована (`src/booking/booking.schema.ts`) и затирается через 12 мес.
  - iCloud и Zoom — зарубежные базы (152-ФЗ, ч. 5 ст. 18): данные клиента туда не уходят, исходящие запросы целиком пинит `src/booking/foreign-egress.spec.ts`. Созданное до обезличивания чистит разовая админ-команда `/scrub_foreign` (`go` — боевой прогон): `src/booking/foreign-scrub.command.ts`, движок `foreign-scrub.ts`, Zoom — `zoom-room.ts` (запросы, список встреч), комнаты без строки `ClientMeeting` — `zoom-orphans.ts` (сверка со ссылками живых броней, отчёт — `zoom-orphans.report.ts`). События со старым UID `booking-<id>@…` (номер брони) перевыпускает `/reissue_icloud`: `src/booking/legacy-uid-reissue.command.ts`, движок `legacy-uid-reissue.ts`; каркас обеих команд (только `ADMIN_ID`, фоном) — `admin-background-command.ts`. Кто придёт, владелец видит в карточке брони (Telegram, почта) и в админке записи.

### `src/infra/`
Операционный каркас: leader-election кронов, проверка env и реестр возможностей при старте, самопроверка прода (пробы), ретеншен, HTTP-края (прокси, хост, тело), конфиг бэкапов в Yandex Object Storage.
- Входы:
  - `src/infra/cron-leader.service.ts` — `claimRun(name, LEASE_WINDOW.*)`: аренда крона строкой `CronLease`
  - `src/infra/env-registry.ts` — реестр env (форматы); записи в `env-registry.entries.*.ts`
  - `src/infra/env-check.ts` — проверка env при старте + кросс-проверки `env-check.*.ts`
  - `src/infra/capability-report.ts` — реестр «фича молча выключена без env»
  - `src/infra/self-check/self-check.service.ts` — крон `43 * * * *` и прогон через 60 с после старта
  - `src/infra/self-check/ci-workflows.ts` — какие воркфлоу GitHub смотрит проба `ciRuns` и с каким порогом возраста (nightly, смок, недельный `mutation-bot.yml`)
  - `src/infra/self-check/unrecorded-green.ts` — блок «Самопроверка» для `/stats` (`selfCheckBlock`); `UNRECORDED_GREEN` — пробы, чей зелёный ответ ещё не записан фикстурой: их detail виден владельцу
  - `src/infra/self-check/registry.ts` — список проб (`registry.config|db|live|delivery.ts`)
  - `src/infra/postbox-mail.ts` — единственный транспорт писем: Yandex Cloud Postbox (API как у AWS SES v2, подпись SigV4 из `s3-sigv4.ts`); `sendPostboxEmail`, `postboxCredentials`, `emailFrom` (имя не-ASCII — словом RFC 2047, `email-from-name.ts`), разбор отказа `parsePostboxError`. Зовут `src/auth/email.service.ts` и `src/utils/admin-alert.ts`; пробы — `self-check/probe-postbox.ts` (ключ принят площадкой) и `self-check/probe-email.ts` (последнее реальное письмо, снимок `src/utils/alert-email-health.ts`); env — `env-registry.entries.postbox.ts`, кросс-проверки — `env-check.email.ts`
- Остальные сервисы (по строке на группу):
  - `src/infra/self-check/state.ts` (снимок для `/health` и `/stats`), `src/infra/self-check/alert-dedup.ts` (DM по смене набора упавших — аренда `self-check-alert:*` в `CronLease`; база недоступна — память процесса, `alert-tracker.ts`), `src/infra/self-check/cron-lease-registry.ts` (аренды кронов ↔ исходники), `src/infra/self-check/process-lives.ts` (жизни прошлых процессов в `ProcessLife`: тик, пришедшийся на них, проба `cronLeases` судит, а не прощает рестартом)
  - `src/infra/db-outage.service.ts` — закрывает аварию БД и шлёт DM о восстановлении; `src/infra/session-retention.service.ts` — чистка WebSession/EmailToken
  - HTTP-края: `src/infra/trust-proxy.ts` (один хоп), `src/infra/request-host.ts` (хост из Host), `src/infra/canonical-host.ts` (301 на apex), `src/infra/body-limit.ts` и `src/infra/body-parsers.ts` (потолок тела 256 КБ), `src/infra/static-cache.ts`
  - Бэкапы: `src/infra/backup-config.ts`, `src/infra/backup-capability.ts`, `src/infra/s3-sigv4.ts` (типизированный вход в подпись SigV4 `deploy/s3-sign.cjs` — одна на приложение и `scripts/s3-api.sh`), `src/infra/s3-list-objects.ts` (проба свежести в Yandex Object Storage; сам прогон — `deploy/backup-scheduler.cjs`)
  - AlertLogger — вне infra: `src/logger/alert.logger.ts`; доставка — `src/utils/admin-alert.ts` (Telegram, затем письмо через `src/infra/postbox-mail.ts`)
  - Троттлинг-хранилище — вне infra: `src/api/hybrid-throttle-storage.ts` + `src/api/postgres-throttle-storage.ts`
- Связи: Prisma (CronLease, WebSession, EmailToken); `CronLeaderModule` — @Global, `claimRun` зовут кроны booking/, auth/, channel/, telegram/; `SelfCheckService` и `ThrottleHitModule` регистрируются в `src/app.module.ts`; `src/main.ts` вызывает boot-проверки env и capability; пробы читают `src/cli/rotate-encryption/delegates.ts` и `src/utils/alert-email-health.ts`.
- Подводные камни:
  - `logger.error(...)` в проде = DM админу и e-mail с троттлингом: в DM только место (контекст логгера), тип ошибки (имя класса и `code` из Error или stack-строки среди аргументов) и id; полный текст — в stdout строкой `[alert <id>] …` (`src/logger/alert-text.ts`, РКН #1135). Ошибку передавать вторым аргументом — иначе тип «—»; в логе всё равно ни секретов, ни клиентского текста; ожидаемые сбои — `warn`.
  - Новый `@Cron` с записью/рассылкой берёт `claimRun` (иначе дубль на втором инстансе; исключения — `scripts/cron-leader-baseline.json`) и вносится в `src/infra/self-check/cron-lease-registry.ts`; новая env — в `env-registry.entries.*.ts` (гейт `scripts/check-env-registry.mjs`), фича, выключаемая отсутствием env, — в `src/infra/capability-report.ts` (гейт `scripts/check-capability-registry.mjs`).

### `src/prisma/`
Доступ к Postgres: глобальный PrismaService (Prisma + driver-adapter pg), фильтр Prisma-ошибок → 4xx, одноразовые «волны» дошифровки старых строк при старте. Схема и миграции — вне src: `prisma/schema.prisma`, `prisma/migrations/`.
- Входы:
  - `src/prisma/prisma.service.ts` — PrismaClient + пул pg (keepAlive, ретраи connect, `statement_timeout`), строка владельцу о таймауте (`$on('error')`)
  - `src/prisma/statement-timeout.ts` — порог 30 с и рубильник `DB_STATEMENT_TIMEOUT_MS`, распознавание 57014, исключение `withStatementTimeout`
  - `src/prisma/prisma.module.ts` — @Global, экспортирует PrismaService
  - `src/prisma/prisma-exception.filter.ts` — коды Prisma → дружелюбные 4xx
  - `src/prisma/http-exception-body.ts` — тело HttpException в форме Nest (строка → `{ statusCode, message }`)
  - `src/prisma/client-http-error.ts` — клиентские ошибки express-слоя (http-errors: 413, 415) → свой статус и текст; с Nest 12.4 узнаёт их и внутри HttpException (`cause`)
  - `src/prisma/encryption-wave2.service.ts` и `src/prisma/encryption-wave3.service.ts` — дошифровка старых строк на старте
  - `src/prisma/unique-violation.ts` — детектор P2002 / SQLSTATE 23505
- Связи: используется почти всеми модулями (PrismaModule глобальный); фильтр подключён в `src/infra/configure-app.ts` (`useGlobalFilters`; её зовут `src/main.ts` и оба e2e-сборщика); волны шифруют через `src/utils/encrypt-if-plain.ts` и хранят флаг-гард в `BookingSetting`.
- Подводные камни:
  - Волны идемпотентны и не роняют старт при ошибке (флаг не ставится — повтор на следующем старте); wave3 обновляет условно (`where` со старым значением), чтобы не затереть свежую запись приложения.
  - Предел — на каждый запрос, параметр сессии пула, а не `DATABASE_URL`: `prisma migrate deploy` его не получает. Свой `PrismaClient` вне `PrismaService` берёт `buildPrismaAdapter(порог)`; VACUUM в `withStatementTimeout` не обернуть (в транзакции запрещён).
  - В `logger.error` фильтра идёт только маскированный путь (`src/prisma/safe-request-path.ts`) + код ошибки: первый аргумент уходит в DM админу (AlertLogger), сырой `req.url` и `exception.message` туда нельзя.

### `src/utils/`
Сквозные утилиты без DI: шифрование (AES-256-GCM, ротация ключей) и реестр решений о шифровании полей, админ-алерты с троттлингом, лимиты текста, таймзоны, BigInt-JSON.
- Входы:
  - `src/utils/crypto.ts` — encrypt/decrypt; ключи `ENCRYPTION_KEY` + `ENCRYPTION_KEY_OLD`
  - `src/utils/crypto-record.ts` — encryptRecord/decryptRecord по `EncryptSchema`
  - `src/bot/encrypted-rows.ts` — `decryptRecord`/`read*` для ответа ручек записи: ответ create = GET той же записи, без шифротекста (сверка — `src/utils/encrypted-write-response.spec.ts`)
  - `src/utils/encryption-policy.ts` — `FIELD_POLICY`: каждое поле Prisma — enc или plain
  - `src/utils/admin-alert.ts` — notifyAdminWithFallback: Telegram, затем e-mail (транспорт — `src/infra/postbox-mail.ts`, итог письма — `src/utils/alert-email-health.ts`)
  - `src/utils/text-limits.ts` — пределы длины текста (лимит только в DTO `@MaxLength`)
  - `src/utils/calendar-day.ts` — валидатор `IsCalendarDay`: настоящий день `YYYY-MM-DD` в DTO (не `2026-02-31`), разбор в UTC (№25)
  - `src/utils/ysq.ts` — скоринг YSQ; `isYsqScoreActive` — единственный критерий «схема выражена» (средний от 4 или больше половины «5–6»), флаг `active` у каждой схемы в ответе — его читают экраны терапевта (`shared/src/therapy/ysqExpression.ts`)
- Связи: crypto/crypto-record/encryption-policy используют сервисы с PII (therapy/, booking/, auth/, bot/); `src/account/data-export.service.ts` читает `FIELD_POLICY` в рантайме; `src/utils/encrypt-migration.ts` запускает `src/main.ts` (статус → `src/infra/self-check/clinical-labels-status.ts`); `src/utils/admin-alert.ts` зовут `src/auth/security-log.service.ts` и `src/infra/self-check/`.
- Подводные камни:
  - В проде без валидного `ENCRYPTION_KEY` (64 hex) процесс не стартует; вне prod шифрование молча пропускается; `decrypt()` на нераспознанном ключе возвращает вход как есть, поэтому «decrypt(v)===v» не признак plaintext (`src/utils/encrypt-migration.rows.ts`).
  - Новое текстовое/PII-поле Prisma требует записи в `FIELD_POLICY` (`enc`/`plain` с причиной) — иначе красный `src/utils/encryption-coverage.spec.ts`; зашифрованное поле дополнительно вносится в `src/cli/rotate-encryption/targets.ts`.

### `src/cli/`
Консольные скрипты для прода: сейчас только ротация `ENCRYPTION_KEY` (перешифровка всех зашифрованных колонок текущим ключом).
- Входы:
  - `src/cli/rotate-encryption-key.ts` — точка входа (`npm run rotate-encryption`; в образе `node dist/cli/rotate-encryption-key.js`)
  - `src/cli/rotate-encryption/run.ts` — запуск, вывод, код выхода 0/1
  - `src/cli/rotate-encryption/rotate-all.ts` — цикл по моделям; ошибка одной не обрывает остальные
  - `src/cli/rotate-encryption/targets.ts` — список (модель, поля, pk) для перешифровки
  - `src/cli/rotate-encryption/rotate-history.ts` — вложенный JSON `ClientConceptualization.history`
- Связи: использует `src/utils/crypto.ts` (ключи текущий + OLD); `src/cli/rotate-encryption/delegates.ts` делит обход колонок с пробой `src/infra/self-check/probe-encryption-readable.ts`; живой e2e — `test/key-rotation.e2e-spec.ts`.
- Подводные камни:
  - Код выхода 1 и «НЕ ротировано» — часть данных ещё под старым ключом: `ENCRYPTION_KEY_OLD` убирать только при коде 0.
  - Зашифрованное поле без записи в `targets.ts` остаётся под старым ключом (сверка — `src/utils/encryption-rotation-coverage.spec.ts`).

### `src/test-support/`
Общие помощники для jest-спеков (из `nest build` исключены в `tsconfig.build.json`; `src/test-support/exit-code-leak.setup.ts` подключён как jest `setupFilesAfterEnv`).
- Входы:
  - `src/test-support/fake-prisma.spec-helper.ts` — in-memory Prisma: `createFakeTable`, `matchesWhere`, `createFakeTransaction`
  - `src/test-support/route-method-auth.ts` — AST-разбор роутов контроллера по методам; `GUARD_NAMES`
  - `src/test-support/cron-source-scan.ts` — сканер пар `@Cron` + `claimRun` в исходниках
  - `src/test-support/fake-s3.ts` — поддельный S3/Yandex Object Storage, сверяет подпись SigV4
  - `src/test-support/fake-telegram-api.ts` — поддельный Bot API для шовных тестов поллинга
- Прочее: `src/test-support/load-with-keys.ts` (модули под заданными ENCRYPTION_KEY), `src/test-support/recorded-fixture.ts` (читает `test/fixtures/recorded/**`), `src/test-support/memory-throttle-reset.ts` (сброс троттлера между e2e), `src/test-support/exit-code-leak.ts` (спек, оставивший `process.exitCode`, краснеет), `src/test-support/esm-to-cjs.transform.cjs` (переводит пакеты `@nestjs/*` 12-й версии — только ESM — в CommonJS для jest на Node 22; подключён трансформером `transform` + списком `transformIgnorePatterns` в `package.json` (jest) и `test/jest-e2e.json`; список пакетов в четырёх местах сверяет `esm-to-cjs.transform.spec.ts`; удалить вместе с обоими списками, когда CI перейдёт на Node 24.9+, где jest сам грузит ESM через require; прод на Node 22.12+ грузит их штатно через `require(esm)`), `src/test-support/subscription-update-many.ts`, `src/test-support/run-script.ts`
- Связи: спеки всего `src/**`; `src/security/*.invariants.spec.ts` берут `route-method-auth.ts`, `src/infra/self-check/cron-lease-registry.spec.ts` — `cron-source-scan.ts`; e2e на реальном Postgres и их `fake-prisma` лежат вне src, в `test/e2e-support/`.
- Подводные камни:
  - `GUARD_NAMES` в `src/test-support/route-method-auth.ts` — единственный список гардов: по нему идёт и разбор по методу, и файловый `GUARD_RE`.

### `src/test-support/gates/`
Тесты CI-гейтов: ≈70 спеков (в основном по одному на `scripts/check-*.mjs`), которые гоняют реальный скрипт как чёрный ящик в tmp-песочнице, плюс чистые правила над `.github/`.
- Входы:
  - `src/test-support/gates/gate-sandbox.ts` — `runGate(script, files, opts)`: копирует реальный скрипт в tmp
  - `src/test-support/gates/pattern-loader.ts` — грузит `PATTERNS` из .mjs-гейта как данные
  - `src/test-support/gates/workflow-yaml.ts` — построчный разбор workflow (`on:`, джобы)
  - `src/test-support/gates/step-script.ts` — значение `run:` шага так, как его получит shell (склейка plain/`>`-скаляра YAML и `\`-продолжений), для гейта `lockfile-audit`
  - `src/test-support/gates/fake-npm.ts` — поддельный `npm` на PATH с записанными ответами реестра для исполнения `scripts/npm-audit.mjs` и ночного шага audit
  - `src/test-support/gates/job-timeouts.ts`, `src/test-support/gates/dependabot-coverage.ts`, `src/test-support/gates/lockfile-audit.ts`, `src/test-support/gates/alarm-needs.ts`, `src/test-support/gates/game-smoke-marker.ts` — правила над workflow и dependabot.yml
- Связи: спеки запускают `scripts/check-*.mjs` и читают `scripts/*-baseline.json`, `.github/workflows/*.yml`, `.github/dependabot.yml`; те же скрипты CI вызывает шагами в `.github/workflows/ci.yml`; сами спеки идут в обычном `jest` (rootDir `src`).
- Подводные камни:
  - Гейт-скрипт держит scan/report за `if (isMain)`, иначе `src/test-support/gates/pattern-loader.ts` получит побочные эффекты при импорте; `runGate` копирует и локальные зависимости скрипта (`withLocalDeps`).
  - Не все спеки песочничные: `src/test-support/gates/source-walk.spec.ts`, `src/test-support/gates/ci-concurrency.spec.ts` и `src/test-support/gates/main-ruleset.spec.ts` сами сканируют репозиторий и являются гейтом.

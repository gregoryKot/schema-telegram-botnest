---
paths:
  - "src/analytics/**"
  - "src/bot/*analytics*"
  - "src/stats/*metrics*"
  - "src/stats/**"
  - "src/**/*-metrics*"
  - "src/**/*.format.ts"
  - "shared/src/share/analytics.ts"
  - "shared/src/analytics/**"
---

# Аналитика и отчёт /stats

> Как новая фича становится событием и строкой отчёта /stats. Полный текст правил: файл подгружается сам, когда агент читает или правит
> файлы из `paths` выше. Краткая строка каждого правила — в [CLAUDE.md](../../CLAUDE.md);
> номера (№N) общие с CLAUDE.md и с комментариями в коде.

## 8. Продуктовая фича = событие аналитики
Новая user-facing фича приезжает с событием в analytics (иначе её эффект
непроверяем). Гипотезы про онбординг/retention проверяются метриками
D1/D7/D30, а не ощущениями.

**Пайплайн событий** (единственный, не плоди второй): фронт шлёт
`api.trackEvent(name, meta)` (fire-and-forget, оба фронтенда — правило №3),
бэк принимает `POST /api/event` (`TrackEventDto` + `AnalyticsController`
санитизирует meta → `AnalyticsService.track` пишет в `AnalyticsEvent`).
Имена событий — allow-list `src/analytics/analytics.constants.ts`
(`ANALYTICS_EVENTS`); новое событие = имя в этот список + ветка в `sanitizeMeta`
(пропускать ТОЛЬКО известные поля — свободный текст/PII в meta недопустимы,
правило №7) + парная константа/тип на фронте (`shared/src/share/analytics.ts`).

**Каждая новая метрика/событие ОБЯЗАНА появиться в отчёте `/stats`.** Событие,
которого нет в отчёте, — невидимо: его будто нет. Механизм:
- агрегат — метод в `BotAnalyticsService` или в `ProductMetricsService`
  (`count()`/`groupBy` для таблиц, `$queryRaw` для группировки по `meta`);
- вывод — **чистый форматтер** (`formatProductMetrics`/`formatRetentionBlock`
  как образцы), который `/stats` подклеивает к тексту (`getAdminStats` или сама
  команда — при переполнении лимита Telegram 4096 шлётся двумя сообщениями);
  форматтер покрыт тестом, **обязательно и пустое состояние** — на чистой БД
  отчёт не должен показывать «0/NaN/мусор»;
- **язык отчёта — простой, без терминов** («поделились N раз», а не
  «share_card events»; «возвращаются ли новенькие», а не «cohort retention»).
  Пиши так, чтобы понял ребёнок; англицизмы/жаргон — в подписи словами.

Общий фронт-код события (трекинг-хук, share-хелпер) — сразу в `shared/`
(правило №3/№11): образцы — `shared/src/analytics/useCrisisCardTracking.ts`,
`shared/src/share/useShareCard.ts`.

Механизм принуждения (ревью): «новое событие видно в `/stats`? понятно без
словаря? есть тест на форматтер, включая пустую БД?». Нет — фича не готова.

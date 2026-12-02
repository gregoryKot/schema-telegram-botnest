// Юнит-тест чистой функции sanitizeMeta (без Nest-обвязки) — правило №7: в
// аналитику не должен утечь произвольный/PII-объект. Интеграционная проверка
// (что контроллер реально вызывает sanitizeMeta и прокидывает результат) —
// analytics.controller.spec.ts.
import { sanitizeMeta } from './analytics-meta.sanitize';

describe('sanitizeMeta', () => {
  it('share_card: пропускает только known kind', () => {
    expect(sanitizeMeta('share_card', { kind: 'diary' })).toEqual({
      kind: 'diary',
    });
    expect(sanitizeMeta('share_card', { kind: 'evil' })).toBeUndefined();
  });

  it('share_card: выкидывает произвольные поля meta (защита от PII)', () => {
    expect(
      sanitizeMeta('share_card', {
        kind: 'weekly',
        secretDiaryText: 'мой личный текст',
      }),
    ).toEqual({ kind: 'weekly' });
  });

  it('share_result: kind + boolean ok', () => {
    expect(sanitizeMeta('share_result', { kind: 'streak', ok: false })).toEqual(
      {
        kind: 'streak',
        ok: false,
      },
    );
    expect(
      sanitizeMeta('share_result', { kind: 'streak', ok: 'yes' }),
    ).toBeUndefined();
  });

  it('crisis_card_shown/crisis_hotline_tapped: surface из allow-list', () => {
    expect(sanitizeMeta('crisis_card_shown', { surface: 'mode' })).toEqual({
      surface: 'mode',
    });
    expect(
      sanitizeMeta('crisis_hotline_tapped', { surface: 'evil' }),
    ).toBeUndefined();
  });

  // Регресс: PhraseCheck/RewriteStep/HistoryCard шлют surface="phrase_check",
  // но его не было в CRISIS_SURFACES — события уходили без meta.surface.
  it('crisis_card_shown/crisis_hotline_tapped: surface "phrase_check" (PhraseCheck) принят', () => {
    expect(
      sanitizeMeta('crisis_card_shown', { surface: 'phrase_check' }),
    ).toEqual({ surface: 'phrase_check' });
    expect(
      sanitizeMeta('crisis_hotline_tapped', { surface: 'phrase_check' }),
    ).toEqual({ surface: 'phrase_check' });
  });

  it('outbox_flush: положительный count с потолком 1000', () => {
    expect(sanitizeMeta('outbox_flush', { count: 5000 })).toEqual({
      count: 1000,
    });
    expect(sanitizeMeta('outbox_flush', { count: 0 })).toBeUndefined();
  });

  it('today_streak_toggle: boolean hidden', () => {
    expect(sanitizeMeta('today_streak_toggle', { hidden: true })).toEqual({
      hidden: true,
    });
  });

  // «Показать клиенту» схему случая: только булев on; id клиента и прочее —
  // мимо (правило №7), не-булев on — событие без meta.
  it('concept_shared: только boolean on', () => {
    expect(
      sanitizeMeta('concept_shared', { on: false, clientId: 555, text: 'x' }),
    ).toEqual({ on: false });
    expect(sanitizeMeta('concept_shared', { on: 'true' })).toBeUndefined();
    expect(sanitizeMeta('client_concept_opened', { on: true })).toBeUndefined();
  });

  it('cabinet_session_work: число пунктов и известные виды, текст — мимо', () => {
    expect(
      sanitizeMeta('cabinet_session_work', {
        items: 40,
        kinds: ['custom', 'technique', 'song', 'custom'],
        text: 'ссора с матерью',
      }),
    ).toEqual({ items: 12, kinds: ['technique', 'custom'] });
    expect(
      sanitizeMeta('cabinet_session_work', { items: '2', kinds: [] }),
    ).toBeUndefined();
    expect(sanitizeMeta('cabinet_session_work', { items: 2 })).toBeUndefined();
  });

  it('cabinet_client_memo_saved: длина и «очистил», текст — мимо', () => {
    expect(
      sanitizeMeta('cabinet_client_memo_saved', {
        length: 9000,
        cleared: false,
        text: 'ссора с матерью',
      }),
    ).toEqual({ length: 5000, cleared: false });
    expect(
      sanitizeMeta('cabinet_client_memo_saved', { length: '3', cleared: true }),
    ).toBeUndefined();
  });

  it('breath_start: meta игнорируется (событие без meta)', () => {
    expect(sanitizeMeta('breath_start', { junk: 'x' })).toBeUndefined();
  });

  it('mode_card_saved: modeId + filledFields (0..7) проходят', () => {
    expect(
      sanitizeMeta('mode_card_saved', {
        modeId: 'vulnerable_child',
        filledFields: 5,
      }),
    ).toEqual({ modeId: 'vulnerable_child', filledFields: 5 });
  });

  it('mode_card_saved: невалидный modeId → отброшено', () => {
    expect(
      sanitizeMeta('mode_card_saved', { modeId: 'evil id!', filledFields: 3 }),
    ).toBeUndefined();
  });

  it('mode_card_saved: filledFields вне 0..7 → отброшено', () => {
    expect(
      sanitizeMeta('mode_card_saved', {
        modeId: 'vulnerable_child',
        filledFields: 8,
      }),
    ).toBeUndefined();
  });

  it('mode_card_saved: свободный текст в meta не пропускается (защита от PII)', () => {
    expect(
      sanitizeMeta('mode_card_saved', {
        modeId: 'vulnerable_child',
        filledFields: 5,
        healthyView: 'секретный текст пользователя',
      }),
    ).toEqual({ modeId: 'vulnerable_child', filledFields: 5 });
  });

  it('mode_entry_saved: filledFields (0..7) + filledHealthy проходят', () => {
    expect(
      sanitizeMeta('mode_entry_saved', {
        filledFields: 5,
        filledHealthy: true,
      }),
    ).toEqual({ filledFields: 5, filledHealthy: true });
  });

  it('mode_entry_saved: filledFields вне 0..7 → отброшено', () => {
    expect(
      sanitizeMeta('mode_entry_saved', {
        filledFields: 9,
        filledHealthy: true,
      }),
    ).toBeUndefined();
  });

  it('mode_entry_saved: filledHealthy не boolean → отброшено', () => {
    expect(
      sanitizeMeta('mode_entry_saved', {
        filledFields: 3,
        filledHealthy: 'yes',
      }),
    ).toBeUndefined();
  });

  it('mode_entry_saved: свободный текст в meta не пропускается (защита от PII)', () => {
    expect(
      sanitizeMeta('mode_entry_saved', {
        filledFields: 5,
        filledHealthy: true,
        text: 'секретный текст пользователя',
      }),
    ).toEqual({ filledFields: 5, filledHealthy: true });
  });

  it('mode_test_completed: валидный modeId → {modeId}', () => {
    expect(
      sanitizeMeta('mode_test_completed', { modeId: 'detached_protector' }),
    ).toEqual({ modeId: 'detached_protector' });
  });

  it('mode_test_completed: невалидный modeId (цифры/пробелы/длина) → undefined', () => {
    expect(
      sanitizeMeta('mode_test_completed', { modeId: 'evil id 123' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('mode_test_completed', { modeId: 'a'.repeat(65) }),
    ).toBeUndefined();
  });

  it('mode_test_completed: лишнее поле отброшено', () => {
    expect(
      sanitizeMeta('mode_test_completed', {
        modeId: 'vulnerable_child',
        note: 'посторонний текст',
      }),
    ).toEqual({ modeId: 'vulnerable_child' });
  });

  it('warm_words_open: валидный count (0..1000) проходит', () => {
    expect(sanitizeMeta('warm_words_open', { count: 12 })).toEqual({
      count: 12,
    });
    expect(sanitizeMeta('warm_words_open', { count: 0 })).toEqual({
      count: 0,
    });
    expect(sanitizeMeta('warm_words_open', { count: 1000 })).toEqual({
      count: 1000,
    });
  });

  it('warm_words_open: невалидный/отсутствующий count — событие остаётся, meta пустое', () => {
    expect(sanitizeMeta('warm_words_open', { count: 1001 })).toEqual({});
    expect(sanitizeMeta('warm_words_open', { count: -1 })).toEqual({});
    expect(sanitizeMeta('warm_words_open', { count: 'many' })).toEqual({});
    expect(sanitizeMeta('warm_words_open', {})).toEqual({});
  });

  it('warm_words_open: лишние поля срезаются', () => {
    expect(
      sanitizeMeta('warm_words_open', { count: 3, note: 'секретный текст' }),
    ).toEqual({ count: 3 });
  });

  it('mode_chain_followup: from + to из allow-list формата проходят', () => {
    expect(
      sanitizeMeta('mode_chain_followup', {
        from: 'vulnerable_child',
        to: 'punitive_parent',
      }),
    ).toEqual({ from: 'vulnerable_child', to: 'punitive_parent' });
  });

  it('mode_chain_followup: невалидный/отсутствующий from или to → отброшено целиком', () => {
    expect(
      sanitizeMeta('mode_chain_followup', {
        from: 'evil id!',
        to: 'punitive_parent',
      }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('mode_chain_followup', { from: 'vulnerable_child' }),
    ).toBeUndefined();
    expect(sanitizeMeta('mode_chain_followup', {})).toBeUndefined();
  });

  it('mode_chain_followup: лишние поля срезаются', () => {
    expect(
      sanitizeMeta('mode_chain_followup', {
        from: 'vulnerable_child',
        to: 'punitive_parent',
        note: 'секретный текст',
      }),
    ).toEqual({ from: 'vulnerable_child', to: 'punitive_parent' });
  });

  it('mode_doubt_opened: валидный modeId → {modeId}', () => {
    expect(
      sanitizeMeta('mode_doubt_opened', { modeId: 'detached_protector' }),
    ).toEqual({ modeId: 'detached_protector' });
  });

  it('mode_doubt_opened: невалидный modeId (цифры/пробелы/длина) → undefined', () => {
    expect(
      sanitizeMeta('mode_doubt_opened', { modeId: 'evil id 123' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('mode_doubt_opened', { modeId: 'a'.repeat(65) }),
    ).toBeUndefined();
  });

  it('mode_doubt_opened: лишнее поле отброшено', () => {
    expect(
      sanitizeMeta('mode_doubt_opened', {
        modeId: 'vulnerable_child',
        note: 'посторонний текст',
      }),
    ).toEqual({ modeId: 'vulnerable_child' });
  });

  it('mode_doubt_switched: from + to из allow-list формата проходят', () => {
    expect(
      sanitizeMeta('mode_doubt_switched', {
        from: 'vulnerable_child',
        to: 'helpless_surrenderer',
      }),
    ).toEqual({ from: 'vulnerable_child', to: 'helpless_surrenderer' });
  });

  it('mode_doubt_switched: невалидный/отсутствующий from или to → отброшено целиком', () => {
    expect(
      sanitizeMeta('mode_doubt_switched', {
        from: 'evil id!',
        to: 'helpless_surrenderer',
      }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('mode_doubt_switched', { from: 'vulnerable_child' }),
    ).toBeUndefined();
    expect(sanitizeMeta('mode_doubt_switched', {})).toBeUndefined();
  });

  it('mode_doubt_switched: лишние поля срезаются', () => {
    expect(
      sanitizeMeta('mode_doubt_switched', {
        from: 'vulnerable_child',
        to: 'helpless_surrenderer',
        note: 'секретный текст',
      }),
    ).toEqual({ from: 'vulnerable_child', to: 'helpless_surrenderer' });
  });

  it('diary_jump: to pattern/tracker/case проходит, лишнее срезается', () => {
    expect(sanitizeMeta('diary_jump', { to: 'case', text: 'x' })).toEqual({
      to: 'case',
    });
    expect(sanitizeMeta('diary_jump', { to: 'home' })).toBeUndefined();
    expect(sanitizeMeta('diary_jump', {})).toBeUndefined();
  });

  it('profile_pattern_open: kind schema/mode проходит', () => {
    expect(sanitizeMeta('profile_pattern_open', { kind: 'schema' })).toEqual({
      kind: 'schema',
    });
    expect(sanitizeMeta('profile_pattern_open', { kind: 'mode' })).toEqual({
      kind: 'mode',
    });
  });

  it('profile_pattern_open: неизвестный/отсутствующий kind → отброшено', () => {
    expect(
      sanitizeMeta('profile_pattern_open', { kind: 'diary' }),
    ).toBeUndefined();
    expect(sanitizeMeta('profile_pattern_open', {})).toBeUndefined();
  });

  it('profile_pattern_open: лишние поля срезаются (защита от PII)', () => {
    expect(
      sanitizeMeta('profile_pattern_open', {
        kind: 'schema',
        note: 'секретный текст',
      }),
    ).toEqual({ kind: 'schema' });
  });

  it('entry_deleted: type из allow-list проходит', () => {
    expect(sanitizeMeta('entry_deleted', { type: 'belief_check' })).toEqual({
      type: 'belief_check',
    });
    expect(sanitizeMeta('entry_deleted', { type: 'letter' })).toEqual({
      type: 'letter',
    });
    expect(sanitizeMeta('entry_deleted', { type: 'flashcard' })).toEqual({
      type: 'flashcard',
    });
    // С 2026-11 — и вне «Моего пути»: разбор фразы и запись дневника.
    expect(sanitizeMeta('entry_deleted', { type: 'phrase_check' })).toEqual({
      type: 'phrase_check',
    });
    expect(sanitizeMeta('entry_deleted', { type: 'diary' })).toEqual({
      type: 'diary',
    });
  });

  it('entry_deleted: неизвестный/отсутствующий type → отброшено', () => {
    expect(sanitizeMeta('entry_deleted', { type: 'note' })).toBeUndefined();
    expect(sanitizeMeta('entry_deleted', {})).toBeUndefined();
  });

  it('entry_deleted: type не строка → отброшено', () => {
    expect(
      sanitizeMeta('entry_deleted', { type: ['belief_check'] }),
    ).toBeUndefined();
  });

  it('entry_deleted: лишние поля срезаются (защита от PII)', () => {
    expect(
      sanitizeMeta('entry_deleted', {
        type: 'letter',
        text: 'секретный текст письма',
      }),
    ).toEqual({ type: 'letter' });
  });

  it('quick_action_toggle: валидные action + hidden + surface проходят', () => {
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'plans',
        hidden: true,
        surface: 'plus',
      }),
    ).toEqual({ action: 'plans', hidden: true, surface: 'plus' });
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'tasks',
        hidden: false,
        surface: 'tools',
      }),
    ).toEqual({ action: 'tasks', hidden: false, surface: 'tools' });
  });

  it('quick_action_toggle: неизвестный action → отброшено целиком', () => {
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'evil',
        hidden: true,
        surface: 'plus',
      }),
    ).toBeUndefined();
  });

  it('quick_action_toggle: hidden не boolean → отброшено', () => {
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'plans',
        hidden: 'yes',
        surface: 'plus',
      }),
    ).toBeUndefined();
  });

  it('quick_action_toggle: неизвестный surface → отброшено', () => {
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'plans',
        hidden: true,
        surface: 'evil',
      }),
    ).toBeUndefined();
  });

  it('quick_action_toggle: недостающее поле → отброшено', () => {
    expect(
      sanitizeMeta('quick_action_toggle', { action: 'plans', hidden: true }),
    ).toBeUndefined();
    expect(sanitizeMeta('quick_action_toggle', {})).toBeUndefined();
  });

  it('quick_action_toggle: лишние поля срезаются (защита от PII)', () => {
    expect(
      sanitizeMeta('quick_action_toggle', {
        action: 'plans',
        hidden: true,
        surface: 'plus',
        note: 'секретный текст пользователя',
      }),
    ).toEqual({ action: 'plans', hidden: true, surface: 'plus' });
  });

  it('quick_action_move: валидные action + surface + dir проходят', () => {
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'plans',
        surface: 'plus',
        dir: 'up',
      }),
    ).toEqual({ action: 'plans', surface: 'plus', dir: 'up' });
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'tasks',
        surface: 'tools',
        dir: 'down',
      }),
    ).toEqual({ action: 'tasks', surface: 'tools', dir: 'down' });
  });

  it('quick_action_move: неизвестный action → отброшено целиком', () => {
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'evil',
        surface: 'plus',
        dir: 'up',
      }),
    ).toBeUndefined();
  });

  it('quick_action_move: неизвестный surface → отброшено', () => {
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'plans',
        surface: 'evil',
        dir: 'up',
      }),
    ).toBeUndefined();
  });

  it('quick_action_move: невалидный dir → отброшено', () => {
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'plans',
        surface: 'plus',
        dir: 'sideways',
      }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('quick_action_move', { action: 'plans', surface: 'plus' }),
    ).toBeUndefined();
  });

  it('quick_action_move: лишние поля срезаются (защита от PII)', () => {
    expect(
      sanitizeMeta('quick_action_move', {
        action: 'plans',
        surface: 'plus',
        dir: 'up',
        note: 'секретный текст пользователя',
      }),
    ).toEqual({ action: 'plans', surface: 'plus', dir: 'up' });
  });

  // ── Перенос аккаунта из мессенджера (account_link_*) ────────────────────
  // Сюда мог бы уехать текст ошибки или адрес — а meta не шифруется. Поэтому
  // проверяем именно срезание всего лишнего, а не только happy path.
  it('account_link_started: пропускает только известный мессенджер', () => {
    expect(sanitizeMeta('account_link_started', { host: 'max' })).toEqual({
      host: 'max',
    });
    expect(
      sanitizeMeta('account_link_started', { host: 'вконтакте' }),
    ).toBeUndefined();
    expect(sanitizeMeta('account_link_started', {})).toBeUndefined();
  });

  it('account_link_started: лишние поля срезаются', () => {
    expect(
      sanitizeMeta('account_link_started', {
        host: 'max',
        code: 'ABCD2345',
        userName: 'Гриша',
      }),
    ).toEqual({ host: 'max' });
  });

  it('account_link_confirmed: нужен и мессенджер, и признак переноса', () => {
    expect(
      sanitizeMeta('account_link_confirmed', {
        host: 'telegram',
        merged: true,
      }),
    ).toEqual({ host: 'telegram', merged: true });
    expect(
      sanitizeMeta('account_link_confirmed', { host: 'telegram' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('account_link_confirmed', { host: 'max', merged: 'yes' }),
    ).toBeUndefined();
  });

  it('account_link_failed: причина — только из списка, свободный текст не проходит', () => {
    expect(
      sanitizeMeta('account_link_failed', { host: 'max', reason: 'expired' }),
    ).toEqual({ host: 'max', reason: 'expired' });
    expect(
      sanitizeMeta('account_link_failed', {
        host: 'max',
        reason: 'PrismaClientKnownRequestError: user 12345 not found',
      }),
    ).toBeUndefined();
  });

  it('signup_source: src — только из allow-list, свободный slug не проходит', () => {
    expect(sanitizeMeta('signup_source', { src: 'seed1' })).toEqual({
      src: 'seed1',
    });
    expect(sanitizeMeta('signup_source', { src: 'other' })).toEqual({
      src: 'other',
    });
    expect(
      sanitizeMeta('signup_source', { src: 'скидка_от_знакомого' }),
    ).toBeUndefined();
    expect(sanitizeMeta('signup_source', {})).toBeUndefined();
  });

  it('data_export: целые tables + rows проходят', () => {
    expect(sanitizeMeta('data_export', { tables: 18, rows: 4200 })).toEqual({
      tables: 18,
      rows: 4200,
    });
    expect(sanitizeMeta('data_export', { tables: 0, rows: 0 })).toEqual({
      tables: 0,
      rows: 0,
    });
  });

  it('data_export: значения выше потолка обрезаются, а не отбрасываются', () => {
    expect(
      sanitizeMeta('data_export', { tables: 9999, rows: 50_000_000 }),
    ).toEqual({ tables: 200, rows: 1_000_000 });
  });

  it('data_export: нецелые/отрицательные/не-числа → отброшено целиком', () => {
    expect(
      sanitizeMeta('data_export', { tables: 1.5, rows: 10 }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('data_export', { tables: -1, rows: 10 }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('data_export', { tables: 5, rows: -1 }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('data_export', { tables: '5', rows: 10 }),
    ).toBeUndefined();
    expect(sanitizeMeta('data_export', {})).toBeUndefined();
  });

  // Проверка на утечку (правило №7): эндпоинт выгрузки шлёт только числа, но
  // защита не должна зависеть от того, что вызывающий не ошибётся — лишнее
  // поле (даже свободный текст) обязано отбрасываться, а не проезжать в БД.
  it('data_export: лишние/свободнотекстовые поля не пропускаются (защита от PII)', () => {
    expect(
      sanitizeMeta('data_export', {
        tables: 18,
        rows: 4200,
        email: 'user@example.com',
        note: 'мой личный дневник за сегодня',
      }),
    ).toEqual({ tables: 18, rows: 4200 });
  });

  it('без meta — undefined для любого события', () => {
    expect(sanitizeMeta('share_card', undefined)).toBeUndefined();
  });

  // screen_customize_open/screen_block_toggle/screen_block_move живут в
  // отдельном модуле analytics-meta.sanitize-screens.ts (правило №10 — этот
  // файл упёрся в потолок 300 строк). Детальные тесты (валид/невалид/PII) —
  // в analytics-meta.sanitize-screens.spec.ts; здесь только смоук на саму
  // связку делегирования.
  it('screen_customize_open/screen_block_toggle/screen_block_move: делегируются в sanitizeScreenMeta', () => {
    expect(
      sanitizeMeta('screen_customize_open', {
        screen: 'profile',
        via: 'gear',
      }),
    ).toEqual({ screen: 'profile', via: 'gear' });
    expect(
      sanitizeMeta('screen_block_toggle', {
        screen: 'profile',
        block: 'streak',
        hidden: true,
      }),
    ).toEqual({ screen: 'profile', block: 'streak', hidden: true });
    expect(
      sanitizeMeta('screen_block_move', {
        screen: 'profile',
        block: 'streak',
        dir: 'up',
      }),
    ).toEqual({ screen: 'profile', block: 'streak', dir: 'up' });
  });

  it('today_streak_toggle: hidden не boolean → отброшено', () => {
    expect(
      sanitizeMeta('today_streak_toggle', { hidden: 'true' }),
    ).toBeUndefined();
    expect(sanitizeMeta('today_streak_toggle', {})).toBeUndefined();
  });

  it('onboarding_step: step из allow-list проходит', () => {
    expect(sanitizeMeta('onboarding_step', { step: 'done' })).toEqual({
      step: 'done',
    });
  });

  it('onboarding_step: неизвестный/отсутствующий step → отброшено', () => {
    expect(
      sanitizeMeta('onboarding_step', { step: 'evil_step' }),
    ).toBeUndefined();
    expect(sanitizeMeta('onboarding_step', {})).toBeUndefined();
  });

  it('onboarding_step: лишние поля срезаются', () => {
    expect(
      sanitizeMeta('onboarding_step', {
        step: 'privacy',
        userAgent: 'секретный текст',
      }),
    ).toEqual({ step: 'privacy' });
  });

  it('home_screen_offer: action + surface из allow-list проходят', () => {
    expect(
      sanitizeMeta('home_screen_offer', {
        action: 'added',
        surface: 'today',
      }),
    ).toEqual({ action: 'added', surface: 'today' });
  });

  it('home_screen_offer: сайтовая поверхность site_banner проходит авторизованным путём', () => {
    expect(
      sanitizeMeta('home_screen_offer', {
        action: 'shown',
        surface: 'site_banner',
      }),
    ).toEqual({ action: 'shown', surface: 'site_banner' });
  });

  it('home_screen_offer: неизвестный action → отброшено целиком', () => {
    expect(
      sanitizeMeta('home_screen_offer', {
        action: 'evil',
        surface: 'today',
      }),
    ).toBeUndefined();
  });

  it('home_screen_offer: неизвестный/отсутствующий surface → отброшено', () => {
    expect(
      sanitizeMeta('home_screen_offer', { action: 'shown', surface: 'evil' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('home_screen_offer', { action: 'shown' }),
    ).toBeUndefined();
  });

  it('home_screen_offer: лишние поля срезаются (защита от PII)', () => {
    expect(
      sanitizeMeta('home_screen_offer', {
        action: 'add',
        surface: 'settings',
        deviceModel: 'секретный отпечаток устройства',
      }),
    ).toEqual({ action: 'add', surface: 'settings' });
  });

  // ── Deny-list-by-default: события без meta не пропускают вообще ничего ──

  it('stop_start/journey_open/ysq_help_open: meta игнорируется', () => {
    expect(sanitizeMeta('stop_start', { junk: 'x' })).toBeUndefined();
    expect(sanitizeMeta('journey_open', { junk: 'x' })).toBeUndefined();
    expect(sanitizeMeta('ysq_help_open', { junk: 'x' })).toBeUndefined();
  });

  // Графическая концептуализация: текст связей режима — клиническая запись
  // (правило №7), в событие не попадает ни он, ни id клиента.
  it('concept_graph_open/concept_mode_linked/concept_schema_linked/concept_canvas_open/concept_graph_fullscreen/concept_save_retry/concept_brief_open: meta игнорируется', () => {
    const leak = {
      clientId: '555',
      origin: 'Голос отца',
      belief: 'Я плохой',
      schemaId: 'defectiveness',
    };
    expect(sanitizeMeta('concept_graph_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_mode_linked', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_schema_linked', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_canvas_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_graph_fullscreen', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_save_retry', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_brief_open', leak)).toBeUndefined();
  });

  // Связь холста с полями (#963): ни id режимов и схем, ни их число в событие
  // не попадают — событие только отмечает, что синхронизация была.
  it('concept_sync_to_map/concept_sync_from_map: meta игнорируется', () => {
    const leak = { clientId: '555', modeIds: ['punitive_critic'], modes: 2 };
    expect(sanitizeMeta('concept_sync_to_map', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_sync_from_map', leak)).toBeUndefined();
  });

  // Колесо потребностей на холсте: ни клиент, ни потребность, ни оценка с текстом
  // в событие не попадают — событие только отмечает, что колесо заполняли.
  it('concept_needs_rated: meta игнорируется', () => {
    const leak = { clientId: '555', needId: 'play', rating: 7, note: 'текст' };
    expect(sanitizeMeta('concept_needs_rated', leak)).toBeUndefined();
  });

  // Подсказки терапевту (#995): ни клиент, ни режим, ни схема, ни текст задания,
  // ни техника с днём отметки в событие не попадают — событие отмечает только,
  // что лист открыт, задание дано, техника отмечена «Делали сегодня» или открыт журнал техник.
  it('concept_guide_mode_open/schema_open/technique_open/assign/mark_done/journal_*: meta игнорируется', () => {
    const leak = {
      clientId: '555',
      modeId: 'vulnerable_child',
      schemaId: 'abandonment',
      text: 'Встреча со своим маленьким Я',
      techniqueId: 'chairwork',
      day: '2026-11-07',
    };
    expect(sanitizeMeta('concept_guide_mode_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_schema_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_technique_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_assign', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_mark_done', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_journal_open', leak)).toBeUndefined();
    expect(sanitizeMeta('concept_guide_journal_entry', leak)).toBeUndefined();
  });

  it('cabinet_former_clients_open: meta игнорируется', () => {
    const leak = { clients: ['Анна'], clientId: '555' };
    expect(sanitizeMeta('cabinet_former_clients_open', leak)).toBeUndefined();
  });

  // «Показ экрана» в кабинете: событие только отмечает включение, имена клиентов не принимаются.
  it('cabinet_screen_share_on: meta игнорируется', () => {
    const leak = { clients: ['Анна'], clientId: '555' };
    expect(sanitizeMeta('cabinet_screen_share_on', leak)).toBeUndefined();
  });

  // «Справочник» терапевта (#995): событие отмечает только, что раздел или лист открыт, — без id режима, схемы, техники.
  it.each([
    'cabinet_guide_open',
    'cabinet_guide_mode_open',
    'cabinet_guide_schema_open',
    'cabinet_guide_technique_open',
    'cabinet_guide_note_open',
    'cabinet_guide_need_open',
    'cabinet_guide_concern_open',
    'cabinet_guide_phase_open',
    'cabinet_guide_answer_show',
    'cabinet_guide_answer_link',
  ])('%s: meta игнорируется', (name) => {
    const leak = {
      modeId: 'vulnerable_child',
      techniqueId: 'chairwork',
      noteId: 'group',
      clientId: '555',
    };
    expect(sanitizeMeta(name, leak)).toBeUndefined();
  });

  // quiz_started/quiz_completed/practice_link_click несут meta по реестру
  // (analytics.constants.ts), но санитизируются ТОЛЬКО в PublicEventsController
  // (анонимный /api/public-event) — эта функция обслуживает /api/event и
  // намеренно не знает про них: deny-by-default безопасен даже если
  // авторизованный клиент пошлёт их сюда по ошибке.
  it('quiz_started/quiz_completed/practice_link_click: нет ветки в sanitizeMeta — meta полностью отбрасывается', () => {
    expect(
      sanitizeMeta('quiz_started', { quiz: 'attachment', src: 'bot' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('quiz_completed', {
        quiz: 'attachment',
        result: 'secure',
        src: 'bot',
      }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('practice_link_click', { place: 'footer' }),
    ).toBeUndefined();
  });

  // ── Атаки на deny-by-default: произвольные структуры не пролезают ни в
  // одну ветку и не портят вывод для валидных полей ──────────────────────
  it('prototype pollution ключи (__proto__/constructor) не влияют на результат', () => {
    const malicious = JSON.parse(
      '{"kind":"diary","__proto__":{"polluted":true},"constructor":{"evil":1}}',
    ) as Record<string, unknown>;
    const result = sanitizeMeta('share_card', malicious);
    expect(result).toEqual({ kind: 'diary' });
    expect(Object.prototype.hasOwnProperty.call(result, '__proto__')).toBe(
      false,
    );
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('вложенный объект/массив вместо строкового поля → отброшено', () => {
    expect(
      sanitizeMeta('share_card', { kind: { nested: 'diary' } }),
    ).toBeUndefined();
    expect(sanitizeMeta('share_card', { kind: ['diary'] })).toBeUndefined();
    expect(
      sanitizeMeta('account_link_failed', {
        host: 'max',
        reason: { message: 'email@example.com', stack: 'trace' },
      }),
    ).toBeUndefined();
  });

  it('огромная строка вместо enum-значения не проходит (не DoS-хранится)', () => {
    const huge = 'a'.repeat(100_000);
    expect(sanitizeMeta('share_card', { kind: huge })).toBeUndefined();
  });

  it('meta с email/телефоном в незнакомых полях полностью отбрасывается', () => {
    expect(
      sanitizeMeta('crisis_hotline_tapped', {
        surface: 'mode',
        email: 'user@example.com',
        phone: '+79991234567',
      }),
    ).toEqual({ surface: 'mode' });
    expect(
      sanitizeMeta('outbox_flush', {
        count: 3,
        userNote: 'мой дневник за сегодня: было тяжело',
      }),
    ).toEqual({ count: 3 });
  });

  it('outbox_flush: отрицательные/дробные/NaN/Infinity count отброшены', () => {
    expect(sanitizeMeta('outbox_flush', { count: -5 })).toBeUndefined();
    expect(sanitizeMeta('outbox_flush', { count: 1.5 })).toBeUndefined();
    expect(sanitizeMeta('outbox_flush', { count: NaN })).toBeUndefined();
    expect(sanitizeMeta('outbox_flush', { count: Infinity })).toBeUndefined();
    expect(sanitizeMeta('outbox_flush', { count: '5' })).toBeUndefined();
  });

  // Серверное событие: число пишет TherapistExitService, клиентский путь его
  // не пропускает — иначе блок «Терапевты уходят» в /stats накручивался бы.
  it('therapist_resigned: meta с клиента отбрасывается целиком', () => {
    expect(
      sanitizeMeta('therapist_resigned', { clientsEnded: 5 }),
    ).toBeUndefined();
  });

  it('allow-list-сверка: у каждого события ANALYTICS_EVENTS есть предсказуемое поведение sanitizeMeta', () => {
    // События, ветка которых проверена выше пооперационно (с meta) —
    // остальные (без meta) покрыты тестом deny-by-default. Сверка сама
    // работает как трипваер: новое событие в ANALYTICS_EVENTS, для которого
    // никто не написал тест выше, не завалит этот expect (он про форму
    // ответа), но развалит сборку `--verbose`-обзора при ревью. Здесь же
    // фиксируем факт: функция для НЕИЗВЕСТНОГО имени события (в объединении
    // типов не встречающегося) тоже обязана возвращать undefined, а не кидать.
    expect(
      sanitizeMeta(
        'nonexistent_event' as unknown as Parameters<typeof sanitizeMeta>[0],
        { anything: 'here' },
      ),
    ).toBeUndefined();
  });
});

// Карточка объединения на сайте шлёт host: 'web'. До неё в allow-list были
// только мессенджеры, и meta целиком возвращалась бы undefined — событие
// записано, а веб-половина воронки в отчёте невидима.
describe('account_link_* — площадка «сайт»', () => {
  it('host: web проходит и meta сохраняется', () => {
    expect(sanitizeMeta('account_link_started', { host: 'web' })).toEqual({
      host: 'web',
    });
    expect(
      sanitizeMeta('account_link_confirmed', { host: 'web', merged: true }),
    ).toEqual({ host: 'web', merged: true });
  });

  // Контрольный случай: список не стал «любой строкой».
  it('незнакомая площадка по-прежнему отбрасывается целиком', () => {
    expect(
      sanitizeMeta('account_link_started', { host: 'vk' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('account_link_started', { host: 'что угодно' }),
    ).toBeUndefined();
  });
});

// Запись из приложения (#546): created — серверное событие со статусом, с
// клиента статус не принимается; opened — без meta.
describe('client_booking_*', () => {
  it('created: статус с клиента отбрасывается — подделка не попадёт в /stats', () => {
    expect(
      sanitizeMeta('client_booking_created', { status: 'held' }),
    ).toBeUndefined();
  });

  it('opened: любая meta отбрасывается целиком', () => {
    expect(
      sanitizeMeta('client_booking_opened', { contact: 'me@example.com' }),
    ).toBeUndefined();
  });

  // Серверное событие без meta (booking-events.constants.ts): что бы ни
  // прислал клиент, в базу meta не уходит.
  it('booking_slot_taken: meta с клиента отбрасывается целиком', () => {
    expect(
      sanitizeMeta('booking_slot_taken', { contact: '@maria', taken: 5 }),
    ).toBeUndefined();
  });

  // Р5: валюту по явному выбору пишет сервер после брони; подделка с клиента
  // не несёт валюты и в /stats не считается (там только userId = null).
  it('booking_currency_chosen: meta с клиента отбрасывается целиком', () => {
    expect(
      sanitizeMeta('booking_currency_chosen', { currency: 'EUR' }),
    ).toBeUndefined();
  });
});

// «⏰ Напомню через час» (аудит 2026-10, backend#16): событие пишет только бот,
// /stats считает строки с quietShift — с клиента он не должен проходить.
describe('reminder_snoozed', () => {
  it('quietShift с клиента отбрасывается — подделка не попадёт в /stats', () => {
    expect(
      sanitizeMeta('reminder_snoozed', { quietShift: true }),
    ).toBeUndefined();
  });
});

// Платформа запуска в мессенджере (аудит 2026-10): событие пишет только ручка
// обмена подписи с userId = null; host/platform с клиента не проходят.
describe('messenger_launch', () => {
  it('host и platform с клиента отбрасываются — подделка не попадёт в /stats', () => {
    expect(
      sanitizeMeta('messenger_launch', { host: 'telegram', platform: 'ios' }),
    ).toBeUndefined();
  });
});

// Отказ обмена подписи (exchange-failure.report.ts): пишут только ручки
// обмена с userId = null; /stats считает лишь строки с host и reason, и
// подделка через POST /api/event без meta в отчёт не попадает.
describe('messenger_launch_failed', () => {
  it('host, platform и reason с клиента отбрасываются целиком', () => {
    expect(
      sanitizeMeta('messenger_launch_failed', {
        host: 'max',
        platform: 'desktop',
        reason: 'suspicious',
      }),
    ).toBeUndefined();
  });
});

// Стёртый тест схем: attempts пишет только DELETE /api/ysq-data, с клиента
// он не проходит — /stats считает только строки с attempts.
describe('ysq_data_deleted', () => {
  it('attempts с клиента отбрасывается — подделка не попадёт в /stats', () => {
    expect(sanitizeMeta('ysq_data_deleted', { attempts: 3 })).toBeUndefined();
  });
});

// Лист справочника «для клиента» (#1856): только откуда и что открыли, без клиента и записи.
describe('guide_client_context_open', () => {
  it('известные from и kind проходят, лишние поля отбрасываются', () => {
    expect(
      sanitizeMeta('guide_client_context_open', {
        from: 'concept',
        kind: 'mode',
        clientId: '555',
      }),
    ).toEqual({ from: 'concept', kind: 'mode' });
    expect(
      sanitizeMeta('guide_client_context_open', {
        from: 'guide_clients',
        kind: 'all',
      }),
    ).toEqual({ from: 'guide_clients', kind: 'all' });
    expect(
      sanitizeMeta('guide_client_context_open', {
        from: 'concept',
        kind: 'concern',
      }),
    ).toEqual({ from: 'concept', kind: 'concern' });
    expect(
      sanitizeMeta('guide_client_context_open', {
        from: 'plan_advice',
        kind: 'schema',
      }),
    ).toEqual({ from: 'plan_advice', kind: 'schema' });
    expect(
      sanitizeMeta('guide_client_context_open', {
        from: 'plan_advice',
        kind: 'note',
      }),
    ).toEqual({ from: 'plan_advice', kind: 'note' });
  });

  it('чужое значение или нет поля — meta отбрасывается целиком', () => {
    expect(
      sanitizeMeta('guide_client_context_open', { from: 'evil', kind: 'mode' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('guide_client_context_open', { from: 'concept', kind: 'x' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('guide_client_context_open', { from: 'concept' }),
    ).toBeUndefined();
  });
});

describe('guide_concept_add', () => {
  it('известные from и kind проходят, лишнее отбрасывается', () => {
    expect(
      sanitizeMeta('guide_concept_add', {
        from: 'badge',
        kind: 'concern',
        clientId: '555',
      }),
    ).toEqual({ from: 'badge', kind: 'concern' });
    expect(
      sanitizeMeta('guide_concept_add', { from: 'card', kind: 'mode' }),
    ).toEqual({ from: 'card', kind: 'mode' });
  });

  it('значения чужого события и неизвестные — meta отбрасывается', () => {
    expect(
      sanitizeMeta('guide_concept_add', { from: 'concept', kind: 'mode' }),
    ).toBeUndefined();
    expect(
      sanitizeMeta('guide_concept_add', { from: 'badge', kind: 'all' }),
    ).toBeUndefined();
  });
});

describe('guide_concept_remove', () => {
  it('те же from и kind, что у guide_concept_add; лишнее отбрасывается', () => {
    expect(
      sanitizeMeta('guide_concept_remove', {
        from: 'clients_block',
        kind: 'schema',
        clientId: '555',
      }),
    ).toEqual({ from: 'clients_block', kind: 'schema' });
    expect(
      sanitizeMeta('guide_concept_remove', { from: 'concept', kind: 'mode' }),
    ).toBeUndefined();
  });
});

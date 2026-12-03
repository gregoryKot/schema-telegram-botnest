// Анонимный приём событий мини-тестов: пишем только известные события с
// валидной meta по реестру тестов, src клиента игнорируем, userId = null.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PublicEventsController } from './public-events.controller';
import { PublicEventDto } from './dto/public-event.dto';
import type { AnalyticsService } from '../analytics/analytics.service';

describe('PublicEventDto', () => {
  const errorsFor = async (body: Record<string, unknown>) => {
    const errs = await validate(plainToInstance(PublicEventDto, body), {
      whitelist: true,
    });
    return errs.map((e) => e.property);
  };

  it('quiz_started / quiz_completed / practice_link_click / home_screen_offer проходят', async () => {
    await expect(
      errorsFor({ name: 'quiz_started', meta: { quiz: 'drives' } }),
    ).resolves.toEqual([]);
    await expect(errorsFor({ name: 'quiz_completed' })).resolves.toEqual([]);
    await expect(
      errorsFor({ name: 'practice_link_click', meta: { place: 'author' } }),
    ).resolves.toEqual([]);
    await expect(
      errorsFor({
        name: 'home_screen_offer',
        meta: { action: 'add', surface: 'site_landing' },
      }),
    ).resolves.toEqual([]);
  });

  it('повтор файла сборки (asset_recovered) проходит DTO — скрипт работает до входа', async () => {
    await expect(
      errorsFor({
        name: 'asset_recovered',
        meta: { kind: 'css', attempts: 1 },
      }),
    ).resolves.toEqual([]);
  });

  it('кризисная карточка записи (crisis_card_shown / crisis_hotline_tapped) проходит DTO', async () => {
    for (const name of ['crisis_card_shown', 'crisis_hotline_tapped']) {
      await expect(
        errorsFor({ name, meta: { surface: 'booking' } }),
      ).resolves.toEqual([]);
    }
  });

  it('события игры проходят — она вообще не авторизует пользователя', async () => {
    await expect(
      errorsFor({ name: 'game_open', meta: { src: 'site' } }),
    ).resolves.toEqual([]);
    await expect(
      errorsFor({ name: 'game_chapter_start', meta: { chapter: 'chapter1' } }),
    ).resolves.toEqual([]);
  });

  it("НЕ-публичные события allow-list'а отклоняются (только срез тестов)", async () => {
    await expect(errorsFor({ name: 'share_card' })).resolves.toContain('name');
    await expect(errorsFor({ name: 'journey_open' })).resolves.toContain(
      'name',
    );
  });

  it('мусорное имя и meta-не-объект отклоняются', async () => {
    await expect(errorsFor({ name: 'hack' })).resolves.toContain('name');
    await expect(
      errorsFor({ name: 'quiz_started', meta: 'oops' }),
    ).resolves.toContain('meta');
  });
});

describe('PublicEventsController', () => {
  let track: jest.Mock;
  let controller: PublicEventsController;

  beforeEach(() => {
    track = jest.fn().mockResolvedValue(undefined);
    controller = new PublicEventsController({
      track,
    } as unknown as AnalyticsService);
  });

  it('quiz_started пишется анонимно (userId = null) с src=web', async () => {
    await controller.track({
      name: 'quiz_started',
      meta: { quiz: 'critic' },
    });
    expect(track).toHaveBeenCalledWith(null, 'quiz_started', {
      quiz: 'critic',
      src: 'web',
    });
  });

  it('quiz_completed требует result из реестра этого теста', async () => {
    await controller.track({
      name: 'quiz_completed',
      meta: { quiz: 'battery', result: 'play' },
    });
    expect(track).toHaveBeenCalledWith(null, 'quiz_completed', {
      quiz: 'battery',
      result: 'play',
      src: 'web',
    });
  });

  it('src от клиента и лишние поля не проходят — src всегда web', async () => {
    await controller.track({
      name: 'quiz_started',
      meta: { quiz: 'drives', src: 'bot', userId: 42, note: 'PII' },
    });
    expect(track).toHaveBeenCalledWith(null, 'quiz_started', {
      quiz: 'drives',
      src: 'web',
    });
  });

  it('невалидная meta молча дропается, но ответ ok (не оракул)', async () => {
    const cases: Array<Record<string, unknown> | undefined> = [
      undefined,
      {},
      { quiz: 'nosuch' },
      { quiz: 'drives' }, // completed без result
      { quiz: 'drives', result: 'play' }, // result чужого теста
      { quiz: 'drives', result: 'x' },
    ];
    for (const meta of cases) {
      await expect(
        controller.track({ name: 'quiz_completed', meta }),
      ).resolves.toEqual({ ok: true });
    }
    expect(track).not.toHaveBeenCalled();
  });

  it('practice_link_click пишется анонимно с местом клика из allow-list', async () => {
    for (const place of ['author', 'footer', 'faq', 'quiz']) {
      await controller.track({ name: 'practice_link_click', meta: { place } });
      expect(track).toHaveBeenLastCalledWith(null, 'practice_link_click', {
        place,
      });
    }
  });

  it('links_page_click пишется анонимно, неизвестная кнопка молча дропается', async () => {
    await controller.track({
      name: 'links_page_click',
      meta: { target: 'booking', from: 'telegram', extra: 'x' },
    });
    expect(track).toHaveBeenCalledWith(null, 'links_page_click', {
      target: 'booking',
      from: 'telegram',
    });
    track.mockClear();
    await expect(
      controller.track({
        name: 'links_page_click',
        meta: { target: 'nope', from: 'telegram' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('login_confirm_*: анонимно, только via/outcome, чужое молча дропается', async () => {
    await controller.track({
      name: 'login_confirm_open',
      meta: { via: 'manual', code: 'ABCD-1234' },
    });
    expect(track).toHaveBeenCalledWith(null, 'login_confirm_open', {
      via: 'manual',
    });
    await controller.track({
      name: 'login_confirm_result',
      meta: { outcome: 'notfound', device: 'x' },
    });
    expect(track).toHaveBeenCalledWith(null, 'login_confirm_result', {
      outcome: 'notfound',
    });
    track.mockClear();
    await controller.track({
      name: 'login_confirm_result',
      meta: { outcome: 'x' },
    });
    await controller.track({ name: 'login_confirm_open' });
    expect(track).not.toHaveBeenCalled();
  });

  it('practice_link_click: лишние поля отрезаются, остаётся только place', async () => {
    await controller.track({
      name: 'practice_link_click',
      meta: { place: 'faq', userId: 7, note: 'PII' },
    });
    expect(track).toHaveBeenCalledWith(null, 'practice_link_click', {
      place: 'faq',
    });
  });

  it('practice_link_click с неизвестным place молча дропается (ответ ok)', async () => {
    const cases: Array<Record<string, unknown> | undefined> = [
      undefined,
      {},
      { place: 'hack' },
      { place: 42 },
    ];
    for (const meta of cases) {
      await expect(
        controller.track({ name: 'practice_link_click', meta }),
      ).resolves.toEqual({ ok: true });
    }
    expect(track).not.toHaveBeenCalled();
  });

  // Инцидент-класс frontends#5 (аудит 2026-10): форма записи на визитке не
  // показывала карточку телефона доверия, а событие показа ушло бы на
  // POST /api/event с 401 — посетитель не вошёл. Анонимный путь принимает
  // события карточки, но только с поверхности формы записи.
  it.each(['crisis_card_shown', 'crisis_hotline_tapped'] as const)(
    '%s с surface=booking пишется анонимно (userId = null)',
    async (name) => {
      await controller.track({ name, meta: { surface: 'booking' } });
      expect(track).toHaveBeenCalledWith(null, name, { surface: 'booking' });
    },
  );

  it.each([
    ['авторизованная поверхность', { surface: 'note' }],
    ['мусорная поверхность', { surface: 'x' }],
    ['не строка', { surface: 7 }],
    ['без surface', {}],
    ['без meta', undefined],
  ])('crisis_card_shown: %s — дропается', async (_label, meta) => {
    await expect(
      controller.track({ name: 'crisis_card_shown', meta }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('лишние поля meta (в т.ч. текст) не доезжают до БД', async () => {
    await controller.track({
      name: 'crisis_hotline_tapped',
      meta: { surface: 'booking', text: 'не хочу жить', userId: 5 },
    });
    expect(track).toHaveBeenCalledWith(null, 'crisis_hotline_tapped', {
      surface: 'booking',
    });
  });

  it('home_screen_offer с лендинга пишется анонимно (surface site_landing)', async () => {
    await controller.track({
      name: 'home_screen_offer',
      meta: { action: 'add', surface: 'site_landing' },
    });
    expect(track).toHaveBeenCalledWith(null, 'home_screen_offer', {
      action: 'add',
      surface: 'site_landing',
    });
  });

  it('home_screen_offer с валидным action, но не-лендинговой surface — дропается', async () => {
    await expect(
      controller.track({
        name: 'home_screen_offer',
        meta: { action: 'shown', surface: 'today' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('home_screen_offer: added с site_landing проходит', async () => {
    await controller.track({
      name: 'home_screen_offer',
      meta: { action: 'added', surface: 'site_landing' },
    });
    expect(track).toHaveBeenCalledWith(null, 'home_screen_offer', {
      action: 'added',
      surface: 'site_landing',
    });
  });

  it("home_screen_offer: 'later'/'never' дропаются на обеих публичных поверхностях — аноним не пишет отказы", async () => {
    for (const action of ['later', 'never']) {
      for (const surface of ['site_landing', 'site_install']) {
        await expect(
          controller.track({
            name: 'home_screen_offer',
            meta: { action, surface },
          }),
        ).resolves.toEqual({ ok: true });
      }
    }
    expect(track).not.toHaveBeenCalled();
  });

  it.each(['shown', 'add', 'added', 'handoff_ok', 'handoff_failed'])(
    'home_screen_offer: страница установки (site_install) принимает %s',
    async (action) => {
      await controller.track({
        name: 'home_screen_offer',
        meta: { action, surface: 'site_install' },
      });
      expect(track).toHaveBeenCalledWith(null, 'home_screen_offer', {
        action,
        surface: 'site_install',
      });
    },
  );

  it('home_screen_offer: handoff_ok с авторизованной поверхности (today) — дроп, ответ ok', async () => {
    await expect(
      controller.track({
        name: 'home_screen_offer',
        meta: { action: 'handoff_ok', surface: 'today' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('home_screen_offer с мусорным action молча дропается', async () => {
    await expect(
      controller.track({
        name: 'home_screen_offer',
        meta: { action: 'bogus', surface: 'site_landing' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('game_open пишется анонимно с известным src', async () => {
    await controller.track({ name: 'game_open', meta: { src: 'site' } });
    expect(track).toHaveBeenCalledWith(null, 'game_open', { src: 'site' });
  });

  it('game_open с незнакомым src сворачивается в other, а не дропается', async () => {
    await controller.track({ name: 'game_open', meta: { src: 'вк' } });
    expect(track).toHaveBeenCalledWith(null, 'game_open', { src: 'other' });
  });

  it('game_open без meta тоже пишется с src=other', async () => {
    await controller.track({ name: 'game_open' });
    expect(track).toHaveBeenCalledWith(null, 'game_open', { src: 'other' });
  });

  it('game_chapter_done: PII и чужой userId отрезаются, остаётся только chapter', async () => {
    await controller.track({
      name: 'game_chapter_done',
      meta: { chapter: 'chapter2', userId: 7, note: 'PII' },
    });
    expect(track).toHaveBeenCalledWith(null, 'game_chapter_done', {
      chapter: 'chapter2',
    });
  });

  it('game_chapter_start с неизвестной главой не пишется, но ответ ok', async () => {
    await expect(
      controller.track({
        name: 'game_chapter_start',
        meta: { chapter: 'chapter9' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('game_cta_click: известное место пишется, незнакомое — нет', async () => {
    await controller.track({
      name: 'game_cta_click',
      meta: { from: 'act1' },
    });
    expect(track).toHaveBeenCalledWith(null, 'game_cta_click', {
      from: 'act1',
    });

    track.mockClear();
    await expect(
      controller.track({ name: 'game_cta_click', meta: { from: 'nowhere' } }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });

  it('game_app_arrive пишется с пустой meta вне зависимости от присланных полей', async () => {
    await controller.track({
      name: 'game_app_arrive',
      meta: { anything: 'x' },
    });
    expect(track).toHaveBeenCalledWith(null, 'game_app_arrive', {});
  });

  // Инцидент 2026-11-04 (#928): сработавший повтор asset-recovery.js.
  it('asset_recovered пишется анонимно: только kind и attempts', async () => {
    await controller.track({
      name: 'asset_recovered',
      meta: { kind: 'js', attempts: 2, path: '/assets/index-x.js' },
    });
    expect(track).toHaveBeenCalledWith(null, 'asset_recovered', {
      kind: 'js',
      attempts: 2,
    });
  });

  it.each([
    { kind: 'img', attempts: 1 },
    { kind: 'css', attempts: 0 },
    { kind: 'css', attempts: 11 },
    { kind: 'css', attempts: 1.5 },
    { kind: 'css' },
  ])('asset_recovered с meta %p молча дропается', async (meta) => {
    await expect(
      controller.track({ name: 'asset_recovered', meta }),
    ).resolves.toEqual({ ok: true });
    expect(track).not.toHaveBeenCalled();
  });
});

import {
  classifyClientErrorSide,
  sideLabel,
  THEIRS_CAUSES,
  type ClientErrorSideInput,
} from './client-error-side';

const side = (message: string, extra: Partial<ClientErrorSideInput> = {}) =>
  classifyClientErrorSide({
    section: 'cabinet',
    message,
    hasStack: false,
    ...extra,
  });

describe('classifyClientErrorSide: не наша сторона — не будит', () => {
  it.each([
    ['client task digests load failed: network', 'network'],
    ['appshell: оценки нового дня не загрузились [network]', 'network'],
    ['retry failed: Failed to fetch', 'network'],
    ['booking submit failed: Load failed', 'network'],
    [
      'retry failed: NetworkError when attempting to fetch resource.',
      'network',
    ],
    ['вход не удался: хост=web, подпись есть, Нет связи с сервером', 'network'],
    ['account load failed: timeout', 'timeout'],
    ['retry failed: AbortError', 'timeout'],
    [
      'Failed to fetch dynamically imported module: /assets/x.js',
      'stale_chunk',
    ],
    ['Importing a module script failed.', 'stale_chunk'],
  ])('%s → %s', (message, cause) => {
    expect(side(message)).toEqual({ ours: false, cause });
    // №4: у каждой «не нашей» причины есть строка в /stats.
    expect(THEIRS_CAUSES).toContain(cause);
  });

  it.each([401, 403, 404, 409, 410, 413, 429])(
    'HTTP %d — сторона пользователя',
    (code) => {
      expect(side(`my concept load failed: HTTP ${code}`)).toEqual({
        ours: false,
        cause: 'http4xx',
        status: code,
      });
    },
  );

  it.each([
    ['email_link_expired', 'auth_user'],
    ['email_network', 'network'],
    ['vk_failed', 'server_reported'],
    ['http_429', 'http4xx'],
  ])('экран входа: %s → %s', (code, cause) => {
    const r = side(`вход не удался: хост=web, подпись есть, ${code}`, {
      section: 'auth',
    });
    expect(r.ours).toBe(false);
    expect(r.cause).toBe(cause);
    expect(THEIRS_CAUSES).toContain(r.cause);
  });
});

describe('classifyClientErrorSide: наша сторона — будит', () => {
  it.each([500, 502, 503])('HTTP %d', (code) => {
    expect(side(`subscription load failed: HTTP ${code}`)).toEqual({
      ours: true,
      cause: 'http5xx',
      status: code,
    });
  });

  it.each([400, 405, 415, 422])(
    'HTTP %d — наш клиент и сервер разошлись',
    (code) => {
      expect(side(`merge preview failed: HTTP ${code}`).ours).toBe(true);
    },
  );

  it('«Ошибка 503» обмена подписи и `http_502` экрана входа — тоже код ответа', () => {
    expect(
      side('вход не удался: хост=telegram, подпись есть, Ошибка 503: Сервер', {
        section: 'auth',
      }),
    ).toEqual({ ours: true, cause: 'http5xx', status: 503 });
    expect(
      side('вход не удался: хост=web, подпись есть, http_502', {
        section: 'auth',
      }),
    ).toEqual({ ours: true, cause: 'http5xx', status: 502 });
  });

  it('пустая подпись мессенджера — наш клиент сломан, даже при обрыве сети', () => {
    expect(
      side(
        'вход не удался: хост=telegram, подпись ПУСТАЯ, Нет связи с сервером',
        {
          section: 'auth',
        },
      ),
    ).toEqual({ ours: true, cause: 'auth_signature' });
  });

  it('`<провайдер>_disabled` — выключено нашим env', () => {
    expect(
      side('вход не удался: хост=web, подпись есть, yandex_disabled', {
        section: 'auth',
      }),
    ).toEqual({ ours: true, cause: 'auth_config' });
  });

  it('коды входа вне раздела auth не трактуются как вход', () => {
    expect(side('mode_map_failed')).toEqual({ ours: true, cause: 'unknown' });
  });

  it('parse — тело ответа не разобралось', () => {
    expect(side('account load failed: parse')).toEqual({
      ours: true,
      cause: 'parse',
    });
  });

  it('invariant — клиент в невозможном состоянии, наш; слово в середине не в счёт', () => {
    expect(side('booking manage page: нет токена: invariant')).toEqual({
      ours: true,
      cause: 'invariant',
    });
    expect(side('invariant broken here').cause).toBe('unknown');
  });

  it('краш со стеком и отчёт без причины — наши', () => {
    expect(
      side("Cannot read properties of undefined (reading 'x')", {
        hasStack: true,
      }),
    ).toEqual({
      ours: true,
      cause: 'crash',
    });
    expect(side('today diaries background load failed')).toEqual({
      ours: true,
      cause: 'unknown',
    });
  });

  it('TypeError без сетевого текста — ошибка кода, не сеть', () => {
    expect(side('link preview failed: TypeError').ours).toBe(true);
  });
});

describe('sideLabel', () => {
  it('с кодом ответа и без', () => {
    expect(sideLabel({ ours: true, cause: 'http5xx', status: 503 })).toBe(
      'HTTP 503 (сервер ответил 5xx)',
    );
    expect(sideLabel({ ours: true, cause: 'crash' })).toBe('краш интерфейса');
  });
});

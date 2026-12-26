// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, cleanup } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

let startParam: string | null = null;
vi.mock('../../../shared/src/host', () => ({
  getHost: () => ({ startParam: () => startParam }),
}));
import { useStartParam } from './useStartParam';
import { forgetInvite, rememberLaunchParam } from '../../../shared/src/host/startParam';

function setup(param: string | null, entry: string, enabled = true) {
  startParam = param;
  const onAction = vi.fn();
  const onHandled = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
  );
  const view = renderHook(
    ({ on }: { on: boolean }) => {
      useStartParam(on, onAction, onHandled);
      return useLocation();
    },
    { wrapper, initialProps: { on: enabled } },
  );
  return { onAction, onHandled, ...view };
}

beforeEach(() => {
  cleanup();
  startParam = null;
  localStorage.clear();
  sessionStorage.clear();
});

describe('useStartParam', () => {
  // #758: внутри Telegram start_param приходит из подписанных данных запуска —
  // перезагрузка отдаёт его снова, и согласие на пару открывалось второй раз.
  it('перезагрузка вкладки после ответа: тот же start_param хоста повторно не разбирается, новый — разбирается', () => {
    expect(setup('pair_AB12', '/today').onAction).toHaveBeenCalledTimes(1);
    forgetInvite(); // человек ответил
    cleanup(); // «перезагрузка»: новая жизнь страницы, та же вкладка
    const again = setup('pair_AB12', '/today');
    expect(again.onAction).not.toHaveBeenCalled();
    expect(again.onHandled).toHaveBeenCalledTimes(1);
    cleanup();
    expect(setup('therapy_XY', '/today').onAction).toHaveBeenCalledWith({ kind: 'join', joinKind: 'therapy', code: 'XY' });
  });

  it('контрольный: ?startapp= адреса память хоста не глушит', () => {
    setup('pair_AB12', '/today');
    cleanup();
    startParam = null;
    expect(setup(null, '/today?startapp=pair_AB12').onAction).toHaveBeenCalledWith({ kind: 'join', joinKind: 'pair', code: 'AB12' });
  });

  it('pair_ и therapy_ отдают действие присоединения, адрес очищается', () => {
    const a = setup('pair_AB12', '/today?startapp=pair_AB12');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'join', joinKind: 'pair', code: 'AB12' });
    expect(a.result.current.search).toBe('');
    cleanup();
    const b = setup('therapy_XY', '/today?startapp=therapy_XY&x=1');
    expect(b.onAction).toHaveBeenCalledWith({ kind: 'join', joinKind: 'therapy', code: 'XY' });
    expect(b.result.current.search).toBe('?x=1');
  });

  it('diaries ведёт в /diary без вызова onAction', () => {
    const a = setup('diaries', '/today?startapp=diaries');
    expect(a.result.current.pathname).toBe('/diary');
    expect(a.result.current.search).toBe('');
    expect(a.onAction).not.toHaveBeenCalled();
  });

  it('tracker отдаёт действие tracker (параметр из хоста, адрес без параметра не трогаем)', () => {
    const a = setup('tracker', '/today');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'tracker' });
    expect(a.result.current.pathname).toBe('/today');
  });

  it('неизвестный параметр игнорируется, но из адреса убирается', () => {
    const a = setup('evil', '/today?startapp=evil');
    expect(a.onAction).not.toHaveBeenCalled();
    expect(a.result.current.pathname).toBe('/today');
    expect(a.result.current.search).toBe('');
  });

  it('пока enabled=false ничего не делает; после включения срабатывает один раз', () => {
    const a = setup('tracker', '/today', false);
    expect(a.onAction).not.toHaveBeenCalled();
    a.rerender({ on: true });
    expect(a.onAction).toHaveBeenCalledTimes(1);
    a.rerender({ on: true });
    a.rerender({ on: false });
    a.rerender({ on: true });
    expect(a.onAction).toHaveBeenCalledTimes(1);
  });

  it('onHandled — один раз после разбора, и с действием, и без (очередь входов знает, что ссылки нет)', () => {
    const a = setup(null, '/today', false);
    expect(a.onHandled).not.toHaveBeenCalled();
    a.rerender({ on: true });
    expect(a.onHandled).toHaveBeenCalledTimes(1);
    a.rerender({ on: true });
    expect(a.onHandled).toHaveBeenCalledTimes(1);
    cleanup();
    const b = setup('pair_AB12', '/today?startapp=pair_AB12');
    expect(b.onAction).toHaveBeenCalledTimes(1);
    expect(b.onHandled).toHaveBeenCalledTimes(1);
  });

  // Аудит 2026-11, U2: кнопка уведомления о задании вела на «Сегодня».
  it('tasks_<id> уводит на «Ещё» и отдаёт действие с id задания', () => {
    const a = setup('tasks_42', '/today?startapp=tasks_42');
    expect(a.result.current.pathname).toBe('/more');
    expect(a.result.current.search).toBe('');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'tasks', taskId: 42 });
  });

  // Вход на сайт через MAX: ссылка max.ru/<бот>?startapp=login_<код> открывает
  // мини-приложение, а оно — сверку кода, где код набирают руками (S9).
  it('login_<код> из хоста MAX уводит на сверку входа с этим кодом', () => {
    const a = setup('login_K7M2QX94', '/today');
    expect(a.result.current.pathname).toBe('/auth/confirm');
    expect(a.result.current.search).toBe('?code=K7M2QX94');
  });

  it('login_ с битым кодом — никуда не уводит', () => {
    const a = setup('login_K7M2', '/today');
    expect(a.result.current.pathname).toBe('/today');
  });

  it('ysq отдаёт действие теста, адрес остаётся на месте', () => {
    const a = setup('ysq', '/today?startapp=ysq');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'ysq' });
    expect(a.result.current.pathname).toBe('/today');
  });

  // Кнопка web_app в Telegram/MAX открывает адрес как есть: start_param хоста пуст.
  it('хост без start_param — параметр берётся из адреса', () => {
    const a = setup(null, '/today?startapp=ysq');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'ysq' });
    expect(a.result.current.search).toBe('');
  });

  // Аудит 2026-11, U3: ссылка-приглашение на сайт без входа — /login терял адрес.
  it('параметр, отложенный до входа (RequireAuth), срабатывает после входа один раз', () => {
    rememberLaunchParam('?startapp=therapy_XY');
    const a = setup(null, '/today');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'join', joinKind: 'therapy', code: 'XY' });
    forgetInvite();
    cleanup();
    const b = setup(null, '/today');
    expect(b.onAction).not.toHaveBeenCalled();
  });

  it('свежая ссылка сильнее отложенной, а отложенная всё равно стирается', () => {
    rememberLaunchParam('?startapp=ysq');
    const a = setup('tracker', '/today');
    expect(a.onAction).toHaveBeenCalledWith({ kind: 'tracker' });
    cleanup();
    const b = setup(null, '/today');
    expect(b.onAction).not.toHaveBeenCalled();
  });

  // Живой проход 2026-12-25: код стирался при чтении, и закрытая без ответа вкладка теряла приглашение.
  describe('приглашение ждёт ответа', () => {
    const JOIN = { kind: 'join', joinKind: 'therapy', code: 'XY' };
    const closeTab = () => { cleanup(); sessionStorage.clear(); };

    it.each([
      ['из адреса', null, '/today?startapp=therapy_XY'],
      ['из хоста', 'therapy_XY', '/today'],
    ])('%s: вкладку закрыли без ответа — новая спрашивает снова; после ответа — нет', (_n, host, entry) => {
      expect(setup(host, entry).onAction).toHaveBeenCalledWith(JOIN);
      closeTab();
      expect(setup(null, '/today').onAction).toHaveBeenCalledWith(JOIN);
      forgetInvite();
      closeTab();
      expect(setup(null, '/today').onAction).not.toHaveBeenCalled();
    });

    it.each([
      ['из адреса', null, '/today?startapp=therapy_XY'],
      ['из хоста', 'therapy_XY', '/today'],
    ])('%s: закрыли ещё на согласиях (enabled=false) — приглашение не потеряно', (_n, host, entry) => {
      expect(setup(host, entry, false).onAction).not.toHaveBeenCalled();
      closeTab();
      expect(setup(null, '/today').onAction).toHaveBeenCalledWith(JOIN);
    });

    it('другая ссылка срабатывает сама и ждущее приглашение не стирает', () => {
      setup(null, '/today?startapp=therapy_XY');
      closeTab();
      expect(setup(null, '/today?startapp=tasks_5').onAction).toHaveBeenCalledWith({ kind: 'tasks', taskId: 5 });
      closeTab();
      expect(setup(null, '/today').onAction).toHaveBeenCalledWith(JOIN);
    });
  });
});

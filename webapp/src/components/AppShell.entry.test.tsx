// @vitest-environment jsdom
// AppShell и решение о первом входе: до ответа сервера — силуэт оболочки, а не живой кабинет.
import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, screen, cleanup } from '@testing-library/react';
import { renderAppShell } from './AppShell.test-helpers';
import { api } from '../api';
import { CONSENT_VERSION } from '../../../shared/src/onboarding/consents';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const settle = () => act(async () => { await new Promise((r) => { setTimeout(r, 0); }); });

beforeEach(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(cleanup);

it('данные кабинета пришли, решения о первом входе нет — силуэт; ответ — кабинет без окна', async () => {
  let answer!: (v: unknown) => void;
  m.getDisclaimer.mockReturnValueOnce(new Promise((r) => { answer = r; }));
  renderAppShell('/today');
  await settle();
  expect(screen.queryByTestId('app-shell-skeleton')).toBeTruthy();
  await act(async () => answer({ accepted: true, version: CONSENT_VERSION }));
  await settle();
  expect(screen.queryByTestId('app-shell-skeleton')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('вернувшийся: кабинет открыт, не дожидаясь проверки согласия', async () => {
  localStorage.setItem('consent_version_ok', CONSENT_VERSION);
  localStorage.setItem('why_seen_v1', '1');
  localStorage.setItem('address_form_saved', '1');
  m.getDisclaimer.mockReturnValueOnce(new Promise(() => {}));
  renderAppShell('/today');
  await settle();
  expect(screen.queryByTestId('app-shell-skeleton')).toBeNull();
});

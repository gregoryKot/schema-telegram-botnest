// @vitest-environment jsdom
// Вход через Google, Telegram и по почте на сайте убран (2026-11): подсказка ведёт
// прежних пользователей к их аккаунту. Строки с обращением — обе формы, без
// рода читателя.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { AddressFormContext } from '../../utils/addressForm';
import { botUrl } from '../../utils/botConfig';
import { OPERATOR_EMAIL } from '../../legal/operator';
import { LoginFormerNote, LoginTelegramNote } from './LoginFormerNote';

afterEach(cleanup);

function renderNote(form: 'ty' | 'vy') {
  render(
    <AddressFormContext.Provider value={{ form, setForm: vi.fn() }}>
      <LoginTelegramNote />
      <LoginFormerNote />
    </AddressFormContext.Provider>,
  );
  const text = (id: string) => screen.getByTestId(id).textContent ?? '';
  return { telegram: text('login-telegram-note'), email: text('login-email-note') };
}

describe('LoginTelegramNote — записи уже есть в Telegram', () => {
  it('«ты»: видно без раскрытия, сначала добавить вход там', () => {
    const { telegram } = renderNote('ty');
    expect(telegram).toContain('Уже есть записи в Telegram?');
    expect(telegram).toContain('Сначала добавь там VK ID или Яндекс ID');
    expect(telegram).not.toMatch(/добавьте|войдите/);
    expect(screen.getByTestId('login-telegram-note').closest('details')).toBeNull();
  });

  it('«вы»: та же подсказка во множественном числе', () => {
    const { telegram } = renderNote('vy');
    expect(telegram).toContain('Сначала добавьте там VK ID или Яндекс ID, потом войдите');
    expect(telegram).not.toMatch(/добавь |войди /);
  });

  it('кнопка ведёт в чат бота на шаг «Добавить вход», а не на вход: ни кода, ни oauth.telegram.org', () => {
    renderNote('ty');
    const href = screen.getByRole('link', { name: 'Открыть бота' }).getAttribute('href');
    expect(href).toBe(`${botUrl}?start=signin`);
    expect(href).not.toMatch(/login_|oauth/);
  });
});

describe('LoginFormerNote — прежний вход по почте или через Google', () => {
  it('«ты»: вход по почте отключён — привязать VK ID или Яндекс ID там, где сайт открыт, иначе написать', () => {
    const { email } = renderNote('ty');
    expect(screen.getByText('Раньше вход был по почте или через Google?')).toBeTruthy();
    expect(email).toContain('Вход по почте отключён: у автора проекта второе гражданство, а закон в России такой вход не допускает.');
    expect(email).toContain('Если сайт открыт на другом устройстве — привяжи там в «Аккаунте» VK ID или Яндекс ID.');
    expect(email).toContain(`Если нет — напиши на ${OPERATOR_EMAIL}`);
    expect(email).not.toMatch(/скоро|войди по email|привяжите|напишите|входил/);
  });

  it('«вы»: та же подсказка во множественном числе', () => {
    const { email } = renderNote('vy');
    expect(email).toContain('привяжите там в «Аккаунте» VK ID или Яндекс ID');
    expect(email).toContain(`Если нет — напишите на ${OPERATOR_EMAIL}`);
    expect(email).not.toMatch(/привяжи |напиши /);
  });

  it('адрес оператора — ссылка mailto', () => {
    renderNote('ty');
    expect(screen.getByRole('link', { name: OPERATOR_EMAIL }).getAttribute('href')).toBe(`mailto:${OPERATOR_EMAIL}`);
  });
});

// @vitest-environment jsdom
// Блок «Ждут подключения» (инцидент 2026-10-26): приглашённый из «Новый
// клиент» виден до подключения под именем, которое ввёл терапевт; отзыв
// спрашивает вызывающий (окно сайта).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PendingInvitesList } from './PendingInvitesList';
import { inviteExpiryLabel } from './PendingInviteRow';
import type { PendingInvites, TherapyInvite } from './therapyInvites';

const ask = vi.fn();
const list = (p: PendingInvites) => (
  <PendingInvitesList
    pending={p}
    onAskRevoke={ask}
    failure={(t) => <div role="alert">{t}</div>}
    art={<i data-testid="sign" />}
  />
);

afterEach(() => cleanup());

const maria: TherapyInvite = {
  id: 5,
  code: '7F3A9C21B04E',
  url: 'https://t.me/x/diary?startapp=therapy_7F3A9C21B04E',
  alias: 'Мария К.',
  createdAt: '2026-10-26T10:00:00.000Z',
  expiresAt: '2026-11-02T10:00:00.000Z',
  attachToId: null,
  attachToCode: null,
};

function pending(invites: TherapyInvite[] | null | undefined): PendingInvites {
  return {
    invites,
    reload: vi.fn(),
    revoke: vi.fn().mockResolvedValue(undefined),
    revokeFailed: null,
  };
}

describe('PendingInvitesList', () => {
  it('грузится или пусто — блока нет', () => {
    const { container, rerender } = render(list(pending(undefined)));
    expect(container.textContent).toBe('');
    rerender(list(pending([])));
    expect(container.textContent).toBe('');
  });

  it('сбой загрузки — ошибка, а не тишина', () => {
    render(list(pending(null)));
    expect(screen.getByRole('alert').textContent).toMatch(
      /Не удалось загрузить приглашения/,
    );
  });

  it('приглашение видно с именем, кодом и сроком', () => {
    render(list(pending([maria])));
    expect(screen.getByText('Ждут подключения · 1')).toBeTruthy();
    expect(screen.getByText('Мария К.')).toBeTruthy();
    expect(screen.getByText('7F3A9C21B04E')).toBeTruthy();
  });

  it('приглашение из офлайн-карточки помечено, обычное — нет', () => {
    const { rerender } = render(list(pending([maria])));
    expect(screen.queryByText(/Офлайн-карточка/)).toBeNull();
    rerender(
      list(pending([{ ...maria, attachToId: 3, attachToCode: 'cardcode' }])),
    );
    expect(screen.getByText(/Офлайн-карточка/)).toBeTruthy();
  });

  it('без имени — «Приглашение без имени», а не пустая строка', () => {
    render(list(pending([{ ...maria, alias: null }])));
    expect(screen.getByText('Приглашение без имени')).toBeTruthy();
  });

  it('«Отозвать» не отзывает сам — просит подтверждение по этому приглашению', () => {
    const p = pending([maria]);
    render(list(p));
    fireEvent.click(screen.getByText('Отозвать'));
    expect(p.revoke).not.toHaveBeenCalled();
    expect(ask).toHaveBeenCalledWith(maria);
  });

  it('больше четырёх — остальные под «ещё N»', () => {
    const many = [1, 2, 3, 4, 5, 6].map((id) => ({
      ...maria,
      id,
      alias: `Клиент ${id}`,
    }));
    render(list(pending(many)));
    expect(screen.queryByText('Клиент 5')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /ещё\s2/ }));
    expect(screen.getByText('Клиент 6')).toBeTruthy();
  });

  it('отзыв не прошёл — ошибка у этой строки', () => {
    render(list({ ...pending([maria]), revokeFailed: 5 }));
    expect(screen.getByRole('alert').textContent).toMatch(
      /Не удалось отозвать/,
    );
  });
});

describe('inviteExpiryLabel', () => {
  it('день окончания словами', () => {
    expect(inviteExpiryLabel('2026-11-02T10:00:00.000Z')).toMatch(
      /^действует до \d{1,2} ноября$/,
    );
  });
});

describe('PendingInvitesList — плитка кабинета', () => {
  it('знак слева, заголовок с числом, строки с кнопками', () => {
    render(list(pending([maria])));
    const section = screen.getByRole('region', { name: 'Ждут подключения' });
    expect(
      section.firstElementChild?.querySelector('[data-testid="sign"]'),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Скопировать код' }),
    ).toBeTruthy();
  });
});

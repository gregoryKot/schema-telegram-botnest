// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MySubscriptionRow } from './MySubscriptionRow';
import { withAddressForm } from './SettingsSheet.test-helpers';

vi.mock('../../api', () => ({ reportClientError: vi.fn() }));
vi.mock('../../apiClient', () => ({ get: vi.fn(), postJson: vi.fn() }));
import { get, postJson } from '../../apiClient';
const mockGet = get as unknown as ReturnType<typeof vi.fn>;
const mockPost = postJson as unknown as ReturnType<typeof vi.fn>;
const live = { subscription: { status: 'active' } };

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('MySubscriptionRow', () => {
  it('нет подписки — строки нет', async () => {
    mockGet.mockResolvedValue({ subscription: null });
    render(withAddressForm(<MySubscriptionRow />, 'ty'));
    await waitFor(() => expect(mockGet).toHaveBeenCalled());
    expect(screen.queryByText('Отменить подписку')).toBeNull();
  });

  it('нажал «Отменить» → подтверждение → подписка отменена, строка исчезла', async () => {
    mockGet.mockResolvedValue(live);
    mockPost.mockResolvedValue({ ok: true });
    render(withAddressForm(<MySubscriptionRow />, 'ty'));
    fireEvent.click(await screen.findByText('Отменить подписку'));
    expect(mockPost).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Отменить подписку' }));
    await waitFor(() => expect(mockPost).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText('Отменить подписку')).toBeNull());
  });

  it('отказ сервера — диалог остаётся с ошибкой', async () => {
    mockGet.mockResolvedValue(live);
    mockPost.mockRejectedValue(new Error('500'));
    render(withAddressForm(<MySubscriptionRow />, 'ty'));
    fireEvent.click(await screen.findByText('Отменить подписку'));
    fireEvent.click(screen.getByRole('button', { name: 'Отменить подписку' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});

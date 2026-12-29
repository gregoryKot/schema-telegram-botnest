// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { InvitesArchive } from './InvitesArchive';
import type { PendingInvites, TherapyInvite } from '../../../../shared/src/therapy/therapyInvites';

vi.mock('../../api', () => ({ api: { listFormerClients: vi.fn(), trackEvent: vi.fn() } }));
import { api } from '../../api';
const listFormer = api.listFormerClients as unknown as ReturnType<typeof vi.fn>;

afterEach(cleanup);
const invite: TherapyInvite = { id: 1, code: 'K7Q2', url: 'u', alias: 'Наталья', createdAt: '2026-12-02T10:00:00Z', expiresAt: '2026-12-09T10:00:00Z', attachToId: null, attachToCode: null };
const pending = (invites: TherapyInvite[] | null | undefined): PendingInvites => ({ invites, reload: vi.fn(), revoke: vi.fn(), revokeFailed: null });
const mount = (p: PendingInvites) => render(<MemoryRouter><InvitesArchive pending={p} /></MemoryRouter>);

describe('InvitesArchive — «Приглашения и архив»', () => {
  it('ни приглашений, ни бывших — группы нет вовсе', async () => {
    listFormer.mockResolvedValue({ clients: [] });
    mount(pending([]));
    await vi.waitFor(() => expect(listFormer).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByText('Приглашения и архив')).toBeNull();
  });
  it('приглашение — плитка «Ждут подключения» в группе, пока бывшие грузятся', () => {
    listFormer.mockReturnValue(new Promise(() => {}));
    mount(pending([invite]));
    expect(screen.getByText('Приглашения и архив')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Ждут подключения' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Бывшие клиенты/ })).toBeNull();
  });
  it('«Отозвать» спрашивает окном с красной кнопкой; «Оставить» — без отзыва', async () => {
    listFormer.mockReturnValue(new Promise(() => {}));
    const p = pending([invite]);
    mount(p);
    fireEvent.click(screen.getByRole('button', { name: 'Отозвать' }));
    fireEvent.click(screen.getByRole('button', { name: 'Оставить' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(p.revoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Отозвать' }));
    const confirm = screen.getByRole('dialog').querySelector('.ds-btn--danger') as HTMLElement;
    fireEvent.click(confirm);
    await vi.waitFor(() => expect(p.revoke).toHaveBeenCalledWith(1));
  });
  it('только бывшие — группа с плиткой «Бывшие клиенты»', async () => {
    listFormer.mockResolvedValue({ clients: [{ telegramId: 2, urlCode: 'x', name: 'Ирина', clientAlias: null, endedAt: null }] });
    mount(pending([]));
    expect(await screen.findByRole('button', { name: /^Бывшие клиенты/ })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Ждут подключения' })).toBeNull();
  });
});

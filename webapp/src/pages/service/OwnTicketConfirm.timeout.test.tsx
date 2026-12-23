// @vitest-environment jsdom
// Таймаут подтверждения входа: сервер мог впустить устройство — экран не говорит «код не найден».
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OwnTicketConfirm } from './OwnTicketConfirm';

vi.mock('./useTicketAction', () => ({
  useTicketAction: () => ({ call: () => Promise.reject(new DOMException('aborted', 'AbortError')) }),
}));
vi.mock('../../api', () => ({ reportClientError: vi.fn(), api: { trackEvent: vi.fn() } }));
vi.mock('./loginConfirmTracking', () => ({ trackConfirmResult: vi.fn() }));

afterEach(cleanup);

describe('OwnTicketConfirm — таймаут', () => {
  it('показывает «Сервер не ответил», а не «Код не найден»', async () => {
    render(<MemoryRouter><OwnTicketConfirm code="ABCD" /></MemoryRouter>);
    await screen.findByText('Сервер не ответил');
    expect(screen.queryByText('Код не найден')).toBeNull();
  });
});

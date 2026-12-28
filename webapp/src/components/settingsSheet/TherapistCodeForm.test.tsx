// @vitest-environment jsdom
// Подключение по коду: до кнопки видно, чей код и что именно откроется (как по ссылке).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { TherapistCodeForm } from './TherapistCodeForm';
import { THERAPIST_SEES_BY_DEFAULT } from '../../../../shared/src/therapy/therapistLinkCopy';
import type { TherapyCodeJoin } from '../../../../shared/src/therapy/useTherapyCodeJoin';

const previewTherapyInvite = vi.fn();
vi.mock('../../api', () => ({ api: { previewTherapyInvite: (...a: unknown[]) => previewTherapyInvite(...a) } }));

const join = (code: string) => ({
  code, setCode: vi.fn(), error: '', busy: false, joined: false, submit: vi.fn(), canSubmit: code.length > 0,
}) as unknown as TherapyCodeJoin;

beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);

describe('TherapistCodeForm', () => {
  it('полный список доступа виден до ввода кода; сервер не спрашиваем', () => {
    render(<TherapistCodeForm join={join('')} />);
    expect(screen.getByText((t) => t.includes(THERAPIST_SEES_BY_DEFAULT))).toBeTruthy();
    expect(previewTherapyInvite).not.toHaveBeenCalled();
  });

  it('код введён целиком — названо имя терапевта', async () => {
    previewTherapyInvite.mockResolvedValue({ therapistName: 'Анна', connection: 'none' });
    render(<TherapistCodeForm join={join('7F3A9C21B04E')} />);
    expect(await screen.findByText('Приглашение от терапевта: Анна')).toBeTruthy();
    expect(previewTherapyInvite).toHaveBeenCalledWith('7F3A9C21B04E');
  });

  it('код не действует — сказано до нажатия', async () => {
    previewTherapyInvite.mockRejectedValue(Object.assign(new Error('bad'), { status: 400 }));
    render(<TherapistCodeForm join={join('7F3A9C21B04E')} />);
    expect(await screen.findByText(/Этот код не действует/)).toBeTruthy();
  });
});

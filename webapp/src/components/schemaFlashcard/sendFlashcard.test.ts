import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../api', () => ({ api: { createFlashcard: vi.fn() } }));
import { api } from '../../api';
import { sendFlashcard } from './sendFlashcard';

const create = api.createFlashcard as unknown as ReturnType<typeof vi.fn>;
const body = { modeId: 'vulnerable', needId: 'attachment' };
const handlers = () => ({ setSyncFailed: vi.fn(), onSent: vi.fn(), onFailed: vi.fn() });
const settle = () => new Promise(r => setTimeout(r, 0));

describe('sendFlashcard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('onSent — только после ответа сервера', async () => {
    let answer: (v: unknown) => void = () => {};
    create.mockReturnValue(new Promise(r => { answer = r; }));
    const h = handlers();
    sendFlashcard(body, h);
    await settle();
    expect(h.onSent).not.toHaveBeenCalled();
    answer({});
    await settle();
    expect(h.onSent).toHaveBeenCalledTimes(1);
  });

  it('отказ: onSent молчит, экран знает о сбое, повтор отправляет ту же карточку', async () => {
    create.mockRejectedValueOnce(new Error('503')).mockResolvedValueOnce({});
    const h = handlers();
    sendFlashcard(body, h);
    await settle();
    expect(h.onSent).not.toHaveBeenCalled();
    expect(h.setSyncFailed).toHaveBeenLastCalledWith(true);
    h.onFailed.mock.calls[0][0]();
    await settle();
    expect(create).toHaveBeenLastCalledWith(body);
    expect(h.setSyncFailed).toHaveBeenLastCalledWith(false);
    expect(h.onSent).toHaveBeenCalledTimes(1);
  });
});

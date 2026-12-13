import { describe, expect, it, vi } from 'vitest';
import type { ApiTransport } from '../api/sharedApi';
import { createTherapistClientApi } from './therapistClientApi';

const row = (urlCode?: string) => ({ telegramId: 1, urlCode });

describe('getTherapyClients', () => {
  it('клиент без кода (старый кэш) в список не попадает', async () => {
    const t = {
      get: vi.fn().mockResolvedValue([row('abcdefgh'), row(undefined)]),
    } as unknown as ApiTransport;
    const list = await createTherapistClientApi(t).getTherapyClients();
    expect(list.map((c) => c.urlCode)).toEqual(['abcdefgh']);
  });

  it('не массив (сбой, старый кэш) — отдаётся как есть, без падения', async () => {
    const t = {
      get: vi.fn().mockResolvedValue(null),
    } as unknown as ApiTransport;
    await expect(
      createTherapistClientApi(t).getTherapyClients(),
    ).resolves.toBeNull();
  });
});

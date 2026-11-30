// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const report = vi.hoisted(() => vi.fn());
vi.mock('../../../api', () => ({ reportClientError: report }));

import { useAdminData } from './useAdminData';

describe('useAdminData: исход ошибки', () => {
  beforeEach(() => report.mockClear());

  it('обрыв сети («Failed to fetch») — понятный текст и отчёт наверх', async () => {
    const { result } = renderHook(() => useAdminData(() => Promise.reject(new TypeError('Failed to fetch')), []));
    await waitFor(() => expect(result.current.error).toBe('Нет связи с сервером'));
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ section: 'admin-analytics' }));
  });

  it('ответ сервера с текстом — показывается как есть, без отчёта', async () => {
    const { result } = renderHook(() => useAdminData(() => Promise.reject(new Error('Нет доступа: ключ не подошёл')), []));
    await waitFor(() => expect(result.current.error).toBe('Нет доступа: ключ не подошёл'));
    expect(report).not.toHaveBeenCalled();
  });
});

// @vitest-environment jsdom
// «Паттерны»: записи дневника не загрузились — плашка с «Повторить», а не вечный силуэт.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AddressFormContext } from '../utils/addressForm';
import { SchemasSection } from './SchemasSection';
import { plainText } from '../test-support/plainText';

vi.mock('../api', () => ({
  api: {
    getProfile: vi.fn(), getYsqHistory: vi.fn(), getYsqProgress: vi.fn(), listMyModeMaps: vi.fn(), trackEvent: vi.fn(),
    getSchemaDiary: vi.fn(), getModeDiary: vi.fn(), getSchemaNotes: vi.fn(), getModeNotes: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockApi.getProfile.mockResolvedValue({ ysq: { completedAt: null, activeSchemaIds: [] }, mySchemaIds: [], myModeIds: [] });
  for (const k of ['getYsqHistory', 'listMyModeMaps', 'getModeDiary', 'getSchemaNotes', 'getModeNotes']) mockApi[k].mockResolvedValue([]);
  mockApi.getYsqProgress.mockResolvedValue(null);
});
afterEach(cleanup);

describe('SchemasSection — записи дневника не загрузились', () => {
  it('показывает плашку вместо силуэта героя, «Повторить» перечитывает записи', async () => {
    mockApi.getSchemaDiary.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    const { container } = render(
      <AddressFormContext.Provider value={{ form: 'ty', setForm: vi.fn() }}>
        <MemoryRouter><SchemasSection onOpenSchema={vi.fn()} onOpenTracker={vi.fn()} /></MemoryRouter>
      </AddressFormContext.Provider>,
    );
    expect(plainText(await screen.findByRole('alert'))).toContain('не загрузились');
    expect(container.querySelector('.cs-hero-skel')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(mockApi.getSchemaDiary).toHaveBeenCalledTimes(2);
  });
});

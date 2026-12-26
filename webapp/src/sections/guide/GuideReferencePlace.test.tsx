// @vitest-environment jsdom
// «Справочник»: точка старта для новичка и память о вкладке и группе.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../api', () => ({
  api: {
    trackEvent: vi.fn(),
    getConceptIndex: vi.fn().mockResolvedValue({ clients: [] }),
    getTherapyClients: vi.fn().mockResolvedValue([]),
  },
}));

import { GuideReference } from './GuideReference';
import { api } from '../../api';

const SLOW = { timeout: 8000 };
const mount = () => render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
const tab = (name: string) => screen.findByRole('tab', { name }, SLOW);

beforeEach(() => localStorage.clear());

describe('«Справочник»: первый заход и память о месте', () => {
  it('первый заход зовёт на путь терапии одним действием; дальше карточки нет', async () => {
    const first = mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Открыть путь терапии' }, SLOW));
    expect((await tab('Путь терапии')).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('region', { name: 'С чего начать' })).toBeNull();
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_guide_start_path');
    first.unmount();
    mount();
    expect((await tab('Путь терапии')).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('region', { name: 'С чего начать' })).toBeNull();
  });

  it('вкладка и раскрытая группа переживают уход и возврат; смена вкладки сворачивает', async () => {
    const first = mount();
    fireEvent.click(await tab('Запросы'));
    const group = () => screen.findByRole('button', { name: /Расстройства личности/ }, SLOW);
    fireEvent.click(await group());
    first.unmount();
    mount();
    expect((await tab('Запросы')).getAttribute('aria-selected')).toBe('true');
    expect((await group()).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(await tab('Режимы'));
    fireEvent.click(await tab('Запросы'));
    expect((await group()).getAttribute('aria-expanded')).toBe('false');
  });

  it('испорченная запись не ломает раздел: открываются режимы', async () => {
    localStorage.setItem('guide_reference_place', '{');
    mount();
    expect((await tab('Режимы')).getAttribute('aria-selected')).toBe('true');
  });
});

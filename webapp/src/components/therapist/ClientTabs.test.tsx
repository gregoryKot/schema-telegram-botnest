// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ClientTabs } from './ClientTabs';
import type { ClientDetail, ClientTab } from './clientSheetTypes';
import { makeClientDetail } from './clientDetail.test-helpers';

const detailWith = (clientTab: ClientTab) => makeClientDetail({ clientTab });

describe('ClientTabs', () => {
  it('общие LineTabs-лента: выбрана вкладка карточки', () => {
    const { container } = render(<ClientTabs detail={detailWith('ysq')} />);
    expect(container.querySelector('.lt.tk-tabs .lt-strip--scroll')).not.toBeNull();
    expect(screen.getByRole('tab', { name: 'Схемы' }).getAttribute('aria-selected')).toBe('true');
  });

  it('счётчик вкладки — тихий, только при числе > 0', () => {
    render(<ClientTabs detail={{ ...detailWith('overview'), clientTasks: [{}, {}] as ClientDetail['clientTasks'] }} />);
    expect(screen.getByRole('tab', { name: /^Задания/ }).querySelector('.lt-count')!.textContent).toBe('2');
    expect(screen.getByRole('tab', { name: 'Сессии' }).querySelector('.lt-count')).toBeNull();
  });

  it('вкладка холстов — «Графические карты» между «Планом работы» и «Сессиями» (#963); план — сразу за «Концептуализацией»', () => {
    const detail = detailWith('overview');
    render(<ClientTabs detail={detail} />);
    const names = screen.getAllByRole('tab').map(t => t.textContent);
    expect(names.slice(1, 5)).toEqual(['Концептуализация', 'План работы', 'Графические карты', 'Сессии']);
    expect(screen.queryByRole('tab', { name: 'Карта режимов' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Графические карты' }));
    expect(detail.setClientTab).toHaveBeenCalledWith('mode_map');
  });
});

// @vitest-environment jsdom
// «Коротко» со ссылками в справочник: тап по схеме, режиму, запросу открывает запись.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { api } from '../../../api';
import { GuideClientScope } from '../guide/GuideClientScope';
import type { DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { ConceptDigestGuide } from './ConceptDigestGuide';

vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('./ConceptConcernSheet', () => ({ ConceptConcernSheet: ({ id }: { id: string }) => <div>лист запроса {id}</div> }));

const client = { id: 7 as never, name: 'Анна' };
const guide = { onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() };
const rows: DigestRow[] = [
  { key: 'schemas', label: 'Схемы', kind: 'chips', text: 'Неуспешность', items: [{ text: 'Неуспешность', ref: { kind: 'schema', id: 'failure' } }] },
  { key: 'modes', label: 'Режимы', kind: 'chips', text: 'Уязвимый Ребёнок', items: [{ text: 'Уязвимый Ребёнок', ref: { kind: 'mode', id: 'vulnerable_child' } }] },
];
const view = (r: DigestRow[], concernIds: string[] = []) => render(
  <GuideClientScope client={client} modeIds={['vulnerable_child']} schemaIds={['failure']} concernIds={concernIds}>
    <ConceptDigestGuide rows={r} guide={guide} />
  </GuideClientScope>,
);

beforeEach(() => vi.clearAllMocks());

describe('ConceptDigestGuide', () => {
  it('с onOpenRecord тап по схеме и режиму ведёт к записи клиента, а не в справочник', () => {
    const onOpenRecord = vi.fn();
    render(
      <GuideClientScope client={client} modeIds={['vulnerable_child']} schemaIds={['failure']} concernIds={[]}>
        <ConceptDigestGuide rows={rows} guide={guide} onOpenRecord={onOpenRecord} />
      </GuideClientScope>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    fireEvent.click(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }));
    expect(onOpenRecord.mock.calls).toEqual([['schema', 'failure'], ['mode', 'vulnerable_child']]);
    expect(guide.onOpenSchema).not.toHaveBeenCalled();
    expect(guide.onOpenMode).not.toHaveBeenCalled();
  });

  it('без onOpenRecord тап по схеме и режиму зовёт открытие записи справочника с её id и шлёт событие', () => {
    view(rows);
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    expect(guide.onOpenSchema).toHaveBeenCalledWith('failure');
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'schema' });
    fireEvent.click(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }));
    expect(guide.onOpenMode).toHaveBeenCalledWith('vulnerable_child');
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'mode' });
  });

  it('запрос клиента — отдельная строка «Запросы», тап открывает лист запроса', async () => {
    view(rows, ['bpd']);
    fireEvent.click(await screen.findByRole('button', { name: /Пограничное расстройство/ }));
    expect(screen.getByText('Запросы')).toBeTruthy();
    expect(screen.getByText('лист запроса bpd')).toBeTruthy();
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'concern' });
  });

  it('пустая концептуализация: ссылок на записи нет, «Весь справочник» убрали', () => {
    view([]);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(/Весь справочник/)).toBeNull();
  });

  it('вне карточки клиента — обычная сводка без кнопок', () => {
    render(<ConceptDigestGuide rows={rows} guide={guide} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByText('Неуспешность')).toBeTruthy();
  });
});

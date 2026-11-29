// @vitest-environment jsdom
// «В справочнике» во вкладке «Концептуализация»: строки = режимы и схемы клиента, тап открывает лист и шлёт событие.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { api } from '../../../api';
import { GuideClientScope } from '../guide/GuideClientScope';
import { ConceptGuideBlock } from './ConceptGuideBlock';

vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('../guide/marks/GuideForClientSheet', () => ({ GuideForClientSheet: () => <div>лист справочника</div> }));

const client = { id: 7 as never, name: 'Анна' };
const guide = { onOpenMode: vi.fn(), onOpenSchema: vi.fn() };
const view = (modeIds: string[], schemaIds: string[]) => render(
  <GuideClientScope client={client} modeIds={modeIds} schemaIds={schemaIds}><ConceptGuideBlock guide={guide} /></GuideClientScope>,
);

beforeEach(() => vi.clearAllMocks());

describe('ConceptGuideBlock', () => {
  it('строки — режимы и схемы клиента, потом «Весь справочник»', () => {
    view(['vulnerable_child'], ['failure']);
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual(['Уязвимый РебёнокРежим', 'НеуспешностьСхема', 'Весь справочник для клиента: Анна']);
  });

  it('тап по режиму и схеме открывает лист и шлёт событие без клиента', () => {
    view(['vulnerable_child'], ['failure']);
    fireEvent.click(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }));
    expect(guide.onOpenMode).toHaveBeenCalledWith('vulnerable_child');
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'mode' });
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    expect(guide.onOpenSchema).toHaveBeenCalledWith('failure');
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'schema' });
  });

  it('пустой клиент: только «Весь справочник», он открывает справочник', () => {
    view([], []);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Весь справочник для клиента: Анна' }));
    expect(api.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'concept', kind: 'all' });
    expect(screen.getByText('лист справочника')).toBeTruthy();
  });

  it('вне карточки клиента блока нет', () => {
    const { container } = render(<ConceptGuideBlock guide={guide} />);
    expect(container.firstChild).toBeNull();
  });
});

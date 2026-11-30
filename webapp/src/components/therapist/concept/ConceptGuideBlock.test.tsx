// @vitest-environment jsdom
// «В справочнике» во вкладке «Концептуализация»: строки = режимы и схемы клиента, тап открывает лист и шлёт событие.
import type { ComponentProps } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { api } from '../../../api';
import { GuideClientScope } from '../guide/GuideClientScope';
import { ConceptGuideBlock } from './ConceptGuideBlock';

vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('./ConceptConcernSheet', () => ({ ConceptConcernSheet: ({ id }: { id: string }) => <div>лист запроса {id}</div> }));
vi.mock('../guide/marks/GuideForClientSheet', () => ({ GuideForClientSheet: () => <div>лист справочника</div> }));

const client = { id: 7 as never, name: 'Анна' };
const guide = { onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() };
const view = (modeIds: string[], schemaIds: string[], concernIds: string[] = [], extra?: ComponentProps<typeof ConceptGuideBlock>['extra']) => render(
  <GuideClientScope client={client} modeIds={modeIds} schemaIds={schemaIds} concernIds={concernIds}><ConceptGuideBlock guide={guide} extra={extra} /></GuideClientScope>,
);

beforeEach(() => vi.clearAllMocks());

describe('ConceptGuideBlock', () => {
  it('строки — режимы и схемы клиента, потом «Весь справочник»', () => {
    view(['vulnerable_child'], ['failure']);
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual(['Уязвимый РебёнокРежим', 'НеуспешностьСхема', 'Найти в справочнике и добавить']);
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

  it('запрос клиента — строка «Запрос» после схем; тап открывает лист запроса и шлёт событие', async () => {
    view(['vulnerable_child'], ['failure'], ['bpd']);
    const row = await screen.findByRole('button', { name: /Пограничное расстройство/ });
    expect(screen.getAllByRole('button').map((b) => b.textContent).slice(0, 3)).toEqual(['Уязвимый РебёнокРежим', 'НеуспешностьСхема', row.textContent]);
    expect(row.textContent).toContain('Запрос');
    fireEvent.click(row);
    expect(screen.getByText('лист запроса bpd')).toBeTruthy();
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'concept', kind: 'concern' });
  });

  it('слот extra рисуется справа у каждой строки со своим видом и id', async () => {
    view(['vulnerable_child'], ['failure'], ['bpd'], ({ kind, id }) => <span data-testid="slot">{kind}:{id}</span>);
    await screen.findByRole('button', { name: /Пограничное расстройство/ });
    expect(screen.getAllByTestId('slot').map((s) => s.textContent)).toEqual(['mode:vulnerable_child', 'schema:failure', 'concern:bpd']);
  });

  it('пустая концептуализация: блок виден, кнопка «Найти в справочнике и добавить» открывает справочник', () => {
    view([], []);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Найти в справочнике и добавить' }));
    expect(api.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'concept', kind: 'all' });
    expect(screen.getByText('лист справочника')).toBeTruthy();
  });

  it('вне карточки клиента блока нет', () => {
    const { container } = render(<ConceptGuideBlock guide={guide} />);
    expect(container.firstChild).toBeNull();
  });
});

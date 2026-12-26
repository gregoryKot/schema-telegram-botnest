// @vitest-environment jsdom
// Справочник «для клиента»: плашка в шапке листа и метка «у клиента» в «Связано» — только внутри контекста клиента.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConceptGuideEntry } from './ConceptGuideEntry';
import { GuideClientScope } from './GuideClientScope';

vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));

const actions = { onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() };
const client = { id: 7 as never, name: 'Анна' };
const sheet = (kind: 'mode' | 'schema', id: string) => (
  <ConceptGuideEntry entry={{ kind, id, key: 1, back: { current: null } }} actions={actions} onClose={() => {}} />
);

describe('плашка «Для клиента» в листах справочника', () => {
  it('режим клиента: плашка и пометка, что режим есть в концептуализации', async () => {
    render(<MemoryRouter><GuideClientScope client={client} modeIds={['vulnerable_child']} schemaIds={[]} concernIds={[]}>{sheet('mode', 'vulnerable_child')}</GuideClientScope></MemoryRouter>);
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.getByText('Уже в концептуализации')).toBeTruthy();
  });

  it('режим не из концептуализации: только «Для клиента», без пометки', async () => {
    render(<MemoryRouter><GuideClientScope client={client} modeIds={['punitive_parent']} schemaIds={[]}>{sheet('mode', 'vulnerable_child')}</GuideClientScope></MemoryRouter>);
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.queryByText(/Уже в концептуализации/)).toBeNull();
  });

  it('без клиента плашки нет', async () => {
    render(<MemoryRouter>{sheet('mode', 'vulnerable_child')}</MemoryRouter>);
    expect(await screen.findByRole('region', { name: 'Связано' })).toBeTruthy();
    expect(screen.queryByText(/Для клиента/)).toBeNull();
  });
});

describe('метка «у клиента» в «Связано»', () => {
  it('помечена только схема, которая есть у клиента', async () => {
    render(<MemoryRouter><GuideClientScope client={client} modeIds={[]} schemaIds={['emotional_deprivation']}>{sheet('mode', 'vulnerable_child')}</GuideClientScope></MemoryRouter>);
    const schemas = within(await screen.findByRole('region', { name: 'Связано' })).getByRole('region', { name: 'Схемы' });
    const tags = within(schemas).getAllByText('у клиента');
    expect(tags).toHaveLength(1);
    expect(tags[0].closest('button')?.textContent).toContain('Эмоциональная депривация');
  });
});

// @vitest-environment jsdom
// Справочник «для клиента»: плашка в шапке листа и метка «у клиента» в «Связано» — только внутри контекста клиента.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConceptGuideSheets } from './ConceptGuideSheets';
import { GuideClientScope } from './GuideClientScope';

vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));

const actions = { onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() };
const client = { id: 7 as never, name: 'Анна' };
const sheet = (kind: 'mode' | 'schema', id: string) => (
  <ConceptGuideSheets
    open={{ sheet: { kind, id }, technique: null }} actions={actions}
    backRefs={{ section: { current: null }, technique: { current: null } }} onCloseSheet={() => {}} onCloseTechnique={() => {}}
  />
);

describe('плашка «Для клиента» в листах справочника', () => {
  it('режим клиента: плашка и пометка, что режим есть в концептуализации', async () => {
    render(<MemoryRouter><GuideClientScope client={client} modeIds={['vulnerable_child']} schemaIds={[]} concernIds={[]}>{sheet('mode', 'vulnerable_child')}</GuideClientScope></MemoryRouter>);
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.getByText('Есть в концептуализации Анна')).toBeTruthy();
  });

  it('режим не из концептуализации: только «Для клиента», без пометки', async () => {
    render(<MemoryRouter><GuideClientScope client={client} modeIds={['punitive_parent']} schemaIds={[]}>{sheet('mode', 'vulnerable_child')}</GuideClientScope></MemoryRouter>);
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    expect(screen.queryByText(/Есть в концептуализации/)).toBeNull();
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

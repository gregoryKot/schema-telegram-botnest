// @vitest-environment jsdom
// Имя сущности в карточке клиента — ссылка на запись справочника: клик открывает нужный лист; записи нет — текст.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { api } from '../../../api';
import type { ClientDetail } from '../clientSheetTypes';
import { SelectedModes, SelectedSchemas } from '../concept/ConceptSelected';
import { YsqCrossCheck } from '../concept/YsqCrossCheck';
import { GuideTerm } from './GuideTerm';
import { GuideTermContext, hasGuideEntry } from './guideTermContext';
import { GuideTermScope } from './GuideTermScope';

const guide = vi.hoisted(() => ({ onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() }));
vi.mock('../../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('./useConceptGuide', () => ({ useConceptGuide: () => ({ actions: guide, sheets: null, planFrom: undefined }) }));
vi.mock('./GuideClientScope', () => ({ DetailGuideScope: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('./NeedGuideSheet', () => ({ NeedGuideSheet: ({ need }: { need: { id: string } }) => <div>лист потребности {need.id}</div> }));
vi.mock('../concept/ConceptConcernSheet', () => ({ ConceptConcernSheet: ({ id }: { id: string }) => <div>лист запроса {id}</div> }));

const detail = { clientTasks: [], selectedClient: { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } } as unknown as ClientDetail;
const inCard = (node: React.ReactNode) => render(<GuideTermScope detail={detail}>{node}</GuideTermScope>);

beforeEach(() => vi.clearAllMocks());

describe('GuideTerm', () => {
  it('клик по схеме и режиму открывает их запись и шлёт событие без клиента и записи', () => {
    inCard(<><SelectedSchemas ids={['failure']} /><SelectedModes ids={['vulnerable_child']} /></>);
    fireEvent.click(screen.getByRole('button', { name: 'Неуспешность' }));
    expect(guide.onOpenSchema).toHaveBeenCalledWith('failure');
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'card_term', kind: 'schema' });
    fireEvent.click(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }));
    expect(guide.onOpenMode).toHaveBeenCalledWith('vulnerable_child');
  });

  it('повторный клик по тому же имени открывает запись снова', () => {
    inCard(<GuideTerm kind="mode" id="vulnerable_child">Уязвимый Ребёнок</GuideTerm>);
    const link = screen.getByRole('button', { name: 'Уязвимый Ребёнок' });
    fireEvent.click(link);
    fireEvent.click(link);
    expect(guide.onOpenMode).toHaveBeenCalledTimes(2);
  });

  it('техника и запрос идут в свои листы; домен схем ведёт на лист потребности', async () => {
    inCard(<><GuideTerm kind="technique" id="chairwork">Работа со стульями</GuideTerm><GuideTerm kind="concern" id="bpd">ПРЛ</GuideTerm><SelectedSchemas ids={['failure']} /></>);
    fireEvent.click(screen.getByRole('button', { name: 'Работа со стульями' }));
    expect(guide.onOpenTechnique).toHaveBeenCalledWith('chairwork');
    fireEvent.click(screen.getByRole('button', { name: 'ПРЛ' }));
    expect(await screen.findByText('лист запроса bpd')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button')[2]); // подпись домена над схемой
    expect(await screen.findByText(/лист потребности/)).toBeTruthy();
    expect(api.trackEvent).toHaveBeenLastCalledWith('guide_client_context_open', { from: 'card_term', kind: 'need' });
  });

  it('сверка с YSQ: имя схемы — ссылка на её запись', () => {
    const open = vi.fn();
    render(
      <GuideTermContext.Provider value={open}>
        <YsqCrossCheck ysqActiveIds={['failure']} latest={undefined} conceptSchemaIds={[]} />
      </GuideTermContext.Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Неуспешность' }));
    expect(open).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
  });

  it('сущность без записи в справочнике и имя вне карточки клиента — текст, не ссылка', () => {
    inCard(<GuideTerm kind="schema" id="нет_такой">Своя схема</GuideTerm>);
    expect(screen.getByText('Своя схема')).toBeTruthy();
    render(<SelectedSchemas ids={['failure']} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(hasGuideEntry({ kind: 'need', id: '' })).toBe(false);
    expect(hasGuideEntry({ kind: 'mode', id: 'нет' })).toBe(false);
  });
});

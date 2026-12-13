// @vitest-environment jsdom
// «Добавить» и «Убрать из концептуализации» из карточки клиента: запись дописана → плашка и данные карточки (detail) обновились без перезагрузки.
import { useEffect, useRef } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../../api', () => ({
  api: {
    getTherapyTasksForClient: vi.fn(), getTherapistNotes: vi.fn(), getConceptualization: vi.fn(),
    getTherapyClientData: vi.fn(), getClientSchemaNotes: vi.fn(), getClientModeNotes: vi.fn(),
    getTherapyClientHistory: vi.fn(), getClientDiary: vi.fn(), saveConceptualization: vi.fn(), trackEvent: vi.fn(),
    appendConceptualization: vi.fn(), removeFromConceptualization: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../../api';
import { useClientDetail } from '../useClientDetail';
import { DetailGuideScope } from './GuideClientScope';
import { GuideClientBadge } from './GuideClientBadge';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const CLIENT = {
  telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null,
  recentIndexHistory: [], relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [],
};
const concept = (patch: Record<string, unknown> = {}) => ({
  id: 1, therapistId: 1, clientId: 7, schemaIds: [], modeIds: [], concernIds: [], earlyExperience: null, unmetNeeds: null,
  triggers: null, copingStyles: null, goals: null, currentProblems: null, modeTransitions: null,
  modeLinks: [], schemaLinks: [], modeMapNodes: [], modeMapEdges: [], history: [], updatedAt: new Date().toISOString(), ...patch,
});

function Harness({ kind, id }: { kind: 'mode' | 'schema' | 'concern'; id: string }) {
  const detail = useClientDetail({ switchView: () => {}, setClients: () => {} });
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void detail.openClient(CLIENT as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!detail.selectedClient || detail.tabLoading) return <div>загрузка</div>;
  return (
    <DetailGuideScope detail={detail}>
      <GuideClientBadge kind={kind} id={id} />
      <output aria-label="в карточке">{[...detail.activeModeIds, ...detail.activeSchemaIds, ...detail.activeConcernIds].join(',')}</output>
    </DetailGuideScope>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of ['getTherapyTasksForClient', 'getClientSchemaNotes', 'getClientModeNotes', 'getTherapyClientHistory', 'getClientDiary']) mockApi[k].mockResolvedValue([]);
  mockApi.getTherapistNotes.mockResolvedValue({ notes: [], total: 0 });
  mockApi.getTherapyClientData.mockResolvedValue(null);
  mockApi.getConceptualization.mockResolvedValue(concept());
});
afterEach(cleanup);

describe('плашка листа в карточке клиента', () => {
  it.each([
    ['mode', 'demanding_critic', 'modeIds'],
    ['schema', 'failure', 'schemaIds'],
    ['concern', 'bpd', 'concernIds'],
  ] as const)('%s: кнопка дописывает запись, плашка и карточка обновляются', async (kind, id, field) => {
    mockApi.appendConceptualization.mockResolvedValue(concept({ [field]: [id] }));
    render(<Harness kind={kind} id={id} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Добавить в концептуализацию' }));
    expect(await screen.findByText('Есть в концептуализации Анна')).toBeTruthy();
    expect(mockApi.appendConceptualization).toHaveBeenCalledWith('aaaaaaah', { [field]: [id] });
    expect(api.trackEvent).toHaveBeenCalledWith('guide_concept_add', { kind, from: 'card' });
    expect(screen.getByLabelText('в карточке').textContent).toBe(id);
    expect(screen.queryByRole('button', { name: 'Добавить в концептуализацию' })).toBeNull();
  });

  it('запись уже есть: «Убрать из концептуализации» снимает её, плашка и карточка обновляются', async () => {
    mockApi.getConceptualization.mockResolvedValue(concept({ concernIds: ['depression'], modeIds: ['demanding_critic'] }));
    mockApi.removeFromConceptualization.mockResolvedValue(concept({ modeIds: ['demanding_critic'] }));
    render(<Harness kind="concern" id="depression" />);
    expect(await screen.findByText('Есть в концептуализации Анна')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Добавить в концептуализацию' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Убрать из концептуализации' }));
    expect(await screen.findByRole('button', { name: 'Добавить в концептуализацию' })).toBeTruthy();
    expect(mockApi.removeFromConceptualization).toHaveBeenCalledWith('aaaaaaah', { concernIds: ['depression'] });
    expect(api.trackEvent).toHaveBeenCalledWith('guide_concept_remove', { kind: 'concern', from: 'card' });
    expect(screen.getByLabelText('в карточке').textContent).toBe('demanding_critic');
    expect(screen.queryByRole('button', { name: 'Выйти из контекста клиента' })).toBeNull(); // в карточке выхода нет
  });

  it('сбой записи: сообщение, плашка не меняется', async () => {
    mockApi.appendConceptualization.mockRejectedValue(new Error('x'));
    render(<Harness kind="mode" id="demanding_critic" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Добавить в концептуализацию' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(mockApi.appendConceptualization).toHaveBeenCalledTimes(1);
    expect(api.trackEvent).not.toHaveBeenCalled();
  });
});

// @vitest-environment jsdom
// CL20: раскрытая запись клиента — чипы её схем и режима; чип открывает лист справочника тем же путём, что имена в карточке.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ClientDetail } from './clientSheetTypes';
import { ClientNotesTab } from './ClientNotesTab';
import { GuideTermScope } from './guide/GuideTermScope';
import { noteTerms } from './noteTerms';

const guide = vi.hoisted(() => ({ onOpenMode: vi.fn(), onOpenSchema: vi.fn(), onOpenTechnique: vi.fn() }));
vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('./guide/useConceptGuide', () => ({ useConceptGuide: () => ({ actions: guide, sheets: null, planFrom: undefined }) }));
vi.mock('./guide/GuideClientScope', () => ({ DetailGuideScope: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

const detail = { clientTasks: [], selectedClient: { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } } as unknown as ClientDetail;

beforeEach(() => vi.clearAllMocks());

describe('ClientNotesTab: переходы из записи (CL20)', () => {
  it('чип режима в раскрытой записи дневника открывает лист режима', () => {
    render(<GuideTermScope detail={detail}><ClientNotesTab onAssign={() => {}} clientSchemaNotesData={[]} clientModeNotesData={[]}
      clientDiary={[{ type: 'mode', date: '2026-11-29', modeId: 'vulnerable_child', excerpt: 'было страшно' }]} /></GuideTermScope>);
    expect(document.querySelector('.tn-terms')).toBeNull();
    fireEvent.click(screen.getByText('Дневник режимов'));
    const chip = document.querySelector('.tn-terms button')!;
    expect(chip.textContent).toBe('Уязвимый Ребёнок');
    fireEvent.click(chip);
    expect(guide.onOpenMode).toHaveBeenCalledWith('vulnerable_child');
  });

  it('чипы — все схемы записи без повторов, неизвестный id — без чипа', () => {
    expect(noteTerms(['failure', 'failure', 'нет_такой'], 'vulnerable_child').map((t) => `${t.kind}:${t.id}`))
      .toEqual(['schema:failure', 'mode:vulnerable_child']);
    expect(noteTerms()).toEqual([]);
  });
});

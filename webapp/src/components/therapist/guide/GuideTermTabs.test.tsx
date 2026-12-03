// @vitest-environment jsdom
// Вкладки карточки клиента: имя схемы, режима, потребности и техники из данных открывает запись справочника.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ModeMapNode } from '../../../api';
import type { SessionWorkItem } from '../../../../../shared/src/therapy/sessionWork/types';
import { TECHNIQUE_WORK } from '../../../../../shared/src/therapy/sessionWork/fields';
import { workSummary } from '../../../../../shared/src/therapy/sessionWork/workSummary';
import { NodeGuideLink } from '../../modeMap/NodeGuideLink';
import { OverviewEntries } from '../ClientOverviewParts';
import { diaryPreview } from '../clientOverviewModel';
import { NoteCard } from '../NoteCard';
import { buildNoteItems } from '../notesModel';
import { SessionWorkList } from '../SessionWorkList';
import { TaskTitleText } from '../TaskTitleText';
import { YSQDynamics } from '../YSQDynamics';
import { YSQTable } from '../YSQTable';
import type { YsqRow } from '../ysqRows';
import { GuideTermContext } from './guideTermContext';

afterEach(cleanup);

const open = vi.fn();
const inCard = (node: React.ReactNode) => { open.mockClear(); return render(<GuideTermContext.Provider value={open}>{node}</GuideTermContext.Provider>); };
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const TECHNIQUE = Object.keys(TECHNIQUE_WORK)[0];
const work = (over: Partial<SessionWorkItem>): SessionWorkItem => ({ id: 'w1', kind: 'custom', customName: 'Своё дело', modeIds: [], schemaIds: [], needIds: [], fields: {}, ...over });
const ysqRow = { id: 'failure', name: 'Неуспешность', needId: 'autonomy', active: true, barPct: 50, prevBarPct: null, avgLabel: '4,0', pct: 60, delta: null } as unknown as YsqRow;

describe('имена во вкладках карточки клиента — ссылки на справочник', () => {
  it('«Сессии»: метки режима, схемы и потребности и название техники; свой режим и «Своё» — текст', () => {
    inCard(<SessionWorkList
      work={[work({ kind: 'technique', refId: TECHNIQUE, customName: undefined, modeIds: ['vulnerable_child', 'custom-1'], schemaIds: ['failure'], needIds: ['attachment'] }), work({ id: 'w2' })]}
      customModes={[{ id: 'custom-1', name: 'Мой режим' }]}
    />);
    click('Уязвимый Ребёнок');
    expect(open).toHaveBeenLastCalledWith({ kind: 'mode', id: 'vulnerable_child' });
    click('Неуспешность');
    expect(open).toHaveBeenLastCalledWith({ kind: 'schema', id: 'failure' });
    click(TECHNIQUE_WORK[TECHNIQUE as keyof typeof TECHNIQUE_WORK].name);
    expect(open).toHaveBeenLastCalledWith({ kind: 'technique', id: TECHNIQUE });
    expect(screen.getAllByRole('button')).toHaveLength(4); // + потребность
    expect(screen.getByText('Мой режим').closest('button')).toBeNull();
    expect(screen.getByText('Своё дело').closest('button')).toBeNull();
  });

  it('сводка «Что было сделано» несёт id техники для ссылки', () => {
    const { done } = workSummary([{ day: '2026-11-01', rows: [{ source: 'work', day: '2026-11-01', noteId: 1, item: work({ kind: 'technique', refId: TECHNIQUE, customName: undefined }) }] }]);
    expect(done[0]).toMatchObject({ kind: 'technique', refId: TECHNIQUE });
  });

  it('YSQ: имя схемы в таблице и в легенде динамики', () => {
    inCard(<YSQTable rows={[ysqRow]} hasPrev={false} />);
    click('Неуспешность');
    expect(open).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
    cleanup();
    const run = (id: number) => ({ id, completedAt: `2026-10-0${id}T10:00:00Z`, scores: [{ id: 'failure', pct5plus: 70, avg: 4 }] });
    inCard(<YSQDynamics chronHist={[run(1), run(2)] as never} top={[ysqRow]} />);
    click('Неуспешность');
    expect(open).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
  });

  it('«Заметки»: заголовок записи — ссылка, строка при этом не раскрывается; благодарность и неизвестный id — текст', () => {
    const items = buildNoteItems(
      [{ type: 'mode', date: '2026-11-01', modeId: 'vulnerable_child', excerpt: '' }, { type: 'gratitude', date: '2026-11-01', excerpt: '' }],
      [{ schemaId: 'failure' } as never, { schemaId: 'нет_такой' } as never], [],
    );
    const onToggle = vi.fn();
    inCard(<>{items.map((item) => <NoteCard key={item.key} item={item} expanded={false} onToggle={onToggle} />)}</>);
    click('Уязвимый Ребёнок');
    click('Неуспешность');
    expect(open.mock.calls).toEqual([[{ kind: 'mode', id: 'vulnerable_child' }], [{ kind: 'schema', id: 'failure' }]]);
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByText('Благодарность').closest('button')).toBeNull();
    expect(screen.getByText('нет_такой').closest('button')).toBeNull();
  });

  it('«Обзор»: заголовок последней записи — схема или режим', () => {
    inCard(<OverviewEntries entries={diaryPreview([{ type: 'schema', date: '2026-11-01', schemaIds: ['failure', 'abandonment'], excerpt: '' }])} onAll={vi.fn()} />);
    click('Неуспешность +1');
    expect(open).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
  });

  it('«Задания»: в «Карточка схемы/режима: …» имя — ссылка (и у старого формата); своё задание — текст', () => {
    inCard(<><TaskTitleText task={{ type: 'mode_intro', text: 'vulnerable_child' }} /><TaskTitleText task={{ type: 'custom', text: 'failure' }} /><TaskTitleText task={{ type: 'custom', text: 'Дышать' }} /></>);
    click('Уязвимый Ребёнок');
    expect(open).toHaveBeenLastCalledWith({ kind: 'mode', id: 'vulnerable_child' });
    click('Неуспешность');
    expect(open).toHaveBeenLastCalledWith({ kind: 'schema', id: 'failure' });
    expect(screen.getByText(/Дышать/).closest('button')).toBeNull();
  });

  it('«Карта режимов»: панель фигуры ведёт к записи режима, схемы и потребности; своя фигура и карта вне карточки — без строки', () => {
    const node = (type: ModeMapNode['type'], data: Partial<ModeMapNode['data']>) => ({ id: 'n', type, position: { x: 0, y: 0 }, data: { label: 'x', ...data } }) as ModeMapNode;
    inCard(<><NodeGuideLink node={node('child', { modeId: 'vulnerable_child' })} /><NodeGuideLink node={node('schema', { schemaId: 'failure' })} /><NodeGuideLink node={node('need', { needId: 'attachment' })} /><NodeGuideLink node={node('custom', { modeId: 'custom-1' })} /></>);
    click('Режим в справочнике →');
    expect(open).toHaveBeenLastCalledWith({ kind: 'mode', id: 'vulnerable_child' });
    click('Схема в справочнике →');
    expect(open).toHaveBeenLastCalledWith({ kind: 'schema', id: 'failure' });
    click('Потребность в справочнике →');
    expect(open).toHaveBeenLastCalledWith({ kind: 'need', id: 'attachment' });
    expect(screen.getAllByRole('button')).toHaveLength(3);
    cleanup();
    render(<NodeGuideLink node={node('child', { modeId: 'vulnerable_child' })} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

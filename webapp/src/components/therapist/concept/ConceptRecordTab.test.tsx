// @vitest-environment jsdom
// «Схемы» и «Режимы» вкладки: карточки групп справочника со словами клиента; запись открывается по тапу,
// «+ Добавить …» раскрывает прежний выбор из всех схем или режимов.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptRecordTab } from './ConceptRecordTab';
import { ConceptPaperProvider } from './ConceptPaperProvider';
import type { RecordGroup } from './conceptTabModel';
import { makeClientDetail, partialConcept } from '../clientDetail.test-helpers';

afterEach(() => cleanup());

const GROUPS: RecordGroup[] = [{
  id: 'impaired_autonomy', title: 'Нарушенная автономия', hint: 'Неуспешность',
  items: [{ kind: 'schema', id: 'failure', term: 'Неуспешность', name: 'Неуспешность', title: 'Неуспешность', sub: 'Я хуже других', note: 'Я хуже других', group: 'Нарушенная автономия', alias: '', filled: true }],
}];
const detail = () => makeClientDetail({ activeSchemaIds: ['failure'], concept: partialConcept({ schemaIds: ['failure'] }) });

describe('ConceptRecordTab', () => {
  it('группа раскрывается тапом: запись со словами клиента, без метки «у клиента»; тап по записи открывает её', () => {
    const onOpen = vi.fn();
    render(<ConceptPaperProvider><ConceptRecordTab kind="schema" groups={GROUPS} detail={detail()} onOpen={onOpen} /></ConceptPaperProvider>);
    expect(screen.queryByText('Я хуже других')).toBeNull();
    fireEvent.click(screen.getByText('Нарушенная автономия'));
    expect(screen.getByText('Я хуже других')).toBeTruthy();
    expect(screen.queryByText('у клиента')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность\s*Я хуже других/ }));
    expect(onOpen).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
  });

  it('«+ Добавить схему» раскрывает все схемы: чип зовёт toggleSchemaId, «Готово» сворачивает', () => {
    const d = detail();
    render(<ConceptPaperProvider><ConceptRecordTab kind="schema" groups={GROUPS} detail={d} onOpen={vi.fn()} /></ConceptPaperProvider>);
    expect(screen.queryByRole('region', { name: 'Все схемы' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Добавить схему' }));
    fireEvent.click(screen.getByRole('button', { name: 'Эмоциональная скованность' }));
    expect(d.toggleSchemaId).toHaveBeenCalledWith('emotional_inhibition');
    fireEvent.click(screen.getByRole('button', { name: 'Готово' }));
    expect(screen.queryByRole('region', { name: 'Все схемы' })).toBeNull();
  });

  it('режимы без записей с `adding` — выбор раскрыт сразу, клик зовёт toggleModeId', () => {
    const d = makeClientDetail({ activeModeIds: [] });
    render(<ConceptPaperProvider><ConceptRecordTab kind="mode" groups={[]} detail={d} onOpen={vi.fn()} adding /></ConceptPaperProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Сердитый Ребёнок/ }));
    expect(d.toggleModeId).toHaveBeenCalledWith('angry_child');
  });
});

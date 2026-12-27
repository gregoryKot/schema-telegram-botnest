// @vitest-environment jsdom
// «Цикл режимов» в бланке: переходы строками с названиями режимов; пусто — приглашение, тап раскрывает поле.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptBlankText } from './ConceptBlankText';
import { cycleLines } from './conceptCycleModel';
import type { RecordGroup, RecordItem } from './conceptTabModel';
import type { ClientDetail } from '../clientSheetTypes';
import { makeClientDetail } from '../clientDetail.test-helpers';

afterEach(() => cleanup());

const critic = { kind: 'mode', id: 'punitive_critic', term: 'Карающий Критик', name: '', title: '', sub: '', note: '', group: '', alias: 'Судья', filled: true } as RecordItem;
const modes: RecordGroup[] = [{ id: 'critic', title: '', hint: '', items: [critic] }];
const detail = (modeTransitions: string, patchConcept = vi.fn()): ClientDetail =>
  makeClientDetail({ localConcept: { modeTransitions } as never, patchConcept } as never);
const cycle = (d: ClientDetail) => render(
  <ConceptBlankText detail={d} field="modeTransitions" title="Цикл режимов" add="+ переход: Режим → Режим" toLines={(t) => cycleLines(t, modes)} />,
);

describe('ConceptBlank: Цикл режимов', () => {
  it('рисует переходы строками, узнанный режим — названием', () => {
    cycle(detail('судья → уход в себя\nкритика -> замирает'));
    expect(screen.getByText('Карающий Критик → уход в себя')).toBeTruthy();
    expect(screen.getByText('критика → замирает')).toBeTruthy();
  });

  it('пусто — приглашение; тап раскрывает поле, текст сохраняется в modeTransitions', () => {
    const patchConcept = vi.fn();
    cycle(detail('  ', patchConcept));
    fireEvent.click(screen.getByRole('button', { name: 'Добавить: Цикл режимов' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Судья → Аня' } });
    expect(patchConcept).toHaveBeenCalledWith({ modeTransitions: 'Судья → Аня' });
  });

  it('длинный текст свёрнут, нажатие по нему по-прежнему открывает правку', () => {
    cycle(detail('слово '.repeat(80)));
    expect(screen.getByRole('button', { name: 'Показать целиком: Цикл режимов' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Изменить: Цикл режимов' }));
    expect(screen.getByRole('textbox')).toBeTruthy();
  });
});

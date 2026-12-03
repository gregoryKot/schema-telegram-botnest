// @vitest-environment jsdom
// Одни данные — два вида: запись про схему и режим клиента правится в «Полях» тем же путём (patchConcept),
// что в виде «Схема», и видна там, где её читает граф (clientConceptLinks → источник графа).
import { useEffect, useState } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptRecordRows } from './concept/ConceptRecordRows';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { clientConceptLinks } from './useClientConceptGraph';
import type { ClientDetail } from './clientSheetTypes';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(() => cleanup());

type Local = ClientDetail['localConcept'];
const probe: { detail: ClientDetail | null } = { detail: null };

// Состояние черновика — как в useClientDetail: patchConcept дописывает поля в localConcept.
function Harness({ initial, kind }: { initial: Local; kind: 'schema' | 'mode' }) {
  const [local, setLocal] = useState<Local>(initial);
  const detail = makeClientDetail({
    activeSchemaIds: ['failure'],
    activeModeIds: ['punitive_critic'],
    localConcept: local,
    patchConcept: (p) => setLocal((l) => ({ ...l, ...p })),
  });
  useEffect(() => { probe.detail = detail; });
  return <ConceptPaperProvider><ConceptRecordRows detail={detail} kind={kind} /></ConceptPaperProvider>;
}
const BASE: Local = { schemaIds: ['failure'], modeIds: ['punitive_critic'] };
const graphLinks = () => clientConceptLinks(probe.detail!).source;

describe('ConceptRecordRows: схемы', () => {
  it('запись из графа видна строкой-превью в «Полях»', () => {
    const schemaLinks = [{ schemaId: 'failure', belief: 'Я всё делаю не так', origin: '', needIds: [], done: [] }];
    render(<Harness initial={{ ...BASE, schemaLinks } as Local} kind="schema" />);
    expect(screen.getByText('Я всё делаю не так')).toBeTruthy();
  });

  it('пустая запись — только название, редактор свёрнут', () => {
    render(<Harness initial={BASE} kind="schema" />);
    expect(screen.getByRole('button', { name: /Неуспешность/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Во что человек верит')).toBeNull();
  });

  it('вписал в «Полях» → источник графа содержит и превью обновилось', () => {
    render(<Harness initial={BASE} kind="schema" />);
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    fireEvent.change(screen.getByLabelText('Во что человек верит'), { target: { value: 'Я не справлюсь' } });
    expect(graphLinks().schemaLinks.find((l) => l.schemaId === 'failure')?.belief).toBe('Я не справлюсь');
    fireEvent.click(screen.getByRole('button', { name: 'Готово' }));
    expect(screen.getByText('Я не справлюсь')).toBeTruthy();
  });

  it('«Убрать схему» снимает её из выбранных тем же путём, что в графе', () => {
    render(<Harness initial={BASE} kind="schema" />);
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Убрать схему из концептуализации' }));
    expect(graphLinks().schemaIds).not.toContain('failure');
  });
});

describe('ConceptRecordRows: режимы', () => {
  it('«Откуда режим», вписанное в «Полях», уходит в источник графа', () => {
    render(<Harness initial={BASE} kind="mode" />);
    fireEvent.click(screen.getByRole('button', { name: /Карающий Критик/ }));
    fireEvent.change(screen.getByLabelText('Откуда режим'), { target: { value: 'Голос отца' } });
    expect(graphLinks().modeLinks.find((l) => l.modeId === 'punitive_critic')?.origin).toBe('Голос отца');
  });
});

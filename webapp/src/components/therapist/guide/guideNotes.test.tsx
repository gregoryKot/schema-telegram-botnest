// @vitest-environment jsdom
// Оговорки на листах справочника: «не цитаты из книг» под репликами и заданиями, «вывод составителей» — только у
// неофициального режима с каналами без ссылки. Содержание — фикстура.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ModeGuideSheet } from './ModeGuideSheet';
import { COMPILED_PRACTICE_NOTE, SAMPLE_WORDING_NOTE } from '../../../../../shared/src/schemaTherapy/guide/guideNotes';
import { FIXTURE_GUIDE, FIXTURE_VIEW } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide.fixture';

const show = (modeId: string) => render(
  <MemoryRouter>
    <ModeGuideSheet modeName="Режим" view={{ ...FIXTURE_VIEW, guide: { ...FIXTURE_GUIDE, modeId, voice: ['Я рядом.'] } }} onOpenTechnique={() => {}} onClose={() => {}} />
  </MemoryRouter>,
);
// Вкладки листа скрыты hidden="until-found": строки считаются по всем вкладкам.
const count = (text: string) => [...document.querySelectorAll('.gd-note')].filter((p) => p.textContent === text).length;

describe('оговорки листа режима', () => {
  it('официальный режим: по одной строке «не цитаты» под репликами и заданиями, «вывода составителей» нет', () => {
    show('vulnerable_child');
    expect(count(SAMPLE_WORDING_NOTE)).toBe(2);
    expect(count(COMPILED_PRACTICE_NOTE)).toBe(0);
  });

  it('неофициальный режим с каналами без ссылки: одна строка «вывод составителей»', () => {
    show('passive_resistor');
    expect(count(COMPILED_PRACTICE_NOTE)).toBe(1);
  });
});

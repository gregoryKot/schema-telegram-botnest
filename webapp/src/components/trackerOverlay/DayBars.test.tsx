// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { DayBars } from './DayBars';
import { NEED_DATA_PAPER } from '../art/paper';
import type { Need } from '../../types';

afterEach(cleanup);

const NEEDS: Need[] = [
  { id: 'attachment', emoji: '', title: 'Привязанность', chartLabel: 'Привяз.' },
  { id: 'autonomy', emoji: '', title: 'Автономия', chartLabel: 'Автон.' },
];
// Порядок на экране не совпадает с NEED_ORDER: цвет идёт за потребностью, а не за местом.
const SWAPPED: Need[] = [
  { id: 'limits', emoji: '', title: 'Самоконтроль', chartLabel: 'Гран.' },
  { id: 'attachment', emoji: '', title: 'Привязанность', chartLabel: 'Привяз.' },
];
const v = (el: HTMLElement) => Number(el.style.getPropertyValue('--v'));

describe('DayBars', () => {
  it('длина полосы растёт с оценкой, подпись — полное название', () => {
    const { container } = render(<DayBars needs={NEEDS} ratings={{ attachment: 10, autonomy: 4 }} focus={[]} />);
    const [a, b] = Array.from(container.querySelectorAll<HTMLElement>('.tq-bar-col'));
    expect(v(a)).toBe(1);
    expect(v(b)).toBe(0.4);
    expect(container.querySelectorAll('.tq-bar-cap')[0].textContent).toBe('Привязанность');
    expect(screen.getByLabelText('Автономия: Мало')).toBeTruthy();
  });

  it('цвет своей потребности — только у тех, о ком заголовок; остальные тихие', () => {
    const { container } = render(<DayBars needs={SWAPPED} ratings={{ limits: 6, attachment: 3 }} focus={['attachment']} />);
    const [limits, attachment] = Array.from(container.querySelectorAll<HTMLElement>('.tq-bar-col'));
    expect(limits.style.getPropertyValue('--bar')).toBe('');
    expect(attachment.style.getPropertyValue('--bar')).toBe(NEED_DATA_PAPER[0]);
  });

  it('без оценки — пустой паз: доля 0, без цвета, «нет оценки»', () => {
    const { container } = render(<DayBars needs={NEEDS} ratings={{ attachment: 6 }} focus={['autonomy']} />);
    const empty = container.querySelectorAll<HTMLElement>('.tq-bar-col')[1];
    expect(v(empty)).toBe(0);
    expect(empty.classList.contains('is-rated')).toBe(false);
    expect(screen.getByLabelText('Автономия: нет оценки')).toBeTruthy();
  });
});

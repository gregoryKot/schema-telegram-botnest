// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { DiaryBar } from './DiaryBar';

const counts = { all: 3, tracker: 0, case: 3, diary: 0 };
const bar = (p: Partial<Parameters<typeof DiaryBar>[0]>) =>
  render(<DiaryBar filter="all" counts={counts} onFilter={() => {}} loading={false} streak={null} {...p} />).container;

describe('DiaryBar — место под числа и серию', () => {
  it('пока грузится — плашки вместо чисел и на месте строки серии', () => {
    const c = bar({ loading: true, counts: null });
    expect(c.querySelectorAll('.lt-count-wait')).toHaveLength(4);
    expect(c.querySelector('.cd-bar-meta .skel')).not.toBeNull();
  });

  it('загружено без серии — плашек нет, строка остаётся на месте', () => {
    const c = bar({});
    expect(c.querySelector('.skel')).toBeNull();
    expect(c.querySelector('.cd-bar-meta')).not.toBeNull();
  });

  it('«Поделиться» стоит в строке вкладок, а не отдельной строкой под ними; серия читается целиком', () => {
    const c = bar({ streak: '5 дней подряд. Сбиться — не страшно.', share: <button type="button">Поделиться дневником</button> });
    expect(c.querySelector('.cd-bar > button')).not.toBeNull();
    expect(c.querySelector('.cd-streak')?.textContent).toBe('5 дней подряд. Сбиться — не страшно.');
  });
});

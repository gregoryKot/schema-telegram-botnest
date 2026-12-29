// @vitest-environment jsdom
// Силуэты разделов (b04): по адресу — силуэт того экрана, что откроется (не три серые карточки на
// всё), без текста и выдуманных данных: знак трекера — пустыми полосками, как у неоценённого дня.
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MobileNavSkeleton, SectionSkeleton } from './ShellSkeletons';
import { ENTITY_LOOK } from '../../../shared/src/theme/entityLook';

vi.mock('../auth/authContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const shape = (pathname: string, therapistMode = false) =>
  render(<SectionSkeleton pathname={pathname} therapistMode={therapistMode} />).container.firstElementChild!;

describe('SectionSkeleton', () => {
  it.each([
    ['/today', false, 'today-skeleton'],
    ['/more', false, 'more-skeleton'],
    ['/diary', false, 'diary-skeleton'],
    ['/practice', false, 'practice-skeleton'],
    ['/cabinet/today', true, 'therapist-today-skeleton'],
    ['/cabinet/guide', true, 'guide-skeleton'],
    ['/cabinet/annapeka', true, 'client-card-skeleton'],
    ['/cabinet/annapeka/concept', true, 'client-card-skeleton'],
  ])('%s → %s', (path, therapist, testId) => {
    expect(shape(path, therapist).getAttribute('data-testid')).toBe(testId);
  });

  it.each([['/profile', false], ['/cabinet/tasks', true]])(
    '%s → общий силуэт раздела во всю ширину колонки', (path, therapist) => {
      const el = shape(path, therapist);
      expect(el.getAttribute('data-testid')).toBeNull();
      expect(el.classList.contains('sks-screen')).toBe(true);
    });

  it('«Клиенты» впервые — настоящий заголовок и одна тихая плитка, списка не обещаем', () => {
    const el = shape('/cabinet', true);
    expect(el.textContent).toContain('Клиенты');
    expect(el.querySelectorAll('.sks-neutral')).toHaveLength(1);
  });

  it('«Практики»: герой дыхания на бумаге дыхания, квадраты по порядку раздела, бенто без оттенка', () => {
    const el = shape('/practice');
    const hue = (n: Element | null) => (n as HTMLElement | null)?.style.getPropertyValue('--h');
    expect(hue(el.querySelector('.cpk-hero'))).toBe(String(ENTITY_LOOK.breathing.hue));
    const squares = [ENTITY_LOOK.grounding, ENTITY_LOOK.stop, ENTITY_LOOK.sos].map((l) => String(l.hue));
    expect(Array.from(el.querySelectorAll('.cpk-squares > .pp-square'), hue)).toEqual(squares);
    const tiles = el.querySelectorAll('.cpk-lib > .cpk-ex');
    expect(tiles.length).toBeGreaterThan(0);
    expect(Array.from(tiles).every((t) => !t.classList.contains('pp-paper') && hue(t) === '')).toBe(true);
  });

  it('«Сегодня»: знак трекера пустыми полосками — пять мест, ни одной оценки', () => {
    const marks = shape('/today').querySelectorAll('svg.pp-art rect');
    expect(marks).toHaveLength(5);
    expect(Array.from(marks).every(r => r.getAttribute('data-rated') === 'no')).toBe(true);
  });

  it('в силуэтах клиента нет текста — только плашки', () => {
    for (const [p, t] of [['/today', false], ['/more', false], ['/practice', false]] as const) {
      expect(shape(p, t).textContent).toBe('');
    }
  });
});

describe('MobileNavSkeleton', () => {
  it('у клиента три места, у терапевта — сама панель, которая не нажимается', () => {
    expect(render(<MobileNavSkeleton therapist={false} />).container.querySelectorAll('.sks-mobile-nav-item')).toHaveLength(3);
    const nav = render(<MemoryRouter><MobileNavSkeleton therapist /></MemoryRouter>).container;
    expect(nav.querySelector('[inert]')?.textContent).toContain('Справочник');
  });
});

describe('силуэт для диктора', () => {
  it('общий силуэт раздела назван «Загрузка»', () => {
    expect(shape('/profile').getAttribute('aria-label')).toBe('Загрузка');
  });
});

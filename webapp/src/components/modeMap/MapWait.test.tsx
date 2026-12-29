// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { ModeMapConceptContext, type ClientConceptState } from './clientConceptContext';

let measured = false;
vi.mock('@xyflow/react', () => ({ useNodesInitialized: () => measured }));
import { MapWait } from './MapWait';

const ui = (concept: ClientConceptState, empty = false) => <ModeMapConceptContext.Provider value={concept}><MapWait empty={empty} /></ModeMapConceptContext.Provider>;
const waiting = () => screen.queryByTestId('mm-skeleton') !== null;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('MapWait', () => {
  beforeEach(() => { vi.useFakeTimers(); measured = false; });
  afterEach(() => { vi.useRealTimers(); });

  it('силуэт держится, пока нет режимов клиента и замера фигур, и больше не возвращается', () => {
    const { rerender } = render(ui(null));
    measured = true;
    rerender(ui(null));
    pass(100);
    expect(waiting()).toBe(true);
    rerender(ui('failed')); // сбой палитра покажет словами
    pass(34);
    expect(waiting()).toBe(false);
    rerender(ui(null));
    expect(waiting()).toBe(false);
  });

  it('пустая карта замера не ждёт', () => {
    render(ui('failed', true));
    pass(34);
    expect(waiting()).toBe(false);
  });

  it('ответ не пришёл — редактор открывается через полторы секунды', () => {
    render(ui(null));
    pass(1499);
    expect(waiting()).toBe(true);
    pass(1);
    expect(waiting()).toBe(false);
  });
});

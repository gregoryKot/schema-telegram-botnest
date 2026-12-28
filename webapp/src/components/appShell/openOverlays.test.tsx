// @vitest-environment jsdom
// Одно состояние «что открыто»: открыл лист → «Назад» → тот же экран, открытого не осталось.
import { describe, it, expect, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useOverlays } from './useOverlays';
import { PROFILE_REFRESH, TODAY_REFRESH } from './openOverlays';

afterEach(cleanup);

function Sheet({ onClose }: { onClose: () => void }) {
  useHistorySheet(onClose);
  return <div>лист</div>;
}

function Harness() {
  const ov = useOverlays();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (<>
    <div data-testid="screen">{pathname}</div>
    <div data-testid="any">{String(ov.anyOpen)}</div>
    <button onClick={() => ov.setShowSosCard(true)}>открыть</button>
    <button onClick={() => navigate(-1)}>назад</button>
    {ov.showSosCard && <Sheet onClose={() => ov.setShowSosCard(false)} />}
  </>);
}

describe('openOverlays', () => {
  it('открыл → закрыл «Назад» → тот же экран', async () => {
    render(<MemoryRouter initialEntries={['/today', '/diary']}><Harness /></MemoryRouter>);
    fireEvent.click(screen.getByText('открыть'));
    expect(screen.getByTestId('any').textContent).toBe('true');
    fireEvent.click(screen.getByText('назад'));
    await waitFor(() => expect(screen.queryByText('лист')).toBeNull());
    expect(screen.getByTestId('screen').textContent).toBe('/diary');
    expect(screen.getByTestId('any').textContent).toBe('false');
  });

  it('каждый вид оверлея попадает в anyOpen, в том числе палитра и праздник', () => {
    const { result } = renderHook(() => useOverlays());
    const cases: [() => void, () => void][] = [
      [() => result.current.setCmdOpen(true), () => result.current.setCmdOpen(false)],
      [() => result.current.setCelebrationStreak(3), () => result.current.setCelebrationStreak(null)],
      [() => result.current.setQuickAction('case'), () => result.current.setQuickAction(null)],
      [() => result.current.setShowSettings(true), () => result.current.setShowSettings(false)],
    ];
    for (const [open, close] of cases) {
      act(open);
      expect(result.current.anyOpen).toBe(true);
      act(close);
      expect(result.current.anyOpen).toBe(false);
    }
  });

  it('два оверлея разом: закрытие верхнего не закрывает нижний; подмножества различаются', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => { result.current.setShowPlans(true); result.current.setShowSosCard(true); });
    expect(result.current.isOpen(PROFILE_REFRESH)).toBe(true);
    expect(result.current.isOpen(TODAY_REFRESH)).toBe(false);
    act(() => result.current.setShowSosCard(false));
    expect(result.current.showPlans).toBe(true);
  });

  it('праздник виден только когда поверх раздела больше ничего нет', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => { result.current.setShowPlans(true); result.current.setCelebrationStreak(3); });
    expect(result.current.celebrationVisible).toBe(false);
    act(() => result.current.setShowPlans(false));
    expect(result.current.celebrationVisible).toBe(true);
  });

  it('сеттеры стабильны между рендерами', () => {
    const { result } = renderHook(() => useOverlays());
    const before = result.current.setCmdOpen;
    act(() => result.current.setCmdOpen(true));
    expect(result.current.setCmdOpen).toBe(before);
  });
});

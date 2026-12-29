// @vitest-environment jsdom
// Экран запомнился → силуэт поставил то же самое: подписи интерфейса настоящие, данные клиента — полосами, в память не попали.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Ghost } from './Ghost';
import { rememberShape } from './shapeMemory';

const box = { x: 10, y: 20, left: 10, top: 20, right: 110, bottom: 40, width: 100, height: 20 } as DOMRect;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(80);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box);
  Range.prototype.getClientRects = () => [box] as unknown as DOMRectList;
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('подпись — текстом, имя клиента — полосой', () => {
  document.body.innerHTML = '<div id="root"><h2>Прошлые сессии</h2><p>Анна Крылова</p></div>';
  const stop = rememberShape(document.getElementById('root'));
  vi.advanceTimersByTime(400);
  stop?.();
  expect(localStorage.getItem('cabinet_shapes')).not.toContain('Анна');
  const { container } = render(<Ghost part="page">впервые</Ghost>);
  expect(container.textContent).toBe('Прошлые сессии');
  expect(container.querySelectorAll('.skel')).toHaveLength(1);
});

it('экран не открывали — запасной вид', () => {
  expect(render(<Ghost part="map">впервые</Ghost>).container.textContent).toBe('впервые');
});

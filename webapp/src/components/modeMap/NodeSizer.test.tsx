// @vitest-environment jsdom
// Ручки размера: в редакторе у выбранной фигуры есть, у клиента (без действий редактора) нет;
// сохранённый размер виден в обоих.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ReactFlow, ReactFlowProvider } from '@xyflow/react';
import { renderCanvas, mmNode } from '../ModeMapCanvas.test-helpers';
import { installFlowTestPolyfills } from '../../test-support/renderWithFlow';
import { NODE_TYPES } from '../modeMapRegistry';

beforeEach(() => { installFlowTestPolyfills(); localStorage.clear(); });
afterEach(() => cleanup());

const sized = { label: 'Здоровый Взрослый', size: { w: 260, h: 150 } };
const paperOf = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"] .mm2-n`) as HTMLElement;

describe('NodeSizer', () => {
  it('редактор: у выбранной фигуры четыре ручки, у невыбранной — ни одной', () => {
    const { container } = renderCanvas({
      initialNodes: [{ ...mmNode('h', 'healthy', sized), selected: true }, mmNode('c', 'critic')],
    });
    expect(container.querySelectorAll('[data-id="h"] .mm2-rs-handle')).toHaveLength(4);
    expect(container.querySelectorAll('[data-id="c"] .mm2-rs-handle')).toHaveLength(0);
    expect(paperOf(container, 'h').style.width).toBe('260px');
    expect(paperOf(container, 'h').className).toContain('is-sized');
  });

  it('карта у клиента: размер тот же, ручек нет даже у выделенной', () => {
    const { container } = render(
      <ReactFlowProvider>
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow defaultNodes={[{ ...mmNode('h', 'healthy', sized), selected: true }, mmNode('t', 'trigger', { size: { w: 300, h: 90 } })]}
            nodeTypes={NODE_TYPES as never} elementsSelectable={false} />
        </div>
      </ReactFlowProvider>,
    );
    expect(container.querySelectorAll('.mm2-rs-handle')).toHaveLength(0);
    expect(paperOf(container, 'h').style.width).toBe('260px');
    expect(paperOf(container, 't').style.minHeight).toBe('90px');
  });
});

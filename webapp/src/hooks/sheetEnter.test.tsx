// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { sheetEnter } from './openSheets';

const Skel = () => <div ref={sheetEnter} data-testid="skel" />;
const Sheet = () => <div ref={sheetEnter} data-testid="sheet" />;
const tick = () => Promise.resolve();

describe('sheetEnter', () => {
  afterEach(async () => { cleanup(); await tick(); });

  it('новый лист и лист поверх листа входят мягко', async () => {
    const { getByTestId, rerender } = render(<><Skel /></>);
    expect(getByTestId('skel').hasAttribute('data-enter')).toBe(true);
    await tick();
    rerender(<><Skel /><Sheet /></>);
    expect(getByTestId('sheet').hasAttribute('data-enter')).toBe(true);
  });

  it('смена скелетона листом не проигрывает вход второй раз, следующее открытие — проигрывает', async () => {
    const { getByTestId, rerender } = render(<Skel />);
    rerender(<Sheet />);
    expect(getByTestId('sheet').hasAttribute('data-enter')).toBe(false);
    await tick();
    rerender(<></>);
    await tick();
    rerender(<Skel />);
    expect(getByTestId('skel').hasAttribute('data-enter')).toBe(true);
  });
});

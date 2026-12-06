// @vitest-environment jsdom
// Трап полноэкранного листа: Tab по кругу, смена шага (ветки рендера) не теряет открыватель,
// закрытие возвращает на него фокус.
import { describe, it, expect, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { FocusTrap } from './FocusTrap';

afterEach(cleanup);

function Wizard({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(1);
  if (step === 1) {
    return (
      <FocusTrap label="Мастер">
        <button type="button" onClick={() => setStep(2)}>Дальше</button>
        <button type="button" onClick={onClose}>Закрыть</button>
      </FocusTrap>
    );
  }
  return (
    <FocusTrap label="Мастер">
      <button type="button">Сохранить</button>
      <button type="button" onClick={onClose}>Закрыть</button>
    </FocusTrap>
  );
}

function Page() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Открыть</button>
      <button type="button">Фон</button>
      {open && <Wizard onClose={() => setOpen(false)} />}
    </>
  );
}

function openWizard() {
  render(<Page />);
  const opener = screen.getByRole('button', { name: 'Открыть' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}

const tab = (shiftKey = false) => fireEvent.keyDown(document, { key: 'Tab', shiftKey });

describe('FocusTrap', () => {
  it('с label — диалог; фокус внутри, Tab с последней кнопки — на первую, Shift+Tab обратно', () => {
    openWizard();
    const first = screen.getByRole('button', { name: 'Дальше' });
    const last = screen.getByRole('dialog', { name: 'Мастер' }).querySelectorAll('button')[1];
    expect(document.activeElement).toBe(first);
    last.focus();
    tab();
    expect(document.activeElement).toBe(first);
    tab(true);
    expect(document.activeElement).toBe(last);
  });

  it('после смены шага «Закрыть» возвращает фокус на открыватель', () => {
    const opener = openWizard();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Дальше' }));
    });
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

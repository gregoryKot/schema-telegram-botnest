// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BecomeSteps } from './BecomeSteps';
import { stepStates } from './becomeStepsModel';

describe('BecomeSteps — шаги заявки по статусу', () => {
  it('статус → состояния трёх шагов', () => {
    expect(stepStates(null)).toEqual(['now', 'todo', 'todo']);
    expect(stepStates('pending')).toEqual(['done', 'now', 'todo']);
    expect(stepStates('approved')).toEqual(['done', 'done', 'now']);
    expect(stepStates('rejected')).toEqual(['fail', 'todo', 'todo']);
  });

  it('на рассмотрении: «Заявка» пройдена, текущий шаг — «Проверка»', () => {
    render(<BecomeSteps status="pending" />);
    expect(screen.getByLabelText('пройден')).toBeTruthy();
    const current = document.querySelector('[aria-current="step"]');
    expect(current?.textContent).toContain('Проверка');
  });

  it('отказ: на «Заявке» бейдж «!» и она текущий шаг — подать снова', () => {
    render(<BecomeSteps status="rejected" />);
    expect(screen.getByLabelText('не принята')).toBeTruthy();
    expect(screen.queryByLabelText('пройден')).toBeNull();
    expect(document.querySelector('[aria-current="step"]')?.textContent).toContain('Заявка');
  });
});

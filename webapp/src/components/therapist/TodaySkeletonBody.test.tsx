// @vitest-environment jsdom
// Силуэт «Сегодня» терапевта — той же бумаги, что экран: литерал силуэта (он в главном чанке и
// cabinetLook не импортирует) сверены с cabinetLook (правило №4); подпись «Загружаются клиенты» — только у экрана.
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SESSIONS_LOOK } from './cabinetLook';
import { TodaySkeletonBody } from './TodaySkeletonBody';

const hueOf = (el: Element | null) => (el as HTMLElement).style.getPropertyValue('--h');

describe('TodaySkeletonBody', () => {
  it('один лист бумаги — сессии, его оттенок как у экрана; списки — строки без листа', () => {
    const { container } = render(<TodaySkeletonBody />);
    expect(container.querySelectorAll('.pp-paper')).toHaveLength(1);
    expect(hueOf(container.querySelector('.sks-sessions'))).toBe(String(SESSIONS_LOOK.hue));
    expect(container.querySelector('.sks-card')).toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('с подписью — role="status" для экрана', () => {
    render(<TodaySkeletonBody label="Загружаются клиенты" />);
    expect(screen.getByRole('status', { name: 'Загружаются клиенты' })).toBeTruthy();
  });
});

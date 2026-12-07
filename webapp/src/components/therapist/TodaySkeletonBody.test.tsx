// @vitest-environment jsdom
// Подпись «Загружаются клиенты» (role="status") — только у экрана; силуэт оболочки молчит.
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TodaySkeletonBody } from './TodaySkeletonBody';

describe('TodaySkeletonBody', () => {
  it('без подписи — без role="status"', () => {
    const { container } = render(<TodaySkeletonBody />);
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('с подписью — role="status" для экрана', () => {
    render(<TodaySkeletonBody label="Загружаются клиенты" />);
    expect(screen.getByRole('status', { name: 'Загружаются клиенты' })).toBeTruthy();
  });
});

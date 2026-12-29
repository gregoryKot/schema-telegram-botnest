// @vitest-environment jsdom
// Постоянная точка входа к кризисной помощи на «Практике» (дизайн-аудит
// 2026-08, В2 — CLAUDE.md правило №7). Проверяем то, что важно именно для
// «спасательного круга»: карточка отрисована, телефон доверия виден и
// кликабелен (реальный tel:-номер, не текст-заглушка).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { CrisisBlock } from './CrisisBlock';
import { CRISIS_HOTLINE_DISPLAY, CRISIS_HOTLINE_TEL } from '../../utils/crisisMarkers';

vi.mock('../../api', () => ({
  api: { trackEvent: vi.fn() },
}));

afterEach(() => {
  cleanup();
});

describe('CrisisBlock — постоянный «спасательный круг» на сайте', () => {
  it('заголовок и кризисная карточка видны', () => {
    render(<CrisisBlock />);
    expect(screen.getByText('Помощь рядом')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('в разделе «Помощь рядом» — заголовок h3 (навигация по заголовкам находит кризисный блок); в листе — надпись', () => {
    render(<CrisisBlock heading />);
    expect(screen.getByRole('heading', { level: 3, name: 'Помощь рядом' })).toBeTruthy();
    cleanup();
    render(<CrisisBlock inset />);
    expect(screen.queryByRole('heading', { name: 'Помощь рядом' })).toBeNull();
  });

  it('112 — ссылкой tel:, текст строки прежний', () => {
    render(<CrisisBlock />);
    expect(screen.getByText('112').closest('a')?.getAttribute('href')).toBe('tel:112');
    expect(document.querySelector('.cr-line')?.textContent).toBe('Если есть угроза жизни —\u00a0112');
  });

  it('на листе (onSheet) — без своей бумаги, заголовок окна h2 с надписью и сердцем; inset — без сердца', () => {
    render(<CrisisBlock onSheet />);
    const card = document.querySelector('[data-crisis-card]');
    expect(card?.classList.contains('pp-paper')).toBe(false);
    expect(card?.querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: /^Если станет\s+совсем тяжело$/ })).toBeTruthy();
    expect(screen.getByText(/^Помощь\s+рядом$/)).toBeTruthy();
    cleanup();
    render(<CrisisBlock inset />);
    expect(document.querySelector('[data-crisis-card] [aria-hidden="true"] svg')).toBeNull();
  });

  it('телефон доверия виден и кликабелен (реальная tel:-ссылка)', () => {
    render(<CrisisBlock />);
    const link = screen.getByText(CRISIS_HOTLINE_DISPLAY).closest('a');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('href')).toBe(CRISIS_HOTLINE_TEL);
  });

  // Регрессия 2026-10-03: блок видят все, без детекции — карточка не должна
  // «угадывать» состояние («Похоже, сейчас очень тяжело»).
  it('постоянный блок не говорит «Похоже, сейчас очень тяжело»', () => {
    render(<CrisisBlock />);
    expect(screen.queryByText(/Похоже/)).toBeNull();
    expect(screen.getByText('Если станет совсем тяжело')).toBeTruthy();
  });

  it('упоминает 112 и разговор с близким', () => {
    render(<CrisisBlock />);
    expect(screen.getByText(/112/)).toBeTruthy();
    expect(screen.getByText(/Разговор с близким человеком/)).toBeTruthy();
  });
});

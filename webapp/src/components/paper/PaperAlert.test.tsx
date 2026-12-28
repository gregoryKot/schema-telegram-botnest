// @vitest-environment jsdom
// Сбой строкой (редизайн 2026-11): тихая плитка без оттенка, у сбоя «!», у status — знак блока, две фразы,
// «Повторить» второстепенной кнопкой; повтор идёт — кнопка неактивна; без onRetry кнопки нет.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PaperAlert } from './PaperAlert';
import { readCss } from '../../styles/cssRules.test-helpers';

afterEach(cleanup);

describe('PaperAlert', () => {
  it('alert на тихой плитке: заголовок и пояснение, без кнопки, знак сбоя «!»', () => {
    const { container } = render(<PaperAlert title="Записи не загрузились" text="Сервер не ответил" />);
    const alert = screen.getByRole('alert');
    expect(alert.className).toBe('nt-tile pa-alert');
    expect(alert.getAttribute('style')).toBeNull();
    expect(alert.querySelector('.pa-alert-title')?.textContent).toBe('Записи не\u00a0загрузились');
    expect(alert.querySelector('.pa-alert-text')?.textContent).toBe('Сервер не\u00a0ответил');
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('.pa-alert-sign.is-error')).toBeTruthy();
  });

  it('status: знак сущности — строкой и скрыт от чтения; «Повторить» зовёт onRetry', () => {
    const onRetry = vi.fn();
    const { container } = render(<PaperAlert title="Не загрузилось" sign="pebbles" role="status" onRetry={onRetry} />);
    const sign = container.querySelector('.pa-alert-sign')!;
    expect(sign.getAttribute('aria-hidden')).toBe('true');
    expect(sign.querySelector('svg.pp-art--row')).toBeTruthy();
    const retry = screen.getByRole('button', { name: 'Повторить' });
    expect(retry.className).toContain('ds-btn--on-accent');
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('сбой с чашкой или галочкой блока — всё равно «!», а не знак блока', () => {
    const { container } = render(<PaperAlert title="Не загрузилось" sign="check" />);
    const sign = container.querySelector('.pa-alert-sign')!;
    expect(sign.classList.contains('is-error')).toBe(true);
    expect(sign.querySelector('svg')).toBeNull();
  });

  it('повтор идёт — кнопка неактивна; своя подпись и спокойная роль status', () => {
    render(<PaperAlert title="Сохраняем снова" onRetry={() => {}} retryLabel="Ещё раз" retrying role="status" />);
    expect(screen.getByRole('status').textContent).toContain('Сохраняем снова');
    expect((screen.getByRole('button', { name: 'Ещё раз' }) as HTMLButtonElement).disabled).toBe(true);
  });

  // Ревью g3 r3: «Отметки трекера не / загрузились.», «записи на / месте» — короткое слово висело в конце строки.
  // Примитив склеивает сам (glueIf): предлог держится со следующим словом неразрывным пробелом, JSX — как есть.
  it('строки склеены: короткое слово приходит в DOM с неразрывным пробелом', () => {
    const { container } = render(<PaperAlert title="Отметки трекера не загрузились." text="Записи в порядке и на месте." />);
    expect(container.querySelector('.pa-alert-title')!.textContent).toBe('Отметки трекера не\u00a0загрузились.');
    expect(container.querySelector('.pa-alert-text')!.textContent).toBe('Записи в\u00a0порядке и\u00a0на\u00a0месте.');
    render(<PaperAlert title={<b>как есть</b>} />);
    expect(screen.getByText('как есть').tagName).toBe('B');
  });

  // Ревью g4 r6: «Не удалось сохранить изменение / задания.» на 390 — одно слово во второй строке заголовка. Склейка
  // коротких слов этого не ловит (последнее слово длинное) — обе фразы переносятся с text-wrap: pretty.
  it('заголовок и вторая фраза — без висячего последнего слова (text-wrap: pretty)', () => {
    const css = readCss('paper-app.css');
    for (const cls of ['.pa-alert-title', '.pa-alert-text']) {
      expect(css.find((r) => r.media === '' && r.selectors.includes(cls))?.body, cls).toMatch(/text-wrap:\s*pretty/);
    }
  });
});

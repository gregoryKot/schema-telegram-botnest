// @vitest-environment jsdom
// Статьи визитки («Табличка»): строки-ссылки, сбой ≠ пусто, санитайз, 404 против сбоя сети, ссылка записи.
// Загрузка и санитайз общие с продуктом (articleData.ts) — продуктовые тесты ArticlesPage.test.tsx / xss.invariants.test.ts.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PlaqueArticlesList, PlaqueArticle } from './PlaqueArticles';
import { ApiError } from '../../api';
import type { Article } from '../../api';

const listArticles = vi.fn();
const getArticle = vi.fn();
vi.mock('../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api')>()),
  api: { listArticles: (...a: unknown[]) => listArticles(...a), getArticle: (...a: unknown[]) => getArticle(...a) },
}));

beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const SUMMARY = { id: 1, slug: 'schemas-101', title: 'Что такое схемы', description: 'Введение', date: '2026-01-10', readMin: 5, diagramKey: null };
const FULL: Article = { ...SUMMARY, content: '<h2>Раздел</h2><p>Текст</p><script>window.__pwn = 1</script><img src=x onerror="window.__pwn = 2">' };

const renderList = () => render(<MemoryRouter><PlaqueArticlesList /></MemoryRouter>);
const renderArticle = () => render(
  <MemoryRouter initialEntries={['/articles/schemas-101']}><Routes><Route path="/articles/:slug" element={<PlaqueArticle />} /></Routes></MemoryRouter>,
);

describe('PlaqueArticlesList', () => {
  it('пока список не пришёл — строки-силуэты, без спиннера и текста «Загрузка…»', () => {
    listArticles.mockReturnValue(new Promise(() => {}));
    const { container } = renderList();
    expect(container.querySelectorAll('.pq-rows[aria-hidden="true"] .pq-row .skel').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Загрузка/)).toBeNull();
  });

  it('статья — строка-ссылка на /articles/<slug> с датой с годом, временем чтения и заголовком h2', async () => {
    listArticles.mockResolvedValue([SUMMARY]);
    const { container } = renderList();
    const h2 = await screen.findByRole('heading', { level: 2, name: 'Что такое схемы' });
    const row = h2.closest('a.pq-row');
    expect(row?.getAttribute('href')).toBe('/articles/schemas-101');
    expect(row?.textContent).toContain('10 января 2026');
    expect(row?.textContent).toContain('5 мин');
    expect(container.querySelector('.skel')).toBeNull();
  });

  it('сбой сети — alert и повтор, а не пустой список; повтор показывает статьи', async () => {
    listArticles.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce([SUMMARY]);
    renderList();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 2, name: 'Что такое схемы' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Попробовать ещё раз' }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Что такое схемы' })).toBeTruthy());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('на хосте практики блок записи ведёт на главную с открытой записью', async () => {
    vi.stubGlobal('location', { ...window.location, hostname: 'kotlarewski.example' });
    listArticles.mockResolvedValue([]);
    renderList();
    const book = await screen.findByRole('link', { name: 'Записаться →' });
    expect(book.getAttribute('href')).toBe('/#booking');
  });
});

describe('PlaqueArticle', () => {
  it('текст проходит санитайз: script и обработчики вырезаны, заголовки и абзацы остаются', async () => {
    getArticle.mockResolvedValue(FULL);
    const { container } = renderArticle();
    await screen.findByRole('heading', { level: 1, name: 'Что такое схемы' });
    const prose = container.querySelector('.pq-prose') as HTMLElement;
    expect(prose.querySelector('script')).toBeNull();
    expect(prose.querySelector('[onerror]')).toBeNull();
    expect(prose.querySelector('h2')?.textContent).toBe('Раздел');
    expect(prose.textContent).toContain('Текст');
  });

  it('404 с сервера — «404» и ссылка «← К статьям»', async () => {
    getArticle.mockRejectedValue(new ApiError(404, 'nf'));
    renderArticle();
    expect(await screen.findByRole('heading', { name: /404/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: '← К статьям' }).getAttribute('href')).toBe('/articles');
  });

  it('сбой сети — alert с повтором, а не «404»; ссылки «Все статьи» и записи на месте после загрузки', async () => {
    getArticle.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(FULL);
    renderArticle();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/404/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Попробовать ещё раз' }));
    await screen.findByRole('heading', { level: 1, name: 'Что такое схемы' });
    expect(screen.getByRole('link', { name: '← Все статьи' }).getAttribute('href')).toBe('/articles');
    expect(screen.getByRole('link', { name: 'Записаться →' }).getAttribute('href')).toMatch(/#booking$/);
    expect(screen.getByRole('link', { name: 'Читать ещё' }).getAttribute('href')).toBe('/articles');
  });
});

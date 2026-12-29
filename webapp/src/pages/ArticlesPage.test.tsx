// @vitest-environment jsdom
// ArticlesPage.tsx — список статей (ArticlesListPage) и страница отдельной
// статьи (ArticlePage), 0% покрытия. Проверяем: список из реального API
// (не заглушки), 404 на несуществующий slug, санитизацию HTML содержимого
// (DOMPurify — XSS-защита свободного контента) и CTA на запись.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ArticlesListPage, ArticlePage } from './ArticlesPage';
import { ApiError } from '../api';
import type { ArticleSummary, Article } from '../api';
import { ARTICLE_COVER_HUE } from '../components/art/articleCoverModel';
import { forEachTimeZoneAsync } from '../../../shared/src/utils/timeZone.test-helpers';

const listArticles = vi.fn();
const getArticle = vi.fn();
// importOriginal: класс ApiError должен остаться НАСТОЯЩИМ — ArticlePage
// ветвится по instanceof, подделка класса в моке сделала бы тест тавтологией.
// Общий экран 404 спрашивает вход; остальное (AuthContext для подвала статьи) — настоящее.
vi.mock('../auth/authContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/authContext')>()),
  useAuth: () => ({ isAuthenticated: false }),
}));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  api: {
    listArticles: (...a: unknown[]) => listArticles(...a),
    getArticle: (...a: unknown[]) => getArticle(...a),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

const SUMMARY: ArticleSummary = {
  id: 1, slug: 'schemas-101', title: 'Что такое схемы', description: 'Введение',
  date: '2026-01-10', readMin: 5, diagramKey: null,
};

describe('ArticlesListPage', () => {
  it('пустой ответ — «Статей пока нет.», а не сбой и не пустая сетка', async () => {
    listArticles.mockResolvedValue([]);
    const { container } = render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
    expect((await screen.findByText('Статей пока нет.')).className).toBe('ds-empty');
    expect(container.querySelector('.art-grid')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('пока список не пришёл — силуэт карточек по форме (обложка и строки), а не текст «Загрузка…»', () => {
    listArticles.mockReturnValue(new Promise(() => {}));
    const { container } = render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
    expect(screen.queryByText(/Загрузка/)).toBeNull();
    const cards = container.querySelectorAll('.art-grid[aria-hidden="true"] > .ac-card');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const cover = card.firstElementChild as HTMLElement; // пропорция — тем же правилом, что у .ac-cover
      expect([cover.classList.contains('skel'), cover.classList.contains('ac-skel-cover'), cover.style.height]).toEqual([true, true, 'auto']);
      expect(card.querySelectorAll('.ac-body .skel').length).toBeGreaterThanOrEqual(3);
      expect(card.textContent).toBe('');
    }
  });

  it('рендерит реальные статьи из API со ссылкой на конкретную статью — силуэт уходит', async () => {
    listArticles.mockResolvedValue([SUMMARY]);
    const { container } = render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
    const link = await screen.findByText('Что такое схемы');
    expect(link.closest('a')?.getAttribute('href')).toBe('/articles/schemas-101');
    expect(container.querySelector('.ac-skel-cover')).toBeNull();
  });

  it('сбой ≠ пусто: провал загрузки показывает «не удалось», а не пустую сетку статей', async () => {
    listArticles.mockRejectedValue(new Error('network'));
    const { container } = render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Не удалось загрузить статьи/)).toBeTruthy();
    expect(container.querySelector('.ac-skel-cover')).toBeNull();
  });

  it('«Повторить» перезапрашивает список и рисует статьи', async () => {
    listArticles
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce([SUMMARY]);
    render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
    fireEvent.click(await screen.findByText('Повторить'));
    expect(await screen.findByText('Что такое схемы')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(listArticles).toHaveBeenCalledTimes(2);
  });
});

function renderArticle(slug: string) {
  return render(
    <MemoryRouter initialEntries={[`/articles/${slug}`]}>
      <Routes>
        <Route path="/articles/:slug" element={<ArticlePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ArticlePage', () => {
  it('пока статья грузится — силуэт шапки и обложки в колонке статьи, а не текст «Загрузка…»', () => {
    getArticle.mockReturnValue(new Promise(() => {}));
    const { container } = renderArticle('schemas-101');
    expect(screen.queryByText(/Загрузка/)).toBeNull();
    const hero = container.querySelector('.skel.ac-skel-hero'); // рамка обложки шапки — тем же правилом
    const skel = hero?.closest('[aria-hidden="true"]:not(.skel)');
    expect(skel?.querySelector('.art-head .skel')).not.toBeNull();
    expect(skel?.textContent).toBe('');
    // «← Все статьи» — уже на месте: назад можно уйти, не дожидаясь статьи.
    expect(screen.getByRole('link', { name: 'Все статьи' }).getAttribute('href')).toBe('/articles');
  });

  it('незнакомый slug (серверный 404) после загрузки показывает общий экран 404 с дорогой в список', async () => {
    getArticle.mockRejectedValue(new ApiError(404, 'Cannot GET /api/articles/unknown'));
    renderArticle('unknown');
    expect(await screen.findByText('404')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'К статьям' }).getAttribute('href')).toBe('/articles');
  });

  it('ApiError с НЕ-404 статусом (5xx) — это сбой, не «статьи нет»', async () => {
    getArticle.mockRejectedValue(new ApiError(500, 'Internal server error'));
    renderArticle('schemas-101');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText('404')).toBeNull();
  });

  it('сбой ≠ 404: обрыв сети на существующей статье показывает «не удалось», а не 404', async () => {
    getArticle.mockRejectedValue(new TypeError('Failed to fetch'));
    renderArticle('schemas-101');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Не удалось загрузить статью/)).toBeTruthy();
    expect(screen.queryByText('404')).toBeNull();
  });

  it('«Повторить» после сбоя перезапрашивает и рендерит статью', async () => {
    getArticle
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ ...SUMMARY, content: '<p>Текст статьи</p>' });
    renderArticle('schemas-101');
    fireEvent.click(await screen.findByText('Повторить'));
    expect(await screen.findByText('Что такое схемы')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(getArticle).toHaveBeenCalledTimes(2);
  });

  it('рендерит заголовок, дату и очищенный HTML-контент статьи', async () => {
    const article: Article = {
      ...SUMMARY,
      content: '<p>Текст статьи</p><script>alert(1)</script>',
    };
    getArticle.mockResolvedValue(article);
    const { container } = renderArticle('schemas-101');

    expect(await screen.findByText('Что такое схемы')).toBeTruthy();
    expect(screen.getByText('5 минут чтения')).toBeTruthy();
    expect(screen.getByText('Текст статьи')).toBeTruthy();
    // DOMPurify обязан вырезать script — иначе контент статьи это XSS.
    expect(container.querySelector('script')).toBeNull();
  });

  it('шапка статьи — её сцена-обложка на бумаге, фото не рисуется, даже если API прислал heroImage', async () => {
    const legacy = { ...SUMMARY, slug: 'schema-terapiya-vs-kpt', content: '<p>Текст</p>', heroImage: 'data:image/jpeg;base64,AAA' } as Article;
    getArticle.mockResolvedValue(legacy);
    const { container } = renderArticle('schema-terapiya-vs-kpt');
    await screen.findByText('Что такое схемы');
    const cover = container.querySelector('.ac-cover--hero') as HTMLElement;
    expect(cover.style.getPropertyValue('--h')).toBe(String(ARTICLE_COVER_HUE['schema-terapiya-vs-kpt']));
    await waitFor(() => expect(cover.querySelector('svg.scn[aria-hidden="true"]')).not.toBeNull());
    expect(container.querySelector('img')).toBeNull();
  });

  it('CTA «Записаться» на странице статьи ведёт на реальный урл записи, «Читать ещё» — к списку', async () => {
    getArticle.mockResolvedValue({ ...SUMMARY, content: '<p>Текст</p>' });
    const { container } = renderArticle('schemas-101');
    const cta = await screen.findAllByText('Записаться →');
    expect((cta[0] as HTMLAnchorElement).getAttribute('href')).toMatch(/^https?:\/\//);
    expect(screen.getByText('Читать ещё').getAttribute('href')).toBe('/articles');
    expect(container.querySelector('.ac-skel-hero')).toBeNull();
    // Из статьи есть путь в мини-тесты и в приложение, а не только на консультацию.
    expect(screen.getByText('Мини-тесты →').getAttribute('href')).toBe('/tests');
    expect(screen.getByText('Начать в приложении →').getAttribute('href')).toBeTruthy();
  });
});

// E14 (аудит 2026-11): дата статьи — полночь UTC, сервер отдаёт её моментом
// (Prisma DateTime). Без зоны UTC в Лос-Анджелесе показывалось 9 января.
describe('дата статьи — календарный день, одинаковый в любой зоне', () => {
  const STORED = '2026-01-10T00:00:00.000Z';

  it('в списке', async () => {
    await forEachTimeZoneAsync(async (tz) => {
      listArticles.mockResolvedValue([{ ...SUMMARY, date: STORED }]);
      render(<MemoryRouter><ArticlesListPage /></MemoryRouter>);
      expect(await screen.findByText('10 января 2026 г. · 5 мин'), tz).toBeTruthy();
      cleanup();
    });
  });

  it('на странице статьи', async () => {
    await forEachTimeZoneAsync(async (tz) => {
      getArticle.mockResolvedValue({ ...SUMMARY, date: STORED, content: '<p>Текст</p>' });
      renderArticle('schemas-101');
      expect(await screen.findByText('10 января 2026 г.'), tz).toBeTruthy();
      cleanup();
    });
  });
});

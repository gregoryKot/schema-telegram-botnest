import { useAsyncData } from '../hooks/useAsyncData';
import { useState, useEffect, useCallback } from 'react';
import { api, type ArticleSummary } from '../api';
import { applyTheme, getTheme, paintSystemTheme, savedTheme } from '../utils/theme';

// Shared non-component primitives for landing pages (tokens + hooks). Split out
// of landing-kit.tsx so that file exports only components (Fast Refresh).

// ─── Design tokens ────────────────────────────────────────────────────────────
export const INK_ON_DARK = 'var(--on-dark)'; // text on dark sections (токен — index.css)

// ─── Recent articles (shared by both landings) ───────────────────────────────
// Returns null while loading, [] on empty/failed. Both landing pages surface
// the same /articles content, so the fetch + trim lives here once.
export function useRecentArticles(limit = 3) {
  const fetcher = useCallback(() => api.listArticles().then((a) => a.slice(0, limit)), [limit]);
  const { data, failed } = useAsyncData<ArticleSummary[] | null>(fetcher, null);
  return failed ? [] : data;
}

// ─── Theme toggle state: followSystem: без сохранённого выбора — тема системы, без записи в хранилище; savedTheme() не бросает при блокировке хранилища.
export function useTheme(followSystem = false) {
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => ((followSystem ? getTheme() : savedTheme()) === 'dark' ? 'dark' : 'light'));
  useEffect(() => { if (followSystem && !savedTheme()) paintSystemTheme(); }, [followSystem]);
  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next); applyTheme(next);
  }, [theme]);
  return { theme, toggle };
}

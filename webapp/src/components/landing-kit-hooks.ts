import { useAsyncData } from '../hooks/useAsyncData';
import { useState, useRef, useEffect, useCallback } from 'react';
import { api, type ArticleSummary } from '../api';
import { applyTheme, getTheme, paintSystemTheme, savedTheme } from '../utils/theme';

// Shared non-component primitives for landing pages (tokens + hooks). Split out
// of landing-kit.tsx so that file exports only components (Fast Refresh).

// ─── Design tokens ────────────────────────────────────────────────────────────
export const DARK_BG = 'var(--dark-bg)'; // всегда тёмные секции визитки (токен — index.css)
export const INK_ON_DARK = 'var(--on-dark)'; // text on dark sections (токен — index.css)

// ─── Scroll reveal – IntersectionObserver with deep-link / in-view failsafe ──
export function useReveal() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Failsafe: if we loaded via a hash (deep link jumps past sections) or the
    // section is already on screen, reveal now. Otherwise the observer's first
    // callback can fail to arrive until the user scrolls, leaving content hidden.
    const r = el.getBoundingClientRect();
    if (window.location.hash || (r.top < window.innerHeight && r.bottom > 0)) {
      el.classList.add('revealed');
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add('revealed'); obs.disconnect(); } },
      { threshold: 0.08 },
    );
    obs.observe(el);
    // Safety net: never leave a section permanently hidden if the observer is
    // throttled or misfires (past bug: blank sections). Force-reveal after 2.5s.
    const fallback = window.setTimeout(() => el.classList.add('revealed'), 2500);
    return () => { obs.disconnect(); window.clearTimeout(fallback); };
  }, []);
  return ref;
}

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

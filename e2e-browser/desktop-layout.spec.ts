// Вид на компьютере (1280) в каждом PR (docs/open/frontend-ux.md, «Снимок 1280
// рядом с 393»). Класс «телефонное правило без медиа» держит сверка исходников
// webapp/src/styles/desktopLayout.test.ts, но вид целиком на компьютере никто не
// снимал: правка вида проверялась на 393 (инцидент 2026-11-04 — экраны стали
// телефонными на ≥768).
//
// Здесь на 1280×800 у ключевых страниц: нет горизонтальной прокрутки; ни один
// видимый блок не обрезан краем окна (целиком вынесенное за край — приём
// «скрыто для глаз», как ловушка для ботов в форме доната, — не в счёт);
// колонка страниц без боковой навигации стоит по центру. Снимок каждой
// страницы пишется в test-results/**/desktop-1280.png, джоба browser-smoke
// выкладывает их артефактом `desktop-1280` всегда — вид на компьютере виден в
// PR без локального запуска. Попиксельной сверки с эталоном нет осознанно
// (причина — в той же записи реестра).
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { asTherapist, OFFLINE_CLIENT } from './support/therapistCabinet';

type Spec = {
  name: string;
  path: string;
  ready: (p: Page) => ReturnType<Page['getByRole']>;
  centered?: string;
  /** Действие после перехода: лист открывается касанием, а не сам. */
  open?: (p: Page) => Promise<void>;
  therapist?: true; // кабинет: сессия терапевта с офлайн-клиентом (support/therapistCabinet.ts)
};
const PAGES: Spec[] = [
  {
    name: 'подписка',
    path: '/subscribe',
    ready: (p) => p.getByRole('heading', { name: 'Подписка скоро' }),
    centered: '.pa-outcome-card', // подписка выключена — лист исхода PaperOutcome (b28)
  },
  {
    name: 'пожертвование',
    path: '/donate',
    ready: (p) => p.getByRole('heading', { name: 'Поддержать проект' }),
    centered: '.ap-main', // колонка PayLayout (b28)
  },
  {
    name: 'аккаунт',
    path: '/account',
    ready: (p) => p.getByRole('heading', { name: 'Вход и защита' }),
  },
  {
    // Лист «Зачем это всё» сам не открывается (новичку — подсказка первого входа); вход — строка на «Ещё».
    name: 'Зачем это всё',
    path: '/more',
    open: (p) => p.getByRole('button', { name: /^Зачем это всё/ }).click(),
    ready: (p) => p.getByRole('heading', { name: /Три вещи/ }),
    centered: '.cw-inner',
  },
  {
    name: 'Ещё',
    path: '/more',
    ready: (p) => p.getByRole('heading', { name: 'Всё остальное' }),
  },
  {
    // Карточка клиента: колонка вкладки и сайдбар сессии рядом с боковой навигацией.
    name: '«Обзор» клиента',
    path: `/cabinet/${OFFLINE_CLIENT.urlCode}`,
    ready: (p) => p.getByRole('button', { name: 'Указать встречу' }),
    therapist: true,
  },
];

for (const s of PAGES) {
  test(`1280, ${s.name}: без прокрутки вбок и обрезанных блоков`, async ({
    page,
    api,
  }, testInfo) => {
    if (s.path === '/more') {
      await page.addInitScript(() => localStorage.setItem('why_seen_v1', '1'));
    }
    if (s.therapist) await asTherapist(page, api);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(s.path);
    await s.open?.(page);
    await expect(s.ready(page)).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('desktop-1280.png'),
      fullPage: true,
    });

    const m = await page.evaluate((centered) => {
      const iw = window.innerWidth;
      const cut = [...document.querySelectorAll('body *')]
        .filter((e) => {
          const st = getComputedStyle(e);
          if (st.display === 'none' || st.visibility === 'hidden') return false;
          const r = e.getBoundingClientRect();
          if (r.width === 0 || r.right <= 0 || r.left >= iw) return false;
          return r.left < -1 || r.right > iw + 1;
        })
        .map((e) => `${e.tagName.toLowerCase()}.${String(e.className)}`);
      const col = centered ? document.querySelector(centered) : null;
      const r = col?.getBoundingClientRect();
      return {
        scroll: document.documentElement.scrollWidth - iw,
        cut,
        skew: r ? Math.abs(r.left - (iw - r.right)) : null,
      };
    }, s.centered ?? null);

    expect(m.scroll, 'горизонтальная прокрутка на 1280').toBeLessThanOrEqual(0);
    expect(m.cut, 'блоки, обрезанные краем окна').toEqual([]);
    if (s.centered) {
      expect(m.skew, `${s.centered} не найден`).not.toBeNull();
      expect(m.skew!, `${s.centered} не по центру`).toBeLessThanOrEqual(2);
    }
  });
}

// ── Колонка контента кабинета терапевта (после 1280-проверок выше) ──
// Боковое меню отнимает ~240px, поэтому раскладки обязаны считать ширину колонки, а не окна: плитки групп
// режимов и две колонки бланка вылезали на окне 1170 с меню. Карточка клиента (все вкладки), «Все клиенты»,
// «Сегодня»; окна 900 (колонка ~600), 1170 и 1280: ничего правее колонки, текст не шире своего блока.
const CARD_PATH = `/cabinet/${OFFLINE_CLIENT.urlCode}`;
const CABINET_PAGES = [
  {
    name: 'Все клиенты',
    path: '/cabinet',
    col: '.therapist-scroll--list > .ds-page',
  },
  { name: 'Сегодня', path: '/cabinet/today', col: '.tt-page' },
  ...(
    [
      '',
      'concept',
      'plan',
      'maps',
      'sessions',
      'tasks',
      'schemas',
      'notes',
    ] as const
  ).map((tab) => ({
    name: `вкладка «${tab || 'overview'}»`,
    path: tab ? `${CARD_PATH}/${tab}` : CARD_PATH,
    col: '.tk-tabs-body > :first-child',
  })),
];

/** Видимые потомки колонки правее её края; клип родителем с прокруткой (полоса вкладок) — не вылет. */
async function overflow(page: Page, sel: string) {
  return page.evaluate((s) => {
    const col = document.querySelector(s);
    if (!col) return { missing: true, cut: [] as string[], scroll: 0 };
    const right = col.getBoundingClientRect().right;
    const cut: string[] = [];
    for (const e of col.querySelectorAll('*')) {
      const st = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      if (
        st.display === 'none' ||
        st.visibility === 'hidden' ||
        st.position === 'fixed' ||
        r.width === 0
      )
        continue;
      let clipped = false;
      for (
        let p = e.parentElement;
        p && p !== col.parentElement;
        p = p.parentElement
      ) {
        if (
          /(auto|hidden|scroll|clip)/.test(getComputedStyle(p).overflowX) &&
          p !== col
        ) {
          clipped = true;
          break;
        }
      }
      const name = `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 40)}`;
      if (!clipped && r.right > right + 1)
        cut.push(`${name} +${Math.round(r.right - right)}`);
      // Ребёнок выпирает из своего блока (слово подписи шире плитки группы режимов); у display: contents блока нет — берём выше.
      let box = e.parentElement;
      while (box && getComputedStyle(box).display === 'contents')
        box = box.parentElement;
      const pr = box?.getBoundingClientRect();
      if (
        !clipped &&
        pr &&
        st.position === 'static' &&
        st.overflowX === 'visible' &&
        !(e instanceof SVGElement) &&
        r.right > pr.right + 1 &&
        box !== col
      )
        cut.push(`${name} из родителя +${Math.round(r.right - pr.right)}`);
      // Текст шире своего блока (подпись группы режимов шире плитки): scrollWidth больше clientWidth; полоса вкладок
      // с отрицательным полем (.lt-strip, 6px) — штатный приём, её содержащие блоки не считаются.
      const h = e as HTMLElement;
      if (
        !clipped &&
        !(e instanceof SVGElement) &&
        st.overflowX === 'visible' &&
        h.clientWidth > 0 &&
        h.scrollWidth > h.clientWidth + 2 &&
        !h.querySelector('.lt-strip')
      )
        cut.push(`${name} текст шире блока +${h.scrollWidth - h.clientWidth}`);
    }
    return {
      missing: false,
      cut: cut.slice(0, 6),
      scroll: col.scrollWidth - (col as HTMLElement).clientWidth,
    };
  }, sel);
}

for (const width of [900, 1170, 1280]) {
  for (const p of CABINET_PAGES) {
    test(`${width}, ${p.name}: ничего правее колонки`, async ({
      page,
      api,
    }) => {
      await asTherapist(page, api);
      api.overrides.set(
        `GET /api/therapy/conceptualization/${OFFLINE_CLIENT.urlCode}`,
        {
          id: 1,
          schemaIds: ['abandonment'],
          currentProblems: 'Запрос',
          earlyExperience: 'Опыт',
          triggers: 'Триггеры',
          goals: 'Цель',
          modeIds: [
            'punitive_critic',
            'vulnerable_child',
            'angry_child',
            'detached_protector',
            'healthy_adult',
          ],
          updatedAt: '2026-11-01T09:00:00.000Z',
        },
      );
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.path);
      await expect(page.locator(p.col).first()).toBeVisible();
      await page.waitForTimeout(600);
      const o = await overflow(page, p.col);
      expect(o.missing, `колонка ${p.col} не найдена`).toBe(false);
      expect(o.cut, 'блоки правее колонки').toEqual([]);
      expect(o.scroll, 'колонка прокручивается вбок').toBeLessThanOrEqual(0);
    });
  }
}

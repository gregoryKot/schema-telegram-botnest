// Регрессионный тест на a11y-аудит 2026-08 (главная страница webapp, узлы
// «Выйти» в сайдбаре и «⌘K» в топбаре — axe color-contrast, serious).
//
// «⌘K» — плашка .ds-kbd (styles/cabinet.css, контур без заливки) на заливке --paper-tint
// поля поиска .search-pill: тест держит --text-muted к ней (кабинет только светлый).
// «Выйти» сидит на --bg-rail, обычного --c-rose там не хватало (3.12:1) — тест пересчитывает
// контраст --c-rose-strong против того же фона, чтобы правку нельзя было тихо откатить.
// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { contrastRatio, extractBlock, luminance, oklchRgb, overlay, parseColor, resolveToken, tokenInBlock } from './test-support/cssContrast';
import { PAPER_HUE } from '../../shared/src/theme/signKeys';

const CSS = readFileSync(join(__dirname, 'index.css'), 'utf8');

const LIGHT = extractBlock(CSS, ':root, html[data-theme="light"]');
const DARK = extractBlock(CSS, 'html[data-theme="dark"]');

describe('a11y: цвета токенов --text-muted (⌘K) / --c-rose-strong держат ≥4.5:1', () => {
  // Поле «Перейти к…» тише кризисного входа рядом — тихая заливка без рамки.
  it('.ds-kbd (⌘K) на --paper-tint поля поиска — светлая тема', () => {
    const css = CSS + readFileSync(join(__dirname, 'styles', 'cabinet.css'), 'utf8');
    expect(css).toMatch(/\.search-pill \{[^}]*background: var\(--paper-tint\)/);
    expect(css).toMatch(/\.ds-kbd \{[^}]*color: var\(--text-muted\)/);
    const bg = parseColor(tokenInBlock(LIGHT, '--paper-tint')).rgb;
    const fg = parseColor(tokenInBlock(LIGHT, '--text-muted')).rgb;
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['light', LIGHT],
    ['dark', DARK],
  ] as const)('кнопка «Выйти» на --bg-rail сайдбара — тема %s', (_label, block) => {
    const bgRail = parseColor(tokenInBlock(block, '--bg-rail')).rgb;
    // В тёмной теме --c-rose-strong объявлен как `var(--c-rose)` — резолвим
    // ссылку тем же парсером блока, а не хардкодим значение отдельно.
    const roseStrong = parseColor(resolveToken(block, '--c-rose-strong'));
    const fg = overlay(roseStrong.rgb, roseStrong.alpha, bgRail);

    expect(contrastRatio(fg, bgRail)).toBeGreaterThanOrEqual(4.5);
  });
});

// Пара «залитый красный + текст на нём» — роль «опасность» (кнопки «Снять
// роль», «Да, удалить всё навсегда», баннер офлайна). Белый текст здесь жил
// захардкоженным литералом `#fff` и в тёмной теме давал 2.78:1: тёмная тема
// осветляет красный, а литерал остаётся белым. Отсюда токен --on-accent-red
// (белый в светлой теме, тёплые ночные чернила в тёмной) — и этот тест,
// который считает контраст ПАРЫ из самих токенов: поменяешь --accent-red
// (или заведёшь третью тему) — числа пересчитаются сами, а не останутся
// в комментарии.
describe('a11y: текст на залитом --accent-red держит ≥4.5:1 в обеих темах', () => {
  it.each([
    ['light', LIGHT],
    ['dark', DARK],
  ] as const)('--on-accent-red на --accent-red — %s', (_label, block) => {
    const fill = parseColor(resolveToken(block, '--accent-red'));
    const ink = parseColor(resolveToken(block, '--on-accent-red'));

    expect(fill.alpha).toBe(1); // заливка обязана быть непрозрачной
    expect(contrastRatio(ink.rgb, fill.rgb)).toBeGreaterThanOrEqual(4.5);
  });
});

// Опасные действия (ds-link--danger, ds-list-row--danger, ds-menu-item.is-danger)
// красятся --accent-red: у него есть тёмный вариант. Страницы вне AppShell
// (/account) бывают в тёмной теме. --err — статус, а не цвет действия.
describe('a11y: красный текст опасных действий на --bg и --surface ≥4.5:1 в обеих темах', () => {
  it.each([
    ['light', LIGHT],
    ['dark', DARK],
  ] as const)('--accent-red на --bg и --surface — тема %s', (_label, block) => {
    const fg = parseColor(resolveToken(block, '--accent-red'));
    for (const bgToken of ['--bg', '--surface']) {
      const bg = parseColor(resolveToken(block, bgToken));
      expect(contrastRatio(fg.rgb, bg.rgb), bgToken).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('опасные правила cabinet.css не берут --err (это статус, не действие)', () => {
    const cabinet = readFileSync(join(__dirname, 'styles', 'cabinet.css'), 'utf8');
    const bad = [...cabinet.matchAll(/([^{}]*danger[^{}]*)\{([^{}]*)\}/g)].filter((m) => /var\(--err\)/.test(m[2])).map((m) => m[1].trim());
    expect(bad).toEqual([]);
  });
});

// Без тёмного значения токен берёт светлое: тот же --err на тёмном --bg даёт 3.11:1.
describe('тёмная тема: статусы, «Мне плохо», краски рисунков и тени', () => {
  const rgb = (block: string, name: string) => {
    const value = resolveToken(block, name);
    const ok = value.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/);
    return ok ? oklchRgb(+ok[1], +ok[2], +ok[3]) : parseColor(value).rgb;
  };

  it.each([
    '--sos-bg', '--sos-bg-hover', '--sos-text', '--ok', '--ok-bg', '--ok-ink', '--warn', '--warn-bg', '--warn-ink',
    '--err', '--accent-hot', '--art-coral', '--shadow-side', '--shadow-nav',
  ])('%s объявлен в тёмной теме своим значением', (name) => {
    const own = (block: string) => block.match(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`))?.[1];
    expect(own(DARK)).toBeDefined();
    expect(own(DARK)).not.toBe(own(LIGHT));
  });

  it.each([['light', LIGHT], ['dark', DARK]] as const)('текст статусов и «Мне плохо» ≥4.5:1 — %s', (_label, block) => {
    for (const [fg, bg] of [
      ['--sos-text', '--sos-bg'], ['--sos-text', '--sos-bg-hover'],
      ['--ok-ink', '--ok-bg'], ['--warn-ink', '--warn-bg'],
      ['--ok-ink', '--surface'], ['--warn-ink', '--surface'],
      ['--ok', '--surface'], ['--warn', '--surface'], ['--err', '--surface'], ['--err', '--bg'],
    ]) {
      expect(contrastRatio(rgb(block, fg), rgb(block, bg)), `${fg} на ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('краски рисунков на тёмном ≥3:1', () => {
    for (const fg of ['--accent-hot', '--art-coral']) {
      for (const bg of ['--bg', '--surface']) {
        expect(contrastRatio(rgb(DARK, fg), rgb(DARK, bg)), `${fg} на ${bg}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

// Песочная панель (2026-11): сайдбар, нижняя навигация, герой входа и оплаты,
// вводные карточки — до того почти чёрный «ink» редизайна 2026-10, который
// владелец снял («чёрный тяжёлый, добавляет тяжести»). Панель светлая, и
// текст на ней — те же чернила, что на бумаге; этот тест держит пары
// «текст на панели» на ≥4.5:1, чтобы --panel нельзя было тихо затемнить или
// осветлить так, что подписи сайдбара и нижней навигации (--on-panel-faint)
// или «Выйти» (--on-panel-danger) поплывут. Панель только в светлой теме:
// кабинет под .light-lock, тёмная панель не объявлена.
describe('a11y: текст на песочной --panel держит ≥4.5:1', () => {
  it.each([
    ['--on-panel', '--panel'],
    ['--on-panel', '--panel-2'],
    ['--on-panel', '--panel-3'],
    ['--on-panel-sub', '--panel'],
    ['--on-panel-sub', '--panel-2'],
    ['--on-panel-faint', '--panel'],
    ['--on-panel-faint', '--panel-2'],
    ['--on-panel-danger', '--panel'],
    ['--on-panel-danger', '--panel-2'],
    // Счётчик активного пункта сайдбара (.sb-item.is-active .badge): до
    // 2026-11-05 красился --accent-hot (декор-токен) — 2.85:1 на --panel-3.
    ['--accent', '--panel-3'],
  ])('%s на %s', (fgName, bgName) => {
    const fg = parseColor(resolveToken(LIGHT, fgName)).rgb;
    const bg = parseColor(resolveToken(LIGHT, bgName)).rgb;
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('панель светлее чернил и не светлее фона: светлая плашка, а не второй чёрный', () => {
    const panel = luminance(parseColor(resolveToken(LIGHT, '--panel')).rgb);
    const paper = luminance(parseColor(resolveToken(LIGHT, '--bg')).rgb);
    const ink = luminance(parseColor(resolveToken(LIGHT, '--text')).rgb);
    expect(panel).toBeLessThanOrEqual(paper);
    expect(panel).toBeGreaterThan(0.5);
    expect(ink).toBeLessThan(0.1);
  });
});

// Опасная ссылка на цветной бумаге (ревью g3, черновик ленты «Записей»): «удалить» у черновика —
// 13px/600 цветом --accent-red (= --c-rose-strong) на бумаге своего типа oklch(0.915 0.03 h) давала
// 4.35:1 на глине — ниже AA. На бумаге опасный текст — --on-panel-danger; сверка — по всем оттенкам
// бумаги (PAPER_HUE): и токен, и то, что правило черновика берёт именно его.
describe('a11y: опасная ссылка на цветной бумаге 0.915 держит ≥4.5:1 на каждом оттенке', () => {
  const draftCss = readFileSync(join(__dirname, 'styles', 'client-diary.css'), 'utf8');
  const token = draftCss.match(/\.cd-draft \.ds-link--danger[^{]*\{[^}]*color:\s*var\((--[a-z-]+)\)/)?.[1];
  it('черновик красит «удалить» токеном, а не --accent-red', () => {
    expect(token).toBeDefined();
    expect(token).not.toBe('--accent-red');
  });
  it.each(Object.entries(PAPER_HUE))('бумага %s (%i)', (_name, hue) => {
    const ink = parseColor(resolveToken(LIGHT, token ?? '--accent-red')).rgb;
    expect(contrastRatio(ink, oklchRgb(0.915, 0.03, hue))).toBeGreaterThanOrEqual(4.5);
  });
});

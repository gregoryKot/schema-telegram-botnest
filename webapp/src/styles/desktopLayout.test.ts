// @vitest-environment node
// Сверка «компьютер не стал телефоном» (инцидент 2026-11-04, docs/INCIDENTS.md): волны «один стиль»
// (#907/#910/#913) вводили раскладки, снятые только на 393px, — на ≥768 экраны стали телефонными.
// Телефонное объявление живёт только под точным @media PHONE_MEDIA (utils/phoneLayout.ts; блок касаний ≥768 не в счёте),
// у примитива-полосы/растяжения есть правило для ≥768. CSS в jsdom не исполняется — читаем исходники.
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { parseRules, isPhone, isTouch, isDesktop, unscopedPhone, hasDesktopRule, phoneBaseDesk, allCssRules, readCss, indexCssRules, tsxUsing, cssDir, type Rule } from './cssRules.test-helpers';
import { PHONE_MEDIA } from '../utils/phoneLayout';

const all = allCssRules();
const PHONE = `@media ${PHONE_MEDIA}`;
const WIDE = /(^|;|\s)width:\s*100%/;
/** Телефонная раскладка примитивов: растяжение на колонку — только ≤767 (на компьютере по содержимому). */
const PHONE_ONLY: [string, RegExp][] = [['.ds-btn--lg', WIDE]];
/** Примитивы и раскладки, у которых на ≥768 обязано быть своё правило; ':файл' — искать только в нём, по точному селектору. */
const NEED_DESKTOP = ['.ds-sheet-head--page:cabinet.css', '.cw-thing', '.cm-body > .cm-group', '.pa-spread.ap-main'];
/** Обёртки и правила компьютера, при которых телефон обязан остаться как в main: [селектор, вне медиа, только под ≥768]. */
const C = /display:\s*contents/;
const PHONE_SAME: [string, RegExp | null, RegExp | null][] = [
  ['.cp-open-card', C, null], // дыхание: обёртка не в flex-gap (внутри — лист .qb, правила для .ds-card в ней нет)
  ['.ap-home', /display:\s*none/, /display:\s*inline-flex/],
];

/** Каждый потребитель ds-btn--lg решает ширину на ≥768: own — своё width: 100%, stretch — колонка растягивает, content — по содержимому. */
const LG: Record<string, ['own' | 'stretch' | 'content', string]> = {
  'components/customize/CustomizeSheetFrame.tsx': ['own', '.cz-done'],
  'components/settingsSheet/TherapistRequestFlow.tsx': ['own', '.th-spec-block .ds-btn.st-become-go'], // в листе «Специалистам» по колонке; в настройках — по тексту
  'components/WhySheet.tsx': ['own', '.cw-inner .ds-btn--lg'],
  'components/flashcard/FlashcardGrounding.tsx': ['own', '.ds-btn.sk-fc-wide'],
  'components/flashcard/FlashcardSteps.tsx': ['own', '.ds-btn.sk-fc-wide'],
  'components/exercises/childhoodWheel/ChildhoodIntro.tsx': ['content', '.chw-actions > .ds-btn--lg'], // вступление колеса: в строку с «Пропустить»
  'components/booking/ClientBookingSheet.tsx': ['own', '.cbk-actions .ds-btn'], // колонка листа до 560 (client-booking.css)
  'components/settingsSheet/AboutSheet.tsx': ['own', '.st-done'],
  'components/paper/DoneSheet.tsx': ['own', '.ds-btn.pa-done-primary'], // во весь лист «готово» 480–540
  'components/paper/OutcomeBody.tsx': ['own', '.ds-btn.pa-outcome-action'], // во всю карточку исхода 440
  'components/ErrorBoundary.tsx': ['own', '.ds-btn.pa-outcome-action'], // своя кнопка в листе исхода (под ней «Детали»)
  'components/AuthGateViews.tsx': ['own', '.ds-btn.pa-outcome-action'], // занятая «Проверяем…» в листе исхода
  // b26: своя кнопка в листе исхода (children PaperOutcome) — то же правило во всю карточку
  'pages/AuthErrorPage.tsx': ['own', '.ds-btn.pa-outcome-action'],
  'pages/NotFoundPage.tsx': ['own', '.ds-btn.pa-outcome-action'],
  'pages/login/LoginProviderButtons.tsx': ['own', '.ds-btn.al-btn-main'], // вход: во всю колонку формы (auth-login.css)
  'pages/login/MaxLoginStep.tsx': ['own', '.ds-btn.al-btn-main'],
  'pages/TwoFactorChallengePage.tsx': ['own', '.ds-btn.al-submit'],
  'pages/login/TelegramRetry.tsx': ['own', '.ds-btn.pa-outcome-action'],
  'components/diary/quickEntry/QuickWriteStep.tsx': ['own', '.ds-btn.qe-cta'], // во всю колонку действий быстрой записи
  'components/diary/quickEntry/QuickSchemaStep.tsx': ['own', '.ds-btn.qe-cta'],
  'pages/SheetPage.tsx': ['content', '.shp > .ds-btn'], // бланк по ссылке: кнопка по тексту на ≥768
  'pages/service/TicketNotFound.tsx': ['own', '.ds-btn.pa-outcome-action'],
  'components/practice/BreathActions.tsx': ['stretch', '.qb-actions'], // лист дыхания: колонка, на широком листе — строкой
  'components/practice/QuickStepBody.tsx': ['stretch', '.qs-actions'], // пошаговый лист: «Дальше» во всю ширину, как DoneSheet
  'components/therapy/TalkSheet.tsx': ['stretch', '.th-sheet-acts'],
  'sections/schemas/MineGroupsList.tsx': ['stretch', '.cs-block'],
  'sections/profile/ProfileStart.tsx': ['content', '.cpf-start-cta'], // пустой профиль: кнопка по тексту, на телефоне — во всю ширину
  'components/trackerOverlay/CompletionScreen.tsx': ['own', '.ds-btn.pt-main'], // колонка итога дня до 480
  'components/caseFlow/CaseResultStep.tsx': ['own', '.ds-btn.pt-main'], // та же колонка пути
  'components/firstEntry/FirstEntryScreen.tsx': ['own', '.fe-start.ds-btn'], // колонка первого входа --dialog-max
  'components/path/ReplyScreen.tsx': ['own', '.ds-btn.pt-main'], // колонка пути
  'components/path/PathScreen.tsx': ['own', '.ds-btn.pt-main'], // та же колонка пути
  'components/path/PlanScreen.tsx': ['own', '.ds-btn.pt-main'],
  'components/path/CriticPhrase.tsx': ['own', '.ds-btn.pt-main'], // кнопка в поле колонки пути
  'components/path/NeedPersonLink.tsx': ['own', '.ds-btn.pt-person'], // во всю колонку листа «Мне нужен человек»
  'components/selfMap/MapActions.tsx': ['own', '.ds-btn.pt-main'], // колонка «Моей карты»
  'components/therapist/fullConcept/FcAside.tsx': ['own', '.fc-resume .ds-btn'], // только уже 900, во всю колонку
  'components/therapist/concept/ConceptPicker.tsx': ['own', '.tcp-picker-foot > .ds-btn.tcp-picker-done'], // «Готово» во всю колонку листа выбора
  'sections/today/TrackerBlock.tsx': ['stretch', '.pp-block'], // блок трекера — колонка pp-block во всю ширину колонки
  'pages/subscribe/SubscribeForm.tsx': ['own', '.ap-main .ds-btn--lg'], // во всю колонку формы (PayLayout)
  'pages/subscribe/CancelControl.tsx': ['own', '.ap-main .ds-btn--lg'],
  'pages/admin/styleBook/samples.tsx': ['content', '.stb-demo .ds-btn--lg'], // образец в Книге стиля
  'pages/DonatePage.tsx': ['own', '.ap-main .ds-btn--lg'],
  'pages/InstallPage.tsx': ['own', '.ds-btn.ip-cta'], // во всю колонку шагов /install
  'sections/today/TaskCard.tsx': ['own', '.tk-card .tk-go'], // «Начать» во всю ширину карточки задания и на компьютере
  'sections/today/AllTasksOverlay.tsx': ['own', '.sk-wide-btn'], // «+ Поставить цель» во всю колонку листа «задания» (b20)
  'components/plans/PlanConfirm.tsx': ['own', '.sk-ics'], // «Сохранить план» и календарь — во всю колонку разворота (b20)
  'components/TaskCreateSheet.tsx': ['own', '.sk-submit .ds-btn'], // полоса внизу листа: по ширине колонки
  'components/CelebrationDialog.tsx': ['own', '.sk-dialog-box .ds-btn.sk-wide'], // «Закрыть» во всю ширину окна
  'components/NoteSheet.tsx': ['own', '.ds-btn.sd-note-save'], // «Сохранить» во всю колонку листа
  'components/WeeklyCardSheet.tsx': ['own', '.sd-foot.sd-foot--card > .ds-btn:last-child'], // единственная кнопка под карточкой
  'components/journey/WebJourneyHero.tsx': ['content', '.ds-btn.jr-hero-cta'], // пустой «Мой путь»: «Оценить день» по тексту на ≥768
  'sections/TherapistTodaySection.tsx': ['content', '.ce-empty-body > .ds-btn'], // пустой кабинет: «Добавить клиента»
  'journey/JourneyItemDetail.tsx': ['content', '.ds-btn.jr-share'], // shared: «Поделиться карточкой» — на телефоне во всю ширину, на ≥768 по тексту
};
function lgDecisionOk(rules: Rule[], kind: 'own' | 'stretch' | 'content', sel: string): boolean {
  const mine = rules.filter((r) => r.selectors.includes(sel) && !isPhone(r.media) && !isTouch(r.media));
  if (kind === 'own') return mine.some((r) => WIDE.test(r.body));
  if (kind === 'content') return mine.some((r) => isDesktop(r.media) && /width:\s*auto/.test(r.body));
  return mine.some((r) => /flex-direction:\s*column/.test(r.body) && !/align-items:\s*(flex-start|center|flex-end)/.test(r.body));
}

describe('компьютер ≥768 не наследует телефонную раскладку', () => {
  it.each(PHONE_ONLY)('%s: width: 100% только под телефонным @media, не в блоке касаний', (sel, decl) => {
    expect(unscopedPhone(all, sel, decl)).toEqual([]);
  });
  it.each(NEED_DESKTOP)('%s: есть правило под @media (min-width: 768px)', (spec) => {
    const [sel, file] = spec.split(':');
    expect(hasDesktopRule(file ? readCss(file) : all, sel, !!file)).toBe(true);
  });
  it.each(PHONE_SAME)('%s: телефон как в main, компьютерное — только под ≥768', (sel, base, desk) => {
    expect(phoneBaseDesk(all, sel, base, desk)).toEqual([]);
  });
  it('пункты сайдбара 44 — только под палец; на мыши не меньше 24 (WCAG 2.5.8)', () => {
    const idx = indexCssRules();
    for (const sel of ['.sb-nav > .sb-item', '.sb-links .sb-item', '.sb-legal a']) {
      expect(idx.filter((r) => r.selectors.includes(sel) && !isTouch(r.media) && /min-height:\s*44px/.test(r.body))).toEqual([]);
    }
    for (const sel of ['.sb-links .sb-item', '.sb-legal a']) {
      const base = idx.find((r) => r.selectors.includes(sel) && r.media === '' && /min-height:\s*(\d+)px/.test(r.body));
      expect(Number(base?.body.match(/min-height:\s*(\d+)px/)?.[1] ?? 0)).toBeGreaterThanOrEqual(24);
    }
  });
  it('у каждого потребителя ds-btn--lg решена ширина на компьютере (список LG)', () => {
    const used = [...tsxUsing(join(cssDir, '..'), 'ds-btn--lg'), ...tsxUsing(join(cssDir, '../../../shared/src'), 'ds-btn--lg')].sort();
    expect(used).toEqual(Object.keys(LG).sort());
    for (const [file, [kind, sel]] of Object.entries(LG)) expect([file, lgDecisionOk(all, kind, sel)]).toEqual([file, true]);
  });
});

describe('auth-pay.css: страницы подписки и доната на компьютере', () => {
  const ap = readCss('auth-pay.css');
  const desk = (sel: string) => ap.find((x) => isDesktop(x.media) && x.selectors.includes(sel))?.body.replace(/\s+/g, ' ') ?? '';
  // b28: каркас PayLayout — лист соломы и форма; колонка 640 по центру, на ≥1024 — разворот 1088.
  it('на ≥768 колонка формы — своё правило (поля страницы), на ≥1024 — разворот 1088', () => {
    expect(desk('.pa-spread.ap-main')).toMatch(/padding: 48px 32px 48px/);
    const wide = ap.find((r) => /min-width: 1024px/.test(r.media) && r.selectors.includes('.pa-spread.ap-main'))?.body ?? '';
    expect(wide).toMatch(/max-width: 1088px/);
  });
  it('на ≥768 шапка скрыта, «← На главную» показан внизу колонки формы', () => {
    const hid = ap.filter((r) => r.selectors.some((s) => s.includes('.ds-sheet-head--page')) && /display:\s*none/.test(r.body));
    expect(hid.every((r) => isDesktop(r.media))).toBe(true);
    expect(hid.flatMap((r) => r.selectors)).toEqual(['.ap-page .ds-sheet-head--page']);
    const shown = ap.filter((r) => isDesktop(r.media) && /display:\s*inline-flex/.test(r.body)).flatMap((r) => r.selectors);
    expect(shown).toContain('.ap-page .ap-home');
  });
  it('client-more.css: правила .cm-page — только через ребёнка (.cm-page > …), листы внутри страницы не затрагиваются', () => {
    const leaks = readCss('client-more.css').flatMap((r) => r.selectors).filter((s) => /\.cm-page\s+[^>\s]/.test(s));
    expect(leaks).toEqual([]);
  });
});

describe('сверка ловит нарушение и пропускает исправленное', () => {
  const lg = (css: string) => unscopedPhone(parseRules(css), '.ds-btn--lg', WIDE);
  it('width: 100% у .ds-btn--lg: без медиа, в блоке касаний и под неканоническим ≤767 — красное; под PHONE_MEDIA — зелёное', () => {
    expect(lg('.ds-btn--lg { width: 100%; }')).toHaveLength(1);
    expect(lg('@media (pointer: coarse), (max-width: 767px) { .ds-btn--lg { width: 100%; } }')).toHaveLength(1);
    expect(lg('@media (max-width: 767px) { .ds-btn--lg { width: 100%; } }')).toHaveLength(1); // не каноническая строка (phoneLayout.test)
    expect(lg(`${PHONE} { .ds-btn--lg { width: 100%; } }`)).toEqual([]);
  });
  it('отсутствие правила ≥768 — красное, наличие — зелёное; exact не принимает селектор с предком', () => {
    expect(hasDesktopRule(parseRules('.cw-list { display: block; }'), '.cw-list')).toBe(false);
    expect(hasDesktopRule(parseRules('@media (min-width: 768px) { .cw-list { display: flex; } }'), '.cw-list')).toBe(true);
    const scoped = parseRules('@media (min-width: 768px) { .ap-page--state .ds-sheet-head--page { display: none; } }');
    expect(hasDesktopRule(scoped, '.ds-sheet-head--page')).toBe(true);
    expect(hasDesktopRule(scoped, '.ds-sheet-head--page', true)).toBe(false);
  });
  it('решение по ширине кнопки: нет width — красное; есть — зелёное; растяжение колонкой и «по содержимому»', () => {
    expect(lgDecisionOk(parseRules('.st-done { margin-top: 20px; }'), 'own', '.st-done')).toBe(false);
    expect(lgDecisionOk(parseRules('.st-done { width: 100%; }'), 'own', '.st-done')).toBe(true);
    expect(lgDecisionOk(parseRules(`${PHONE} { .st-done { width: 100%; } }`), 'own', '.st-done')).toBe(false);
    expect(lgDecisionOk(parseRules('.a { display: flex; flex-direction: column; align-items: center; }'), 'stretch', '.a')).toBe(false);
    expect(lgDecisionOk(parseRules('.a { display: flex; flex-direction: column; }'), 'stretch', '.a')).toBe(true);
    expect(lgDecisionOk(parseRules('@media (min-width: 768px) { .b { width: auto; } }'), 'content', '.b')).toBe(true);
  });
  it('display: none вне точного ≤767 (в т.ч. в блоке касаний) — красное', () => {
    const bad = (css: string) => parseRules(css).filter((r) => r.selectors.includes('.x') && /display:\s*none/.test(r.body) && !isPhone(r.media));
    expect(bad('.x { display: none; }')).toHaveLength(1);
    expect(bad('@media (pointer: coarse), (max-width: 767px) { .x { display: none; } }')).toHaveLength(1);
    expect(bad(`${PHONE} { .x { display: none; } }`)).toEqual([]);
  });
  it('телефон как в main: обёртка без contents или компьютерное объявление вне ≥768 — красное; под ≥768 — зелёное', () => {
    const v = (css: string, sel: string, base: RegExp | null, d: RegExp | null) => phoneBaseDesk(parseRules(css), sel, base, d);
    expect(v('.a { display: block; }', '.a', C, null)).not.toEqual([]);
    expect(v('.a { display: contents; }', '.a', C, null)).toEqual([]);
    expect(v(`.a { display: contents; } ${PHONE} { .a { display: inline-flex; } }`, '.a', C, /inline-flex/)).not.toEqual([]);
    expect(v('.a { display: contents; } @media (min-width: 768px) { .a { display: inline-flex; } }', '.a', C, /inline-flex/)).toEqual([]);
    expect(v('.t .s { margin-top: 4px; }', '.t .s', null, /margin/)).not.toEqual([]);
    expect(v('@media (min-width: 768px) { .t .s { margin-top: 4px; } }', '.t .s', null, /margin/)).toEqual([]);
  });
});

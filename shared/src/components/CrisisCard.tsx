// Карточка поддержки при кризисных маркерах в тексте (правило №7): предлагает помощь, ничего не отправляет и не блокирует.
// Единственная копия (правило №3): фронтенды дают обёртку с tr, track и знаком (art); показ — useCrisisCardTracking.
// Стили инлайном (crisisCardStyle.ts): карточку берёт и визитка, CSS экрана туда не доезжает. Знак гаснет переменной
// --crisis-card-art (flashcard.css). flat — без своей бумаги; своя держит светлые токены (light-lock): визитка бывает тёмной.
import { scrollIntoViewSafe } from '../utils/scrollIntoView';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CRISIS_HOTLINES } from '../utils/crisisMarkers';
import { useCrisisCardTracking } from '../analytics/useCrisisCardTracking';
import { crisisCardCopy } from './crisisCardCopy';
import { CRISIS_CARD_STYLE as S, CRISIS_HUE } from './crisisCardStyle';
import { glue } from '../utils/typo';

type Tr = (ty: string, vy: string) => string;
type Track = (name: string, meta?: Record<string, unknown>) => void;

const role = ({ margin, color }: CSSProperties, name: string) =>
  ({ margin, color, font: `var(--type-${name})` }) as CSSProperties;
// font — одним свойством: раздельные fontSize/fontWeight карточки его перебили бы.
const NUM = {
  fontSize: undefined,
  fontWeight: undefined,
  letterSpacing: 0,
  whiteSpace: 'nowrap' as const,
  font: 'var(--type-num)',
};
const WINDOW = {
  lead: { ...role(S.lead, 'text'), margin: 0 },
  line: { ...S.line, padding: '8px 0' },
  main: { ...S.main, ...NUM },
  sub: { ...S.sub, ...NUM, font: 'var(--type-section)' },
  note: role(S.note, 'caption'),
  foot: role(S.foot, 'caption'),
};

export function CrisisCardView({
  surface,
  standing,
  compact,
  scrollIntoView,
  flat,
  art,
  head,
  label,
  labelAs: Label = 'span',
  children,
  tr,
  track,
}: {
  /** экран, где показалась карточка (без текста пользователя, правило №7) */
  surface?: string;
  standing?: boolean; // постоянный блок, а не показ по детекции — crisisCardCopy
  /** Только заголовок и телефоны: для низкого экрана, где всё важное должно влезть сразу. */
  compact?: boolean;
  /** Карточка, появившаяся под клавиатурой, прокручивается в видимую область (C-З7). По умолчанию — у показа по детекции, не у постоянного блока. */
  scrollIntoView?: boolean;
  flat?: boolean;
  art?: ReactNode;
  /** Шапка окна вместо своего заголовка (окно контактов): тогда и кегли — ролями окна. */
  head?: ReactNode;
  /** Надпись над заголовком (постоянный блок «Помощь рядом»). */
  label?: ReactNode;
  /** Роль надписи: блок раздела «Помощь рядом» — заголовок (h3), его находят навигацией по заголовкам. */
  labelAs?: 'span' | 'h2' | 'h3';
  children?: ReactNode;
  tr: Tr;
  track: Track;
}) {
  const onHotlineTap = useCrisisCardTracking(surface, track);
  const copy = crisisCardCopy(standing, tr);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollIntoView ?? !standing) revealAboveKeyboard(ref.current);
  }, [scrollIntoView, standing]);
  const T = head ? WINDOW : S;
  const box: CSSProperties = flat
    ? ({ margin: 0, '--crisis-card-art': 'inline-flex' } as CSSProperties) // и у flat: без значения display знака невалиден
    : ({
        '--h': CRISIS_HUE,
        '--crisis-card-art': 'inline-flex',
        padding: '18px 18px 20px',
        margin: compact ? 0 : '12px 0',
      } as CSSProperties);
  return (
    <div
      ref={ref}
      role="status"
      className={flat ? undefined : 'light-lock pp-paper'}
      data-crisis-card=""
      style={box}
    >
      {head ?? (
        <div style={S.head}>
          {art && (
            <span aria-hidden="true" style={S.art}>
              {art}
            </span>
          )}
          <div style={{ minWidth: 0 }}>
            {label && (
              <Label className="ds-label" style={S.label}>
                {label}
              </Label>
            )}
            <p style={S.title}>{glue(copy.title)}</p>
          </div>
        </div>
      )}
      {!compact && <p style={T.lead}>{glue(copy.lead)}</p>}
      <div style={S.lines}>
        {CRISIS_HOTLINES.map((hotline, i) => (
          <a
            key={hotline.tel}
            href={hotline.tel}
            onClick={onHotlineTap}
            aria-label={`Позвонить на телефон доверия ${hotline.display}`}
            // Номер — текстом самой ссылки (getByText находит ссылку), подпись аудитории — рядом.
            style={{ ...T.line, ...(i === 0 ? T.main : T.sub) }}
          >
            {hotline.display}
            {hotline.audienceNote && (
              <span style={T.note}>{hotline.audienceNote}</span>
            )}
          </a>
        ))}
      </div>
      {!compact && <p style={T.foot}>{glue(copy.foot)}</p>}
      {children}
    </div>
  );
}

/** Низ карточки — выше экранной клавиатуры: visualViewport сжимается ею, без него — innerHeight. */
export function revealAboveKeyboard(el: HTMLElement | null): void {
  if (!el || typeof window === 'undefined') return;
  const vv = window.visualViewport;
  const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const rect = el.getBoundingClientRect();
  if (rect.bottom <= visibleBottom && rect.top >= 0) return;
  scrollIntoViewSafe(el, { block: 'center' });
}

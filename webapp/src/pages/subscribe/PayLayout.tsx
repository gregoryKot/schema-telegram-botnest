// Каркас /subscribe и /donate (docs/archive/APP_2026-11.md, b28; принцип 4 — лист-герой + форма): лист
// соломы (90 — подписка и донат) со сценой FinalCorners вместо одинокого Leaf, рядом форма. На ≥1024 —
// разворот SpreadLayout (лист слева, липкий), уже — лист сверху, форма под ним. «На главную» (стрелка — BackLabel): на
// телефоне — шапкой (ds-sheet-head/ds-back, #906), на компьютере — последней строкой колонки формы.
// Страницы публичные, без useTr: тексты безличные, их передаёт страница.
import type { ReactNode } from 'react';
import '../../styles/auth-pay.css';
import { FinalCorners } from '../../components/art/SceneParts';
import { EntitySheet } from '../../components/paper/EntitySheet';
import { SpreadLayout } from '../../components/paper/SpreadLayout';
import { PAY_HUE } from './payHue';
import { BackLabel } from '../../components/NavGlyphs';

export interface PayHeroProps { label: ReactNode; title: ReactNode; lead: ReactNode }

/** Лист-герой: надпись, h1, лид (класс ap-lead — его текст сверяют тесты формы обращения), углы сцены. */
export function PayHero({ label, title, lead, short = false }: PayHeroProps & {
  /** Рядом мало содержимого (управление подпиской): на развороте лист не тянется до 380px — углы справа
   *  от текста, как на телефоне (ревью b28: лист был вдвое выше строки списания и кнопки). */
  short?: boolean;
}) {
  return (
    <EntitySheet look={{ hue: PAY_HUE }} label={label} title={title} titleAs="h1" sub={<span className="ap-lead">{lead}</span>} className={short ? 'ap-sheet ap-sheet--short' : 'ap-sheet'}>
      <FinalCorners hue={PAY_HUE} />
    </EntitySheet>
  );
}

export function PayLayout({ hero, children, home = true }: { hero: ReactNode; children: ReactNode; home?: boolean }) {
  return (
    <div className="light-lock ap-page">
      <div className="ds-sheet-head ds-sheet-head--page"><a href="/" className="ds-back"><BackLabel>На главную</BackLabel></a></div>
      <SpreadLayout className="ap-main" side={hero}>
        {children}
        {home && <a href="/" className="ds-back ap-home"><BackLabel>На главную</BackLabel></a>}
      </SpreadLayout>
    </div>
  );
}

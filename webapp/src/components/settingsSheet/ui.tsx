import '../../styles/sheet-settings.css';
import { useId } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useSheetViewportVars } from '../../hooks/useVisualViewportHeight';
import { useDialogA11y } from '../../../../shared/src/utils/dialogA11y';
import { glue } from '../../../../shared/src/utils/typo';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
import { BrandMark } from '../art/BrandMark';
import { sectionLook } from './settingsNav';

// Примитивы SettingsSheet (правило №10): вид — st-* из sheet-settings.css + ds-*;
// label у Toggle — имя switch для скринридера, обычно заголовок его строки SRow.
const onKeyActivate = (fn: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
};

/** Событие на самой подложке окна, а не всплывшее из него: клик и Enter внутри окна его не закрывают. */
const onBackdrop = (e: { target: EventTarget; currentTarget: EventTarget }) => e.target === e.currentTarget;

/** Галочка-знак вместо глифа «✓»: цвет — текущий текст (статус «Сохранено», выбранная строка, «Скопировано»). */
export function Tick() {
  return (
    <svg className="st-tick" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3 8.6l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Раздел листа — цветной лист со знаком и заголовком (оттенок и знак — sectionLook, реестр settingsNav.ts);
 *  lead — «Кабинет» терапевта: крупнее и плотнее. id нужен оглавлению и поиску. */
export function SSection({ id, label, hint, help, children }: {
  id: string; label: string; hint?: React.ReactNode; help?: React.ReactNode; children: React.ReactNode;
}) {
  const look = sectionLook(id);
  return (
    <section id={id} className={`st-section pp-paper${look?.lead ? ' st-section--lead' : ''}`} style={hueStyle(look?.hue)}>
      <div className="st-sec-head">
        {look && (look.sign === 'brand' ? <BrandMark size={40} className="pp-art st-sec-mark" /> : <SignArt sign={look.sign} size="row" />)}
        <h3 className="st-sec-title">{label}</h3>
        {help}
      </div>
      {hint && <div className="st-hint">{hint}</div>}
      <div className="st-rows">{children}</div>
    </section>
  );
}

/** Строка-поле листа: подпись и пояснение слева, контрол справа (на телефоне — под подписью). id — для поиска. */
export function SField({ id, title, sub, children }: { id?: string; title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div id={id} className="st-field">
      <div className="ds-list-body"><div className="ds-list-title">{title}</div>{sub && <div className="ds-list-sub">{sub}</div>}</div>
      <div className="st-field-ctl">{children}</div>
    </div>
  );
}

/** Знак перехода строки — тонкая стрелка вторичного цвета, не шеврон «›» (журнальный вид, не iOS). */
const Arrow = () => <span className="st-arrow" aria-hidden="true">→</span>;

export function SRow({ title, sub, right, onClick, danger, opens }: {
  title: string; sub?: React.ReactNode; right?: React.ReactNode;
  onClick?: () => void; danger?: boolean;
  /** Подэкран, который открывает строка: по этой метке лист возвращает на неё фокус (useSubViewNav). */
  opens?: string;
}) {
  const cls = `ds-list-row ds-list-row--nav ds-list-row--inset${onClick ? ' ds-list-row--hover' : ''}${danger ? ' ds-list-row--danger' : ''}`;
  return (
    <div className={cls} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} data-opens={opens}
      onKeyDown={onClick ? onKeyActivate(onClick) : undefined}>
      <div className="ds-list-body">
        <div className="ds-list-title">{title}</div>
        {sub && <div className="ds-list-sub">{sub}</div>}
      </div>
      {right ?? (onClick && <Arrow />)}
    </div>
  );
}

// busy — запрос в пути (включение пушей): тумблер бледнеет и не жмётся, спиннер — только у кнопок.
export function Toggle({ on, onClick, label, describedBy, busy }: { on: boolean; onClick: () => void; label: string; describedBy?: string; busy?: boolean }) {
  const act = busy ? () => undefined : onClick;
  return (
    <div onClick={act} role="switch" aria-checked={on} aria-label={label} aria-describedby={describedBy} tabIndex={0}
      aria-busy={busy || undefined} aria-disabled={busy || undefined} onKeyDown={onKeyActivate(act)} className="ds-switch">
      <div className="ds-switch-knob" />
    </div>
  );
}

export const ChevronVal = ({ text }: { text: string }) => <div className="st-row-right"><span className="ds-sub">{text}</span><Arrow /></div>;

export function InfoModal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  // Вложенный уровень над листом настроек: «Назад» закрывает только окно (QA 2026-11, C-З2).
  const goBack = useHistorySheet(onClose);
  // Окно — диалог: фокус внутрь, Tab не уходит в лист под ним, при закрытии фокус возвращается на вызвавшую кнопку.
  const a11y = useDialogA11y();
  const viewport = useSheetViewportVars();
  const titleId = useId();
  const close = () => goBack();
  return (
    // Подложка — не кнопка (role=button схлопывал диалог внутри в одну кнопку для скринридера):
    // клавиатуре — «Закрыть» и Escape, мыши и пальцу — клик мимо окна.
    <div className="sheet-modal" style={viewport} role="presentation" onClick={e => { if (onBackdrop(e)) close(); }}>
      <div {...a11y} aria-labelledby={titleId} className="sheet-modal-box">
        {/* glue: предлог не висит в конце строки («Данные и / конфиденциальность») */}
        <h2 id={titleId} className="dialog-title st-modal-title">{glue(title)}</h2>
        {children}
        {/* Закрыть можно было только кликом мимо или Escape — у «Сводки для
            терапевта» и пояснений не было кнопки (QA 2026-11, М11). */}
        <button type="button" className="ds-link st-act st-modal-close" onClick={close}>
          Закрыть
        </button>
      </div>
    </div>
  );
}

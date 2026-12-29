import { useState } from 'react';
import type { FlowNode } from './modeMapFlow';
import type { ModeMapNode, ModeMapKind } from '../api';
import { useTr } from '../utils/addressForm';
import '../styles/sheet-modemap.css';
import { MMIcon } from './modeMapIcons';
import { GuideTips } from './modeMap/GuideTips';

interface Props {
  nodes: FlowNode[];
  kind: ModeMapKind;
  onAdd: (node: Omit<ModeMapNode, 'position'>) => void;
  onOpenNeed: () => void;
}
type Pane = 'steps' | 'tips' | null;

function has(nodes: FlowNode[], type: string) {
  return nodes.some(n => n.type === type);
}

type Step = {
  ok: boolean;
  label: string;
  desc: string;                                  // clinical meaning of this step
  add: Omit<ModeMapNode, 'position'> | null;     // node to drop when clicked
  action?: () => void;                           // alternative click action (e.g. open a field)
  actionReady?: boolean;                         // is the action available yet
};

function mk(type: ModeMapNode['type'], label: string, extra: Partial<ModeMapNode['data']> = {}): Omit<ModeMapNode, 'position'> {
  return { id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, type, data: { label, ...extra } };
}

export function ModeMapGuide({ nodes, kind, onAdd, onOpenNeed }: Props) {
  const tr = useTr();
  const hasTrigger = has(nodes, 'trigger');
  const hasChild   = has(nodes, 'child');
  const hasCritic  = has(nodes, 'critic');
  const hasCoping  = has(nodes, 'coping');
  const hasHealthy = has(nodes, 'healthy');
  const hasBehavior = has(nodes, 'behavior');
  const hasNeed    = nodes.some(n => (n.data as { unmetNeed?: string }).unmetNeed);
  const hasSide = (type: string, side: 'A' | 'B') =>
    nodes.some(n => n.type === type && (n.data as { side?: string }).side === side);

  // ── Steps with clinical descriptions ────────────────────────────────────────
  const steps: Step[] = kind === 'couple'
    ? [
        { ok: hasSide('trigger', 'A'), label: 'Триггер',            desc: 'Что произошло между партнёрами — момент, с которого закрутился цикл',
          add: mk('trigger', 'Триггер', { side: 'A' }) },
        { ok: hasSide('child', 'A'),   label: 'Боль Партнёра А',     desc: 'Что задело А под поверхностью: страх, стыд, покинутость',
          add: mk('child', 'Уязвимый Ребёнок', { side: 'A' }) },
        { ok: hasSide('coping', 'A'),  label: 'Копинг А → бьёт по Б', desc: 'Как защищается А — именно это видит и чувствует партнёр Б',
          add: mk('coping', 'Копинг', { copingSubtype: 'over', side: 'A' }) },
        { ok: hasSide('child', 'B'),   label: 'Боль Партнёра Б',     desc: 'Копинг А задевает рану Б — активируется его Уязвимый Ребёнок',
          add: mk('child', 'Уязвимый Ребёнок', { side: 'B' }) },
        { ok: hasSide('coping', 'B'),  label: 'Копинг Б → бьёт по А', desc: 'Как защищается Б — и круг замыкается, снова запуская А',
          add: mk('coping', 'Копинг', { copingSubtype: 'avoid', side: 'B' }) },
        { ok: hasSide('healthy', 'A') || hasSide('healthy', 'B'), label: 'Здоровые Взрослые', desc: 'Кто первым замечает цикл и выходит из него — точка разрыва',
          add: mk('healthy', 'Здоровый Взрослый', { side: 'A' }) },
      ]
    : kind === 'problem'
    ? [
        { ok: hasTrigger,  label: 'Триггер',          desc: 'Что запустило цикл: ситуация, слова, воспоминание, ощущение в теле',
          add: mk('trigger', 'Триггер') },
        { ok: hasChild,    label: 'Уязвимый Ребёнок',  desc: 'Боль под поверхностью — страх, стыд, одиночество, беспомощность',
          add: mk('child', 'Уязвимый Ребёнок') },
        { ok: hasCritic,   label: 'Критик',            desc: 'Внутренний голос, который атакует ребёнка и усиливает боль',
          add: mk('critic', 'Критик') },
        { ok: hasCoping,   label: 'Копинг',            desc: 'Как защищается: избегание / капитуляция / гиперкомпенсация',
          add: mk('coping', 'Копинг', { copingSubtype: 'avoid' }) },
        { ok: hasBehavior, label: 'Поведение',         desc: 'Что человек реально делает — и к каким последствиям это ведёт',
          add: mk('behavior', 'Поведение') },
        { ok: hasNeed,     label: 'Потребность',       desc: hasChild
            ? tr('Что на самом деле было нужно ребёнку — нажми, чтобы вписать на режиме Ребёнка', 'Что на самом деле было нужно ребёнку — нажмите, чтобы вписать на режиме Ребёнка')
            : tr('Что было нужно ребёнку — сначала добавь Уязвимого Ребёнка', 'Что было нужно ребёнку — сначала добавьте Уязвимого Ребёнка'),
          add: null, action: onOpenNeed, actionReady: hasChild },
      ]
    : [
        { ok: hasChild,   label: 'Детские режимы',     desc: 'Уязвимая, сердитая, импульсивная части — где живёт боль и потребности',
          add: mk('child', 'Уязвимый Ребёнок') },
        { ok: hasCritic,  label: 'Критикующие',        desc: 'Усвоенные голоса значимых взрослых: требуют, наказывают, внушают вину',
          add: mk('critic', 'Критик') },
        { ok: hasCoping,  label: 'Копинги',            desc: 'Стратегии выживания, которые когда-то спасали, а теперь мешают',
          add: mk('coping', 'Копинг', { copingSubtype: 'avoid' }) },
        { ok: hasHealthy, label: 'Здоровый Взрослый',  desc: 'Заботливая часть: защищает ребёнка, ставит границы критику',
          add: mk('healthy', 'Здоровый Взрослый') },
      ];

  // Вместо постоянной панели — два чипа внизу справа холста; панель открывается над ними по чипу и закрывает её тот же чип или «×».
  const [pane, setPane] = useState<Pane>(null);
  const pick = (p: Pane) => setPane(cur => (cur === p ? null : p));
  const title = kind === 'couple' ? 'Цикл-клэш пары' : kind === 'problem' ? 'Цепочка цикла' : kind === 'personality' ? 'Карта режимов' : 'Группы режимов';

  // ── Advice — contextual ALERTS (state-specific) kept apart from random tips ──
  type Alert = { text: string; level: 'warn' | 'info' };
  const alerts: Alert[] = [];
  if (nodes.length > 12)
    alerts.push({ text: 'Многовато режимов. Карта показывает то, что участвует в ситуации, а не все режимы сразу.', level: 'warn' });
  if (hasCoping && !hasChild)
    alerts.push({ text: 'За копингом обычно прячется боль Уязвимого Ребёнка. Какую эмоцию он транслирует?', level: 'info' });
  if (kind === 'problem' && hasChild && hasCoping && !hasNeed)
    alerts.push({ text: tr('Назови потребность ребёнка — именно она становится целью терапии.', 'Назовите потребность ребёнка — именно она становится целью терапии.'), level: 'info' });
  const close = <button onClick={() => setPane(null)} aria-label="Закрыть" className="ds-btn ds-btn--icon mm2-x"><MMIcon name="close" size={14} /></button>;
  const stepsPane = (
    <>
      <div className="mm2-guide-head"><span className="ds-label">{title}</span>{close}</div>
      <div className="mm2-guide-lead">
        {kind === 'couple'
          ? tr('Копинг А ранит Б → копинг Б ранит А — порочный круг. Помечай режимы партнёром (А/Б). Нажми на шаг, чтобы добавить его.', 'Копинг А ранит Б → копинг Б ранит А — порочный круг. Помечайте режимы партнёром (А/Б). Нажмите на шаг, чтобы добавить его.')
          : kind === 'problem'
          ? tr('Триггер → боль → защита → последствия → потребность. Нажми на шаг, чтобы добавить его на холст.', 'Триггер → боль → защита → последствия → потребность. Нажмите на шаг, чтобы добавить его на холст.')
          : tr('Основные группы режимов клиента. Нажми, чтобы добавить недостающий.', 'Основные группы режимов клиента. Нажмите, чтобы добавить недостающий.')}
      </div>
      <div>
        {steps.map((s, i) => {
          const clickable = !s.ok && (!!s.add || (!!s.action && s.actionReady));
          return (
            <button key={i} disabled={!clickable}
              onClick={() => { if (!clickable) return; if (s.add) onAdd(s.add); else s.action?.(); }}
              title={clickable ? (s.add ? 'Добавить на холст' : 'Открыть поле') : undefined}
              className={`mm2-step${clickable ? ' is-click' : ''}`}>
              <span className={`mm2-step-n${s.ok ? ' is-done' : clickable ? ' is-click' : ''}`}>
                {s.ok ? <MMIcon name="check" size={12} /> : clickable ? <MMIcon name={s.add ? 'plus' : 'edit'} size={11} /> : i + 1}
              </span>
              <span>
                <span className={`mm2-step-t${s.ok ? ' is-done' : ''}`}>{i + 1}. {s.label}</span>
                <span className="mm2-step-d">{s.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
      {alerts.length > 0 && ( /* что нужно этой карте сейчас — отдельно от случайных советов */
        <div className="mm2-alerts">
          {alerts.map((a, i) => (
            <div key={i} className={`mm2-alert${a.level === 'warn' ? ' is-warn' : ''}`}>{a.level === 'warn' ? <span className="pa-alert-sign is-error" aria-hidden="true" /> : <b>i</b>}<span>{a.text}</span></div>
          ))}
        </div>
      )}
    </>
  );
  const done = steps.filter(s => s.ok).length;
  const chip = (p: Pane, label: string, hint: string) => (
    <button type="button" aria-expanded={pane === p} onClick={() => pick(p)} title={hint} className={`ds-btn ds-btn--quiet mm2-guide-chip${pane === p ? ' is-on' : ''}`}>{label}</button>
  );
  return (
    <div className="mm2-guide-dock">
      {pane && <div className="ds-card mm2-guide">{pane === 'steps' ? stepsPane : <GuideTips kind={kind} close={close} />}</div>}
      <div className="mm2-guide-chips">
        {chip('steps', `${title} · ${done} из ${steps.length}`, `Шаги карты: на холсте ${done} из ${steps.length}`)}
        {chip('tips', 'Советы', 'Советы из справочника')}
      </div>
    </div>
  );
}

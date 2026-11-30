import type { TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import { PHASE_TITLES } from '../../../../../shared/src/schemaTherapy/guide/address/addressTitlesPhase';
import { pathSheetLook } from '../../../../../shared/src/theme/pathLook';
import { phaseLabel, type PhaseView } from '../../../sections/guide/guideReferencePhases';
import { GuideLinkRows } from './GuideLinkRows';
import { GuideSection } from './GuideSection';
import { GuidePoints, GuideVoice } from './GuidePoints';
import { GuidePage } from './GuideSheet';
import { GuideRelated } from './GuideRelated';
import { modeGuideLook, techniqueGuideLook } from './guideLook';
import { articleAddress } from './marks/guideMarkModel';
import { planAction, pointAction, type PlanFn } from './guidePlanAction';

/** Переходы с листа фазы: открыть лист режима, техники, заметки «Для терапевта» или соседний лист пути. */
export interface PhaseLinks {
  onOpenMode: (id: string) => void;
  onOpenTechnique: (id: TechniqueId) => void;
  onOpenNote: (id: string) => void;
  onPlan?: PlanFn;
}

const DOING = ['goal', 'timing', 'points', 'stages', 'stance', 'tasks', 'transition'] as const;
const STUCK = ['stuck', 'mistakes', 'caveats', 'variants'] as const;

/**
 * Лист вкладки «Путь терапии»: каркас GuidePage — в шапке «Фаза N» (у обзора — «Путь терапии»), герой с тем, что в фазе
 * происходит; разделы — через GuideSection с адресом («Про клиента»). Режимы, техники и заметки — переходы: их лист
 * встаёт поверх, «Назад» возвращает к фазе. Внизу — соседние листы пути. Пустой раздел не рисуется.
 */
export function PhaseGuideSheet({ view, onOpenMode, onOpenTechnique, onOpenNote, onPlan, onOpenPhase, onClose }: PhaseLinks & {
  view: PhaseView; onOpenPhase: (id: string) => void; onClose: () => void;
}) {
  const { phase, modes, techniques, notes, prev, next } = view;
  const at = articleAddress('phase', phase.id);
  const from = { kind: 'phase', id: phase.id } as const;
  const part = (key: (typeof DOING)[number] | (typeof STUCK)[number]) => {
    const value = phase[key];
    const points = Array.isArray(value) ? value.filter((p) => p.trim()) : undefined;
    if (points?.length === 0) return null;
    // Пункты с номером в тексте («1. Оценка…») — шаги: номер ставит список, иначе он двоится с точкой пункта.
    const numbered = !!points?.every((p) => /^\d+\.\s/.test(p));
    return (
      <GuideSection key={key} title={PHASE_TITLES[key]} text={Array.isArray(value) ? undefined : value} address={at(key)}>
        {points && <GuidePoints items={numbered ? points.map((p) => p.replace(/^\d+\.\s+/, '')) : points} ordered={numbered} action={pointAction(onPlan, from, key)} />}
      </GuideSection>
    );
  };
  const techniqueRows = techniques.map((t) => ({ id: t.id, name: t.name, sub: t.summary }));
  const techniqueLook = (id: string) => { const t = techniques.find((x) => x.id === id); return t ? techniqueGuideLook(t) : null; };
  const around = [
    ...(prev ? [{ id: prev.id, name: `Раньше: ${prev.name}` }] : []),
    ...(next ? [{ id: next.id, name: `Дальше: ${next.name}` }] : []),
  ];
  return (
    <GuidePage
      label={phaseLabel(view.step, phase.group)} title={phase.name} lede={phase.essence} onClose={onClose}
      look={pathSheetLook(phase.id)} more={phase.more} sources={phase.sources}
    >
      {DOING.map(part)}
      <GuideVoice lines={phase.voice} address={at('voice')} />
      {STUCK.map(part)}
      <GuideRelated groups={[
        { kind: 'mode', address: at('modeIds'), items: modes, look: modeGuideLook, onOpen: onOpenMode },
        { kind: 'technique', address: at('techniques'), action: planAction(onPlan, from, 'techniques', techniques.map((t) => t.name)), items: techniqueRows, look: techniqueLook, onOpen: (id) => onOpenTechnique(id as TechniqueId) },
        { kind: 'note', address: at('noteIds'), items: notes, onOpen: onOpenNote },
      ]} />
      <GuideLinkRows items={around} onOpen={onOpenPhase} />
    </GuidePage>
  );
}

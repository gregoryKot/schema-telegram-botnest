import type { ConcernGuide, TechniqueGuide, TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import { CONCERN_TITLES } from '../../../../../shared/src/schemaTherapy/guide/address/addressTitlesConcern';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { getProposedModeById } from '../../../../../shared/src/schemaTherapy/content/modeProposed';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { GuideClientBadge } from './GuideClientBadge';
import { GuideDivergences } from './GuideDivergences';
import { GuideRelated, type RelatedGroup } from './GuideRelated';
import type { GuideLink } from './GuideLinkRows';
import { GuideSection } from './GuideSection';
import { GuideTechniques } from './GuideTechniques';
import { modeGuideLook, schemaGuideLook } from './guideLook';
import { GuidePoints, GuideVoice } from './GuidePoints';
import { GuidePage } from './GuideSheet';
import { FoldText } from './GuideText';
import { articleAddress } from './marks/guideMarkModel';
import { pointAction, textAction, type PlanFn } from './guidePlanAction';

/** Строковые и списочные разделы статьи; режимы, схемы и техники — переходами (ниже). Вкладка — по guideTabsModel. */
type TextKey =
  | 'goal' | 'criteria' | 'origins' | 'comorbidity' | 'differential' | 'bodyImage' | 'modeModel' | 'inSession'
  | 'course' | 'crisis' | 'relationship' | 'psychoeducation' | 'formats' | 'evidence' | 'stuck';
const WHOLE = new Set<string>(['goal', 'inSession']);

/**
 * Лист статьи «Запросы и расстройства» на каркасе GuidePage с вкладками: «Кратко» — суть, цель, режимная модель и
 * типичные режимы со схемами строками (тап — их лист поверх); «Диагностика»; «На сессии» — что сказать клиенту, техники и работа в кабинете;
 * «Теория». В «Связано» под режимами и схемами — заметки «Для терапевта» о запросе (`notes`). Строка раздела — абзац, свёрнутый до первой фразы (кроме WHOLE), список — пунктами; пустой не рисуется.
 */
export function ConcernGuideSheet({ concern, techniques = [], notes = [], onOpenMode, onOpenSchema, onOpenTechnique, onOpenNote, onPlan, onClose }: {
  onPlan?: PlanFn; concern: ConcernGuide; techniques?: TechniqueGuide[]; notes?: GuideLink[]; onClose: () => void;
  onOpenMode?: (id: string) => void; onOpenSchema?: (id: string) => void; onOpenTechnique?: (id: TechniqueId) => void; onOpenNote?: (id: string) => void;
}) {
  const at = articleAddress('concern', concern.id);
  const from = { kind: 'concern', id: concern.id } as const;
  const part = (key: TextKey) => {
    const value = concern[key];
    const points = Array.isArray(value) ? value.filter((p) => p.trim()) : [];
    const text = typeof value === 'string' && value.trim() ? value : undefined;
    if (points.length === 0 && !text) return null;
    return (
      <GuideSection key={key} title={CONCERN_TITLES[key]} text={WHOLE.has(key) ? text : undefined} address={at(key)} action={points.length === 0 ? textAction(onPlan, from, key, text) : undefined}>
        {points.length > 0 ? <GuidePoints items={points} action={pointAction(onPlan, from, key)} /> : !WHOLE.has(key) && <p className="gd-text"><FoldText text={text!} /></p>}
      </GuideSection>
    );
  };
  const named = (ids: string[] = [], find: (id: string) => { name: string } | undefined) =>
    ids.flatMap((id) => { const x = find(id); return x ? [{ id, name: x.name }] : []; });
  const groups: RelatedGroup[] = [
    { kind: 'mode', address: at('modeIds'), items: named(concern.modeIds, (id) => getModeById(id) ?? getProposedModeById(id)), look: modeGuideLook, onOpen: onOpenMode },
    { kind: 'schema', address: at('schemaIds'), items: named(concern.schemaIds, getSchemaById), look: schemaGuideLook, onOpen: onOpenSchema },
    { kind: 'note', items: notes, onOpen: onOpenNote },
  ];
  return (
    <GuidePage
      label="Запрос" title={concern.name} lede={concern.essence} onClose={onClose}
      look={concernGuideLook(concern.id)} badge={<GuideClientBadge kind="concern" id={concern.id} />} more={concern.more} sources={concern.sources}
      tabs={{ kind: 'concern', articleId: concern.id, panels: {
        brief: <>{part('goal')}{part('modeModel')}<GuideRelated groups={groups} /></>,
        diagnosis: <>{(['criteria', 'origins', 'comorbidity', 'differential', 'bodyImage'] as const).map(part)}</>,
        session: (
          <>
            <GuideVoice lines={concern.voice} address={at('voice')} />
            {onOpenTechnique && <GuideTechniques techniques={techniques} address={at('techniques')} onOpen={onOpenTechnique} onPlan={onPlan && ((seed) => onPlan(seed, from))} />}
            {(['inSession', 'relationship', 'crisis', 'psychoeducation', 'formats', 'course'] as const).map(part)}
            <GuideDivergences ids={concern.divergenceIds} address={at('divergences')} />
          </>
        ),
        theory: <>{part('stuck')}{part('evidence')}</>,
      } }}
    />
  );
}

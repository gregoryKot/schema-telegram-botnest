import type { ModeGuideView } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GUIDE_CHANNELS as CHANNELS, channelLabel } from '../../../../../shared/src/therapy/plan/planItem'; // четыре канала работы с режимом, пустой не показывается
import { COMPILED_PRACTICE_NOTE, isCompiledPractice } from '../../../../../shared/src/schemaTherapy/guide/guideNotes';
import { GuideNote } from './GuideNote';
import { GuideSection } from './GuideSection';
import { GuideDivergences } from './GuideDivergences';
import { channelSeed } from './guidePlan';
import { PlanButton } from './PlanButton';
import { modeGuideLook, schemaGuideLook } from './guideLook';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { articleAddress } from './marks/guideMarkModel';
import { GuidePoints } from './GuidePoints';
import { GuideClientBadge } from './GuideClientBadge';
import { GuideRelated, type NoteLinkProps } from './GuideRelated';
import { GuideSheet, type GuideSheetActions } from './GuideTabbedSheet';

type Props = GuideSheetActions & {
  modeName: string; view: ModeGuideView;
  /** Подпись над названием: у неофициального режима — «Неофициальный режим». */
  label?: string;
  /** Тап по схеме в «Связано» — её лист; нет — названия строкой. */
  onOpenSchema?: (schemaId: string) => void;
  /** Тап по запросу в «Связано» — статья запроса; нет — группы «Запросы» нет (без перехода это тупик). */
  onOpenConcern?: (concernId: string) => void;
} & NoteLinkProps;

/**
 * Лист режима (#995) вкладками GuideSheet: герой со знаком группы (modeGuideLook); «Кратко» — суть, цель, схемы
 * строками (обратная сторона «Режимов» схемы); «На сессии» — что сказать клиенту, техники и «Что делать» карточками; «Задания»; «Теория». Открывается «Подробнее о режиме» на плашке «Обычно в методе».
 */
export function ModeGuideSheet({ modeName, view, label = 'Режим', onOpenSchema, onOpenConcern, noteLinks = [], onOpenNote, ...actions }: Props) {
  const { guide } = view;
  const at = articleAddress('mode', guide.modeId);
  const channels = CHANNELS.flatMap(({ id: key, ...c }) => {
    const lead = channelLabel(c);
    const text = guide[key]?.trim();
    const action = actions.onPlan && <PlanButton label={lead} onClick={() => actions.onPlan?.(channelSeed(key, text ?? ''))} />;
    return text ? [{ lead, text, action, address: at(key) }] : [];
  });
  return (
    <GuideSheet
      label={label} title={modeName} lede={guide.what} voice={guide.voice} view={view} {...actions}
      look={modeGuideLook(guide.modeId)} badge={<GuideClientBadge kind="mode" id={guide.modeId} />} at={at} article={{ kind: 'mode', id: guide.modeId }}
      lead={<GuideSection title="Цель" text={guide.goal} address={at('goal')} />}
      related={<GuideRelated groups={[
        { kind: 'schema', address: at('schemas'), items: view.schemas, look: schemaGuideLook, onOpen: onOpenSchema },
        { kind: 'concern', items: onOpenConcern ? view.concerns : [], look: concernGuideLook, onOpen: onOpenConcern },
        { kind: 'note', items: onOpenNote ? noteLinks : [], onOpen: onOpenNote },
      ]} />}
    >
      {channels.length > 0 && (
        <GuideSection title="Что делать">
          <GuidePoints items={channels} />
          {isCompiledPractice(guide) && <GuideNote text={COMPILED_PRACTICE_NOTE} />}
        </GuideSection>
      )}<GuideDivergences ids={guide.divergenceIds} address={at('divergences')} />
    </GuideSheet>
  );
}

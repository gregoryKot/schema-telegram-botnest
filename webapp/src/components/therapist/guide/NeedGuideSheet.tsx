import { NEED_TITLES } from '../../../../../shared/src/schemaTherapy/guide/address/addressTitlesNeed';
import { needLook } from '../../../../../shared/src/theme/entityLook';
import type { NeedGuideView } from '../../../sections/guide/guideReferenceNeeds';
import { GuideRelated } from './GuideRelated';
import { schemaGuideLook } from './guideLook';
import { GuideSection } from './GuideSection';
import { GuidePage } from './GuideSheet';
import { articleAddress } from './marks/guideMarkModel';
import { textAction, type PlanFn } from './guidePlanAction';

/**
 * Лист потребности «Справочника» на каркасе GuidePage: герой — название, суть для терапевта и знак потребности; «Фрустрация
 * в детстве»; «Ограниченное родительство»; «Связано» — текст про схемы домена и схемы строками со знаком (тап — лист схемы поверх); «Общее для домена».
 */
export function NeedGuideSheet({ need, onOpenSchema, onPlan, onClose }: {
  onPlan?: PlanFn; need: NeedGuideView; onOpenSchema: (schemaId: string) => void; onClose: () => void;
}) {
  const at = articleAddress('need', need.id);
  const { guide } = need;
  return (
    <GuidePage label="Потребность" title={need.name} lede={guide?.essence ?? ''} look={needLook(need.id)} sources={guide?.sources ?? ''} onClose={onClose}>
      <GuideSection title={NEED_TITLES.frustration} text={guide?.frustration} address={at('frustration')} />
      <GuideSection title={NEED_TITLES.care} text={guide?.care} address={at('care')} action={textAction(onPlan, { kind: 'need', id: need.id }, 'care', guide?.care)} />
      <GuideRelated groups={[
        { kind: 'schema', address: at('schemas'), text: guide?.schemas ?? need.domain.name, items: need.schemas, look: schemaGuideLook, onOpen: onOpenSchema },
      ]} />
      <GuideSection title={NEED_TITLES.domainNote} text={need.domain.note} address={at('domainNote')} />
    </GuidePage>
  );
}

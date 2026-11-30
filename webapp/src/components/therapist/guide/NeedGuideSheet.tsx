import { NEED_TITLES } from '../../../../../shared/src/schemaTherapy/guide/address/addressTitlesNeed';
import { needLook } from '../../../../../shared/src/theme/entityLook';
import type { NeedGuideView } from '../../../sections/guide/guideReferenceNeeds';
import { GuideRelated } from './GuideRelated';
import { schemaGuideLook } from './guideLook';
import { GuideSection } from './GuideSection';
import { GuidePage } from './GuideSheet';
import { articleAddress } from './marks/guideMarkModel';
import { sectionSeed, type PlanFromSheet } from './guidePlan';
import { PlanButton } from './PlanButton';

/**
 * Лист потребности «Справочника» на каркасе GuidePage: герой — название, суть для терапевта и знак потребности; «Фрустрация
 * в детстве»; «Ограниченное родительство»; «Связано» — текст про схемы домена и схемы строками со знаком (тап — лист схемы поверх); «Общее для домена».
 */
export function NeedGuideSheet({ need, onOpenSchema, onPlan, onClose }: {
  need: NeedGuideView; onOpenSchema: (schemaId: string) => void; onPlan?: PlanFromSheet; onClose: () => void;
}) {
  const at = articleAddress('need', need.id);
  const { guide } = need;
  // «Ограниченное родительство» — в план целиком, рубрику выбирает терапевт (реестр: need.care — выбор).
  const care = guide?.care?.trim();
  const plan = onPlan && care && (
    <PlanButton label={NEED_TITLES.care} field="care" onClick={() => onPlan(sectionSeed('need', 'care', care, NEED_TITLES.care), { kind: 'need', id: need.id })} />
  );
  return (
    <GuidePage label="Потребность" title={need.name} lede={guide?.essence ?? ''} look={needLook(need.id)} sources={guide?.sources ?? ''} onClose={onClose}>
      <GuideSection title={NEED_TITLES.frustration} text={guide?.frustration} address={at('frustration')} />
      <GuideSection title={NEED_TITLES.care} text={guide?.care} address={at('care')} action={plan || undefined} />
      <GuideRelated groups={[
        { kind: 'schema', address: at('schemas'), text: guide?.schemas ?? need.domain.name, items: need.schemas, look: schemaGuideLook, onOpen: onOpenSchema },
      ]} />
      <GuideSection title={NEED_TITLES.domainNote} text={need.domain.note} address={at('domainNote')} />
    </GuidePage>
  );
}

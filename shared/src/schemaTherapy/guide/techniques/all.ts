import type { TechniqueGuideBuilder } from '../types';
import { buildImageryRescriptingTechniques } from './imageryRescripting';
import { buildImageryTechniques } from './imagery';
import { buildChairworkTechniquesKelloggAddiction as buildChairworkTechniques } from './chairworkKelloggAddiction';
import { buildCoupleChairworkTechniques } from './couplesStevens';
import { buildChairTechniques } from './chairs';
import { buildCreativeModeWorkWithLuz as buildCreativeModeWorkTechniques } from '../luzSourcesWrap';
import { buildRolePlayArntzTechniques } from './rolePlayArntz';
import { buildCognitiveArntzTechniques } from './cognitiveArntz';
import { buildFarrellPlanTechniques } from './farrellPlans';
import { buildGoodParentScriptTechniques } from './goodParentScript';
import { buildFarrellShawMonitoringTechniques } from './farrellShawMonitoring';
import { buildStoryUnmetNeedTechniques } from './storyUnmetNeed';
import { buildEmpathicConfrontationTechniques } from './empathicConfrontation';
import { buildStanceTechniques } from './stance';
import * as lh from './luzHomeworkWrap';
import { buildPatternBreakingTechniquesKellogg as buildPatternBreakingTechniques } from './prosConsKellogg';
import { buildLimitedReparentingWithLuz } from './luzReparentingWrap';
import { buildRelationshipTechniques } from './relationship';
import { buildImageryMoreTechniques } from './imageryMoreRoedigerImg';
import { buildSafetyBubbleTechniques } from './safetyBubble';
import { buildProbePhrasesTechniques } from './probePhrases';
import { buildIntimacyDialogueTechniques } from './intimacyDialogue';
import { buildTraumaMapTechniques } from './traumaMap';
import { buildImageryRecentTechniques } from './imageryRecent';
import { buildThreePartsCheckInTechniques } from './threePartsCheckIn';
import { buildCopingBypassTechniques } from './copingBypass';
import { buildModeFiguresTechniques } from './modeFigures';
import { buildImageryModeDialogueTechniques } from './imageryModeDialogue';
import { buildFormulationWithLuz as buildFormulationTechniques } from './luzFamilyWrap';
import { buildEvidenceWorkWithLuz as buildEvidenceWorkTechniques } from './luzEvidenceWrap';
import { buildEvidenceLifeReviewTechniques } from './evidenceLifeReview';
import { buildRuptureRepairTechniques } from './ruptureRepairReiss';
import { buildBodyGroundingTechniques } from './bodyGrounding';
import { buildBodyValuesTechniques } from './bodyValues';
import { buildOnlineTechniques } from './online';
import { buildNeedVsWishTechniques } from './couplesStevens';
import { buildAttunementNeedsTechniquesKellogg as buildAttunementNeedsTechniques } from './threeChairsKellogg';
import { buildMeaningGuiltTechniques } from './meaningGuilt';
import { buildSchemaDialogueTechniques } from './schemaDialogue';
import { buildBorrowedCbtTechniques } from './borrowedCbt';
import { buildBorrowedDbtTechniques } from './borrowedDbtRoedigerSkills';
import { buildBorrowedThirdWaveTechniques } from './borrowedThirdWave';
import { buildBorrowedTraumaWithChild as buildBorrowedTraumaTechniques } from './borrowedTraumaChild';
import { buildHealthyAdultPlanTechniques } from './healthyAdultPlan';
import { buildGenogramTechniques } from './genogram';
import { buildChildModePlayTechniques } from './childModePlay';
import { buildInnerHouseTechniques } from './innerHouse';
import { buildFamilyMappingTechniques } from './familyMapping';
import { buildParentalPresenceTechniques } from './parentalPresence';
import { buildInnerHomeResourcingTechniques } from './innerHomeResourcing';
import { buildAffirmingVoiceTechniques } from './affirmingVoice';
import { buildDreamChairworkTechniques } from './dreamChairwork';
import { buildPerspectiveChangeTechniques } from './perspectiveChange';
import { buildBodyModePositionsTechniques } from './bodyModePositions';
import { buildMindfulnessPracticesTechniques } from './mindfulnessPractices';
import { buildSchemaAwarenessTechniques } from './schemaAwareness';
import { buildHealthyModesMindfulnessTechniques } from './healthyModesMindfulness';
import { buildMindfulTalkTechniques } from './mindfulTalk';
import { buildEmotionalResonanceSphereTechniques } from './emotionalResonanceSphereRoedigerChairs';
import { buildStevensReissTechniques } from './stevensReissChain';
import { buildGriefChairworkTechniques } from './griefChairwork';
import { buildAssertivenessRehearsalTechniques } from './assertivenessRehearsal';
import { buildIllnessChairworkTechniques } from './illnessChairwork';
import { buildProtagonistDoublingTechniques } from './protagonistDoubling';
import { buildSupportiveCommitteeChairsTechniques } from './supportiveCommitteeChairs';
import { buildDecisionForceFieldTechniques } from './decisionForceField';
import { buildPositiveSchemaBuildingTechniques } from './positiveSchemaBuilding';
import { buildIllnessChairRoomTechniques } from './illnessChairRoom';

/** Вся библиотека техник в порядке показа. */
export const TECHNIQUE_BUILDERS: TechniqueGuideBuilder[] = [
  buildImageryRescriptingTechniques,
  buildImageryTechniques,
  buildChairworkTechniques,
  buildCoupleChairworkTechniques,
  buildChairTechniques,
  buildCreativeModeWorkTechniques,
  buildRolePlayArntzTechniques,
  buildCognitiveArntzTechniques,
  buildFarrellPlanTechniques,
  buildFarrellShawMonitoringTechniques,
  buildEmpathicConfrontationTechniques,
  buildCopingBypassTechniques,
  buildModeFiguresTechniques,
  buildStanceTechniques,
  buildMindfulnessPracticesTechniques,
  buildSchemaAwarenessTechniques,
  buildHealthyModesMindfulnessTechniques,
  buildMindfulTalkTechniques,
  buildEmotionalResonanceSphereTechniques,
  lh.buildHomeworkWithLuz,
  buildPatternBreakingTechniques,
  buildLimitedReparentingWithLuz,
  buildRelationshipTechniques,
  buildImageryMoreTechniques,
  buildStoryUnmetNeedTechniques,
  buildSafetyBubbleTechniques,
  buildImageryModeDialogueTechniques,
  buildFormulationTechniques,
  buildGenogramTechniques,
  buildChildModePlayTechniques,
  buildInnerHouseTechniques,
  buildFamilyMappingTechniques,
  buildParentalPresenceTechniques,
  buildInnerHomeResourcingTechniques,
  buildAffirmingVoiceTechniques,
  buildDreamChairworkTechniques,
  buildPerspectiveChangeTechniques,
  buildBodyModePositionsTechniques,
  buildEvidenceWorkTechniques,
  buildEvidenceLifeReviewTechniques,
  buildRuptureRepairTechniques,
  lh.buildChildCareWithLuz,
  buildGoodParentScriptTechniques,
  buildHealthyAdultPlanTechniques,
  buildBodyGroundingTechniques,
  buildProbePhrasesTechniques,
  buildThreePartsCheckInTechniques,
  buildBodyValuesTechniques,
  buildIntimacyDialogueTechniques,
  buildTraumaMapTechniques,
  buildImageryRecentTechniques,
  buildOnlineTechniques,
  buildAttunementNeedsTechniques,
  buildNeedVsWishTechniques,
  buildMeaningGuiltTechniques,
  buildSchemaDialogueTechniques,
  buildBorrowedCbtTechniques,
  buildBorrowedDbtTechniques,
  buildBorrowedThirdWaveTechniques,
  buildBorrowedTraumaTechniques,
  buildStevensReissTechniques,
  buildGriefChairworkTechniques,
  buildAssertivenessRehearsalTechniques,
  buildIllnessChairworkTechniques,
  buildProtagonistDoublingTechniques,
  buildSupportiveCommitteeChairsTechniques,
  buildDecisionForceFieldTechniques,
  buildPositiveSchemaBuildingTechniques,
  buildIllnessChairRoomTechniques,
];

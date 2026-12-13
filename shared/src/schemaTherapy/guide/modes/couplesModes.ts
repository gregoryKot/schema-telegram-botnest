import { healthyAdultMore as healthyAdultBase } from './healthyAdultArntz';
import { detachedMore as detachedBase } from './detachedProtectorArntz';
import { punitiveMore as punitiveBase } from './punitiveCriticArntz';
import { angryChildMoreBpd as angryBase } from './angryChildBpd';
import { demandingCriticFarrell as demandingBase } from './criticFarrell';
import { CRITIC_HEALTHY_PART, CRITIC_HEALTHY_REF } from './modeGroupShared';

/** Дополнения из книги о парах к разделам режимов: вынесено, чтобы файлы разделов не росли. */
export { healthyAdultBetween } from './healthyAdultArntz';
export { punitiveVoice } from './punitiveCriticArntz';
export { angryChildMoreTechniques } from './angryChildBpd';

export const healthyAdultMore: string[] = [
  ...healthyAdultBase,
  'Три процесса Здорового Взрослого по Рёдигеру: осознанное самонаблюдение, беспристрастная переоценка, плодотворное самообучение.\nОт Отстранённого Защитника он отличается тем, что остаётся в контакте с базовыми эмоциями и не идёт на поводу у социальных — стыда, вины, превосходства [Симеоне-ДиФранческо, гл. 6].',
  'Здоровый Взрослый — «исполнительный орган»: питает и защищает Уязвимого Ребёнка, ставит границы Сердитому и Недисциплинированному Ребёнку, обезоруживает копинг и родительские режимы [Симеоне-ДиФранческо, гл. 12].\nПомогают:\n— серфинг побуждений: наблюдать, как оно нарастает и спадает;\n— осознанность как дистанция;\n— синтез принятия и изменения.\nУбеждения, которые не меняются, не переубеждают, а распознают и прерывают копинг.',
];

export const detachedMore: string[] = [
  ...detachedBase,
  'Отличить от Здорового Взрослого [Симеоне-ДиФранческо, гл. 6]: оба выглядят разумно, но Здоровый Взрослый остаётся в контакте с базовыми эмоциями и не закрывается, а отстранённый разум их отключает.',
];

export const punitiveMore: string[] = [...punitiveBase, CRITIC_HEALTHY_REF];

export const demandingCriticFarrell: string[] = [
  ...demandingBase,
  CRITIC_HEALTHY_PART,
];

export { vulnerableChildMore } from './moreSplitCouples';

export const angryChildMoreBpd: string[] = [
  ...angryBase,
  'Гнев и отвращение — Сердитый Ребёнок: задет запрос на самоутверждение; страх и печаль — Уязвимый [Симеоне-ДиФранческо, гл. 8]. Это спектр, а не две коробки; чтобы выйти на эмоцию, спрашивают о теле — что в груди или животе.',
];

export { undisciplinedMore } from './moreSplitCouples';

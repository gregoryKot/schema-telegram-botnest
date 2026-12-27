import type { BetweenSessionsItem } from '../types';
import { copingFarrellAggr, copingFarrellAvoid } from './copingFarrell';
import { copingFarrellSurrender } from './copingFarrell';
import { surrenderHeathRoediger } from './surrenderRoediger';
import { aggrandiserHeathDosbor } from '../heathDosborMore';
import { SELF_AGGRANDISER_MORE } from './beharyMore';
import { aggrBetweenY3 } from './selfAggrandiserYoung3';
import { aggrYoung3Roediger } from './selfAggrandiserRoediger';
import { selfAggrandiserMore } from './selfAggrandiserCambridge';
import { angryProtectorMore } from './angryProtectorMore';
import { avoidanceMore } from './modesStevens';
import * as cambB from './avoidanceCambridgeB';
import * as cc from './modesCambridgeC';
import * as stv from './copingStevens';

/** «Подробнее» копинг-режимов: прежние списки и добавки Стивенс–Рёдигер. */
export const compliantSurrenderMoreAll: string[] = [
  ...stv.compliantSurrendererStevens,
  'Обычно за режимом стоят Эмоциональная депривированность, Покорность или Самопожертвование; он избегает критики и наказания. Сильная сторона режима — чуткость к другим [Хис, гл. 11].\nОкружение охотно подкрепляет режим: рядом с таким человеком людям хорошо, и они ему об этом говорят. Поэтому клиент учится различать, где забота о других здорова, а где это уже копинг. Мерило — осталось ли место своим потребностям.\nНа сессии режим заметен, когда клиент с порога расспрашивает терапевта о его делах, словно близкий друг [Арнтц, 2.2.3].',
  'Если клиент разрывается между «подчиниться» и «рассердиться», ставят три стула: для Требовательного Критика, Сердитого Ребёнка и Здорового Взрослого [Арнтц, 8.3].',
  'Разговор, где нужна граница, сначала репетируют в образе будущего, а потом пробуют вживую [Кембридж, бокс 9.12].',
  'С послушным клиентом терапевт легко начинает командовать: режимы дополняют друг друга. Помогает замечать в себе эту реакцию [Хис, гл. 12].',
  '«Хороший клиент» легко обходит работу с чувствами. Ход Рёдигера по шагам [Рёдигер, гл. 6]:\n— вместе оценить прогресс;\n— терапевт пересаживается на отдельный стул «плохого терапевта» и оттуда называет застой и избегание;\n— возвращается на стул «хорошего терапевта» рядом с клиентом и поддерживает его гнев, обращённый к пустому стулу;\n— потом образ, в котором клиент делает то, чего хочет.\nТак возвращаются доступ к запертой злости и умение говорить о своём прямо. Со своего обычного стула терапевт ничего критического не говорит.',
  'На сессии режим выглядит идеальным клиентом: вежлив, со всем согласен, не раздражается даже на опоздание терапевта и спрашивает: «хорошо ли у меня получается быть клиентом?».\nКорни бывают и вне семьи: покорность — способ выжить при дискриминации.\nПлатить приходится своими правами и потребностями. Гнев от уступок копится и однажды может прорваться насилием [Рафаэли, гл. 11].',
  ...copingFarrellSurrender,
].concat(surrenderHeathRoediger);

export const worryingOcMoreAll: string[] = [
  ...stv.worryingOcStevens,
  'В Кембриджском руководстве похожий режим назван Overanalysing [Кембридж, табл. 1.2]. Частый при Негативизме / Пессимизме и Уязвимости.',
  'Беспокоящегося можно посадить на отдельный стул и расспросить из Здорового Взрослого: так от его доводов появляется дистанция [Кембридж, гл. 13].',
  'Пессимизм клиента заражает и терапевта.',
];

export const avoidantProtectorMoreAll: string[] = [
  ...stv.avoidantProtectorStevens,
  ...copingFarrellAvoid,
  'Режим может охватить всю жизнь: любовь, работу, простые радости. Такая жизнь в тесных рамках кажется человеку жалкой, но всё же лучше, чем риск снова испытать боль [Рафаэли, гл. 6].',
  'Избегают и в мыслях: отгоняют воспоминания, заполняют время удовольствиями, обрывают отношения при первом намёке на обязательства. Отвлечение работает недолго, одиночество и пустота остаются [Рафаэли, гл. 6].',
].concat(avoidanceMore, cambB.avoidantProtectorCambridgeBMore);

export const selfAggrandiserMoreAll: string[] = [
  ...cc.aggrandiserMoreBase,
  ...copingFarrellAggr,
  ...selfAggrandiserMore,
  ...cc.aggrandiserFlatteryMore,
].concat(
  stv.selfAggrandiserDiaryStevens,
  aggrandiserHeathDosbor,
  SELF_AGGRANDISER_MORE,
  aggrYoung3Roediger,
  [
    'Гиперкомпенсация складывается ещё в детстве:\n— ребёнок, которому не хватало внимания, добывает его обаянием, игрой, артистизмом;\n— стыдящийся себя рвётся обогнать сверстников или командовать ими;\n— запуганный прячет страх за напускной крутизной.\nНарциссизм — образец этого стиля: статус, внешность и успех поверх пустоты, одиночества и неполноценности; родители часто не замечали эмоциональных потребностей ребёнка и использовали его для своих.\nТриумф облегчает ненадолго, а схему не лечит: кажется, что всё решит ещё один успех, но при серьёзной неудаче схема включается и грандиозность рассыпается [Рафаэли, гл. 7].',
  ],
);

export const angryProtectorMoreAll: string[] = [
  ...angryProtectorMore,
  ...cc.angryProtectorCambridgeCMore,
  ...stv.angryProtectorStevens,
];

export const selfAggrandiserBetweenAll: BetweenSessionsItem[] = [
  ...aggrBetweenY3,
  ...stv.selfAggrandiserBetween,
];

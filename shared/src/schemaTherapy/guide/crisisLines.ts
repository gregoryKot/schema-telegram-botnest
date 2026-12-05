// Номера кризисных линий в текстах справочника: берутся из кризисной карточки (правило №7), не пишутся литералом.
import { CRISIS_HOTLINES } from '../../utils/crisisMarkers';

/** Взрослая линия: первая в кризисной карточке. */
export const ADULT_LINE = CRISIS_HOTLINES[0].display;

/** Детская линия: вторая, с подписью аудитории. */
export const CHILD_LINE = CRISIS_HOTLINES[1].display;

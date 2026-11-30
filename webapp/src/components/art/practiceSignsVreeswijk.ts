// Знаки «Для терапевта» по ван Фресвайку: паузы, сессии и скан тела.
import type { GuideSign } from './guideSignsModel';
export const VREESWIJK_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  mbst_protocol: 'breathing_space',
  mbst_sessions: 'house_floors',
  mindfulness_programs: 'body_scan',
  mbst_suitability: 'if_then',
  mbst_group_difficulties: 'pause_talk',
};

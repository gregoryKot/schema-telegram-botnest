import type { TherapyRelationInfo } from '../../api';
import { ownTherapistRelation } from '../../../../shared/src/therapy/ownTherapist';
import { isSessionToday, upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { sessionMoment } from '../today/model';
import { formatMoment } from '../../../../shared/src/utils/dateText';
export interface SessionBannerInfo { label: string; isToday: boolean; partnerName?: string | null }

/** Ближайшая встреча со СВОИМ терапевтом; нет связи или даты — null. */
export function sessionBannerOf(relation: TherapyRelationInfo | null | undefined): SessionBannerInfo | null {
  const own = ownTherapistRelation(relation);
  if (!own) return null;
  const at = upcomingSession(own.nextSession, own.meetingDays);
  if (!at) return null;
  const label = formatMoment(sessionMoment(at), { weekday: 'short', day: 'numeric', month: 'short' });
  return { label, isToday: isSessionToday(at), partnerName: own.partnerName };
}

import { GroupSkeleton } from './GroupSkeleton';
import { TherapistRequestSection } from './TherapistRequestSection';
import { useIsTherapist } from './useIsTherapist';

/** Блок «Роль психолога» только клиенту: действующему терапевту предлагать заявку нечего (как в настройках). */
export function TherapistRoleGroup() {
  const isTherapist = useIsTherapist();
  if (isTherapist === null) return <GroupSkeleton />;
  return isTherapist ? null : <TherapistRequestSection />;
}

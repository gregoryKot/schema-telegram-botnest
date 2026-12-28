// Чей это код — до подключения, как на экране согласия по ссылке (JoinConfirmSheet).
import { api } from '../../api';
import { useInvitePreview } from '../../../../shared/src/therapy/useInvitePreview';
import { inviteFromLine } from '../../../../shared/src/therapy/therapistLinkCopy';

/** Вызывать с `key={code}`: у нового кода имя прежнего не показывается. */
export function TherapistCodeName({ code }: { code: string }) {
  const preview = useInvitePreview(api.previewTherapyInvite, code, true);
  if (preview.state === 'invalid') {
    return <p className="st-text" role="status">Этот код не действует: использован, отозван или прошла неделя.</p>;
  }
  if (preview.state !== 'ok' || !preview.therapistName) return null;
  return <p className="st-strong" role="status">{inviteFromLine(preview.therapistName)}</p>;
}

import { therapistNameLine } from '../../../../shared/src/therapy/therapistLinkCopy';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import type { SessionBannerInfo } from './sessionBanner';
import '../../styles/practice-selfhelp.css';

// « · Терапевт: Имя»: «·» и «Терапевт:» держатся с соседним словом; имя — данные человека (glueSpaces), переносится (g4 r5).
const partnerTail = (name: string) => glueSpaces(` · ${therapistNameLine(name.trim()).replace(/^(\S+:) +/, '$1\u00a0')}`);

/** Встреча с терапевтом. Стоит НИЖЕ кризисного пути: связь приезжает с сервера позже кадра и сверху сдвигала «Мне плохо». */
export function SessionLine({ banner }: { banner: SessionBannerInfo }) {
  return (
    <div className="cp-block">
      <div className={'ds-sub cp-session' + (banner.isToday ? ' is-today' : '')}>
        {banner.isToday ? '● Сегодня встреча' : `Следующая встреча: ${banner.label}`}
        {banner.partnerName && <span>{partnerTail(banner.partnerName)}</span>}
      </div>
    </div>
  );
}

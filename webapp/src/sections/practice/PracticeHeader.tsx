import { SelfHelpEntry } from './SelfHelpEntry';
import { CustomizeLink } from '../../components/customize/CustomizeGear';
import '../../styles/practice-selfhelp.css';

/** Шапка «Практики»: надпись и заголовок; справа в ряду надписи — «Важное о самопомощи» (знак Limits вместо ⚠,
 * читался ошибкой) и «Настроить инструменты» (в ряд с заголовком не влезали уже на 1280). Телефон: в шапке только «Настроить»,
 * «Важное» — под вводной практик (HereAndNowIntro); своей подписи у шапки нет: вводный текст один — HereAndNowIntro. */
export function PracticeHeader({ phone, onCustomize }: { phone: boolean; onCustomize: () => void }) {
  return (
    <div className="cp-head">
      <div className="cp-head-row">
        <div className="ds-eyebrow">Практики</div>
        <span className="cp-head-end">{!phone && <SelfHelpEntry />}<CustomizeLink label="Настроить инструменты" onClick={onCustomize} /></span>
      </div>
      <h1 className="ds-h1">Здесь и сейчас</h1>
    </div>
  );
}

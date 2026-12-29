import { SelfHelpEntry } from './SelfHelpEntry';
import { PageHeader } from '../../components/PageHeader';
import { CustomizeLink } from '../../components/customize/CustomizeGear';
import '../../styles/practice-selfhelp.css';

/** Шапка «Практики»: надпись и заголовок; справа в ряду надписи — «Важное о самопомощи» (знак Limits вместо ⚠,
 * читался ошибкой) и «Настроить инструменты» (в ряд с заголовком не влезали уже на 1280). Телефон: в шапке только «Настроить»,
 * «Важное» — под вводной практик (HereAndNowIntro); своей подписи у шапки нет: вводный текст один — HereAndNowIntro. */
export function PracticeHeader({ phone, onCustomize }: { phone: boolean; onCustomize: () => void }) {
  return (
    <PageHeader eyebrow="Практики" title="Здесь и сейчас"
      actions={<>{!phone && <SelfHelpEntry />}<CustomizeLink label="Настроить инструменты" onClick={onCustomize} /></>} />
  );
}

// Постоянная точка входа к кризисной помощи на сайте (дизайн-аудит 2026-08,
// В2): раньше карточка на webapp показывалась только реактивно, по
// срабатыванию crisisMarkers в тексте — постоянного «спасательного круга» не
// было. Текст и структура — по образцу helpSection/CrisisSheet.tsx мини-аппа
// (правило №3: контент выверен, не переписываем заново). CrisisCard — без
// surface: это не реактивный показ по детекции, а постоянный блок (см.
// useCrisisCardTracking — карточка без surface не засоряет crisis_card_shown).
// «Помощь рядом» — один лист на все три места (редизайн 2026-11, b12): блок раздела на
// компьютере, раскрытие строки «Мне очень плохо» на телефоне (inset — без своей бумаги и знака,
// на розовом листе строки; «Помощь рядом» — надписью, а не заголовком между строкой и карточкой)
// и лист контактов. 112 и разговор с близким — на той же
// бумаге, что телефоны доверия, а не серым абзацем под ней; 112 — ссылкой tel:.
import { CrisisCard } from '../../components/CrisisCard';
import { WindowHead } from '../../components/WindowHead';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { crisisCardCopy } from '../../../../shared/src/components/crisisCardCopy';
import { useTr } from '../../utils/addressForm';
import { glue } from '../../../../shared/src/utils/typo';

/** heading — блок раздела: надпись «Помощь рядом» — заголовок h3, как у соседних блоков страницы.
 *  onSheet — в окне контактов: шапка окна со знаком вместо своей. signless — без своего сердца: вплотную выше стоит квадрат «Мне плохо» со своим (ревью g4 r3). */
export function CrisisBlock({ inset, heading, signless, onSheet }: { inset?: boolean; heading?: boolean; signless?: boolean; onSheet?: boolean }) {
  const tr = useTr();
  const label = 'Помощь рядом';
  const head = onSheet && <WindowHead care sign={ENTITY_LOOK.sos.sign} label={label} title={crisisCardCopy(true, tr).title} />;
  return (
    <CrisisCard standing flat={inset || onSheet} head={head || undefined} signless={signless} label={inset ? undefined : label} labelAs={heading ? 'h3' : 'span'}>
      <div className="cr-more">
        <p className="cr-line">
          Если есть угроза жизни —{'\u00a0'}<a className="cr-112" href="tel:112">112</a>
        </p>
        <p className="cr-text">{glue('Разговор с близким человеком тоже считается: иногда одно сообщение «мне плохо» — уже первый шаг.')}</p>
      </div>
    </CrisisCard>
  );
}

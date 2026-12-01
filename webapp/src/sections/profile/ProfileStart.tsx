// Пустой профиль (b21): вместо стены нулей и трёх пустых карточек — заголовок, строка «откуда это»
// и одна залитая кнопка, без сцены-громадины (#2047). Кнопка — «Пройти тест»: из всего, что
// профиль собирает, только портрет нельзя начать на другом экране (отметку дня ведёт «Сегодня»,
// а портрет без теста пуст), и его объяснение «откуда это» уже есть (portraitTexts.emptyCard).
// Это блок «Мой портрет» в пустом состоянии: «Настроить экран» прячет его вместе с портретом.
import { useTr } from '../../utils/addressForm';
import { portraitTexts } from '../../../../shared/src/portrait/portraitTexts';
import { glue } from '../../../../shared/src/utils/typo';

export function ProfileStart({ onTakeTest }: { onTakeTest?: () => void }) {
  const txt = portraitTexts(useTr());
  return (
    <section className="pp-block cpf-start">
      <div className="cpf-start-body">
        <h2 className="pp-hero-title">{txt.title}</h2>
        <p className="pp-hero-text">{glue(txt.emptyCard)}</p>
        {onTakeTest && <button type="button" className="ds-btn ds-btn--lg cpf-start-cta" onClick={onTakeTest}>{txt.takeTest}</button>}
      </div>
    </section>
  );
}

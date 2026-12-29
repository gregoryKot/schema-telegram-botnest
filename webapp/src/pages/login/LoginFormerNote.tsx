import { useTr } from '../../utils/addressForm';
import { botSigninUrl } from '../../utils/botConfig';
import { OPERATOR_EMAIL } from '../../legal/operator';

// Прежние способы входа на сайт, которых больше нет: Google и Telegram (запрос
// Роскомнадзора: пользователей из России нельзя авторизовать через иностранный
// сервис) и почта (решение владельца, ч. 10 ст. 8 149-ФЗ). Без подсказки человек
// решит, что аккаунт пропал. Почта и Google: вопрос виден сразу, ответ — по тапу (К29).
//   Telegram — видно сразу (LoginTelegramNote): сначала добавить вход там, иначе здесь откроется
//   пустой аккаунт. Кнопка ведёт в чат бота на шаг «Добавить вход» — это не вход.
//   Почта и Google: VK ID или Яндекс ID привязывают там, где сайт ещё открыт; иначе — письмо оператору.
// Безродно в обеих формах: «вход был», а не «входил».
export function LoginTelegramNote() {
  const tr = useTr();
  return (
    <div className="al-tg" data-testid="login-telegram-note">
      <p className="al-tg-title">Уже есть записи в Telegram?</p>
      <p className="al-note">{tr(
        'Сначала добавь там VK ID или Яндекс ID, потом войди через него здесь. Иначе откроется пустой аккаунт.',
        'Сначала добавьте там VK ID или Яндекс ID, потом войдите через него здесь. Иначе откроется пустой аккаунт.',
      )}</p>
      <a className="ds-btn ds-btn--secondary" href={botSigninUrl} target="_blank" rel="noopener noreferrer">Открыть бота</a>
    </div>
  );
}

export function LoginFormerNote() {
  const tr = useTr();
  return (
    <details className="al-more">
      <summary className="al-more-sum">Раньше вход был по почте или через Google?</summary>
      <p className="al-note" data-testid="login-email-note">
        {tr(
          'Вход по почте отключён: у автора проекта второе гражданство, а закон в России такой вход не допускает. Если сайт открыт на другом устройстве — привяжи там в «Аккаунте» VK ID или Яндекс ID. Если нет — напиши на ',
          'Вход по почте отключён: у автора проекта второе гражданство, а закон в России такой вход не допускает. Если сайт открыт на другом устройстве — привяжите там в «Аккаунте» VK ID или Яндекс ID. Если нет — напишите на ',
        )}
        <a href={`mailto:${OPERATOR_EMAIL}`}>{OPERATOR_EMAIL}</a>
      </p>
    </details>
  );
}

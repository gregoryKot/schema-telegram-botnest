import { OPERATOR_EMAIL } from '../legal/operator';
import { Doc, Chapter, P, Ul } from '../legal/LegalLayout';
import { LegalPage } from '../legal/LegalPage';
import { inlineLink } from '../legal/legalStyles';
import { ConsentNotPublicChapter, ConsentOperatorChapter } from '../legal/ConsentParts';
import { BOOKING_RETENTION, editionLabel } from '../legal/consentTexts';

const EDITION = editionLabel('2026-12-02');

// Согласие на обработку ПДн при записи на консультацию — отдельный документ (ч. 1 ст. 9 152-ФЗ),
// состав — ч. 4 ст. 9. Перечень данных — поля BookingPicker и ClientBookingSheet; срок — из Политики.
export function BookingConsentPage() {
  return (
    <LegalPage date={EDITION} title="Согласие на обработку персональных данных при записи на консультацию" lead={<>
      Этот текст — отдельный документ. Он не входит в <a href="/privacy" style={inlineLink}>Политику конфиденциальности</a> и
      оферту: согласие даётся своей отметкой в форме записи.
    </>}>
      <Doc>
        <ConsentOperatorChapter />

        <Chapter n="2" title="Для чего">
          <P>Я даю согласие на обработку моих персональных данных, чтобы:</P>
          <Ul items={[
            'записать меня на консультацию и ответить на заявку',
            'согласовать время встречи и связаться со мной по ней',
          ]} />
        </Chapter>

        <Chapter n="3" title="Какие данные">
          <Ul items={[
            'имя',
            'контакт для связи и выбранный канал: Telegram, WhatsApp, MAX или электронная почта',
            'текст запроса — если я его пишу',
            'отметка, что встреча повторная',
            'часовой пояс — чтобы показывать время встречи',
          ]} />
          <P>
            При записи из приложения «Всё по схеме» имя и контакт берутся из моей учётной записи: ссылка
            на Telegram или адрес электронной почты.
          </P>
        </Chapter>

        <Chapter n="4" title="Какие действия">
          <P>
            Сбор, запись, систематизация, накопление, хранение, уточнение, извлечение, использование,
            передача лицам, которым оператор поручил обработку (перечень — в разделе 7{' '}
            <a href="/privacy" style={inlineLink}>Политики</a>), обезличивание, блокирование, удаление,
            уничтожение. Обработка идёт смешанным способом: с использованием средств автоматизации и без них.
          </P>
        </Chapter>

        <Chapter n="5" title="Срок">
          <P>{BOOKING_RETENTION}.</P>
          <P>Согласие действует до обезличивания данных или до его отзыва.</P>
        </Chapter>

        <Chapter n="6" title="Отзыв">
          <P>
            Отозвать согласие можно письмом на{' '}
            <a href={`mailto:${OPERATOR_EMAIL}`} style={inlineLink}>{OPERATOR_EMAIL}</a>. Обращение
            рассматривается в течение 10 рабочих дней, данные уничтожаются в срок до 30 дней со дня
            отзыва (ч. 5 ст. 21 152-ФЗ).
          </P>
        </Chapter>

        <ConsentNotPublicChapter n="7" />

        <Chapter n="8" title="Как согласие даётся">
          <P>
            Отдельной отметкой «Даю согласие на обработку персональных данных» в форме записи на
            консультацию — на сайте или в приложении «Всё по схеме».
          </P>
        </Chapter>
      </Doc>
    </LegalPage>
  );
}

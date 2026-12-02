import { OPERATOR_NAME, OPERATOR_INN, OPERATOR_EMAIL, OPERATOR_PD_REGISTRY_NO } from './operator';
import { Chapter, P, Table } from './LegalLayout';

/** Глава «Кому я даю согласие» — общая у согласий на приложение и на запись. */
export function ConsentOperatorChapter() {
  return (
    <Chapter n="1" title="Кому я даю согласие">
      <P>Я даю согласие оператору персональных данных:</P>
      <Table rows={[
        ['ФИО', OPERATOR_NAME],
        ['ИНН', OPERATOR_INN],
        ['Номер в реестре операторов персональных данных', OPERATOR_PD_REGISTRY_NO],
        ['Электронная почта', OPERATOR_EMAIL],
      ]} />
    </Chapter>
  );
}

/** Глава «Распространение»: согласие не на распространение (ст. 10.1 152-ФЗ). */
export function ConsentNotPublicChapter({ n }: { n: string }) {
  return (
    <Chapter n={n} title="Распространение">
      <P>
        Это согласие не на распространение: мои данные не делаются общедоступными (ст. 10.1 152-ФЗ).
      </P>
    </Chapter>
  );
}

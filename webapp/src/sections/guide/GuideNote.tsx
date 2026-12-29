import { useHostId } from '../../host/useHostId';
import { useTr } from '../../../../shared/src/utils/addressForm';
import { supportContact } from '../../../../shared/src/utils/supportContact';

/** Сноска «Справочника»: откуда тексты и куда писать об ошибке. */
export function GuideNote() {
  const tr = useTr();
  const contact = supportContact(useHostId());
  return (
    <p className="ds-sub gr-note">
      {tr(
        'Тексты собраны из книг и статей по схема-терапии и могут содержать ошибки. Нашлась ошибка или неточность — обязательно напиши: ',
        'Тексты собраны из книг и статей по схема-терапии и могут содержать ошибки. Нашлась ошибка или неточность — обязательно напишите: ',
      )}
      <a href={contact.url} target="_blank" rel="noopener noreferrer" className="u-accent">{contact.label}</a>
    </p>
  );
}

import { PaperAlert } from '../../paper/PaperAlert';

// Поле концептуализации не расшифровалось на сервере: оно пришло пустым, но «пусто» это не значит.
// Запись в него сервер отклоняет (409 unreadable_data), шифротекст цел — плашка объясняет, почему
// поле пустое и почему правка не ляжет. Без «Повторить»: повтор не поможет, нужна помощь владельца.
export function ConceptUnreadableNote({ fields, what = 'Часть концептуализации' }: { fields?: readonly string[]; what?: string }) {
  if (!fields || fields.length === 0) return null;
  return (
    <PaperAlert role="status" sign="layers" title={`${what} сейчас не читается.`}
      text="Это не «пусто»: записанное цело, но новая запись стёрла бы его, поэтому правки в эти поля (в том числе колесо потребностей) не сохраняются." />
  );
}

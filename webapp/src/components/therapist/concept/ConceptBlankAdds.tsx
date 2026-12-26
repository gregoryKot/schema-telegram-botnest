import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';

export interface BlankAdd { label: string; sign: SignKey; open: () => void }

/** Пустые разделы бланка — кнопками одним рядом: место занимает только заполненное. */
export function ConceptBlankAdds({ items }: { items: (BlankAdd | false)[] }) {
  const empty = items.filter((x) => x !== false);
  if (empty.length === 0) return null;
  return (
    <div className="tcp-blank-adds" role="group" aria-label="Добавить раздел" data-export-skip>
      {empty.map((e) => (
        <button key={e.label} type="button" className="ds-chip ds-chip--toggle" aria-label={`Добавить: ${e.label}`} onClick={e.open}>
          <SignArt sign={e.sign} size="nav" />+ {e.label}
        </button>
      ))}
    </div>
  );
}

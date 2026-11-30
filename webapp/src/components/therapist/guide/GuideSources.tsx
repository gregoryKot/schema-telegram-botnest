import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { sourceRows } from '../../../../../shared/src/schemaTherapy/guide/sourceRows';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';
import { GuideSection } from './GuideSection';
import { CitesSwitch } from './GuideText';

/**
 * «Источники» листа: книги названием с полки (sources.ts) и главами — без меток страницы вроде «бокс 13.3» (sourceRows);
 * библиография вне полки — строкой как есть; тумблер меток в тексте (скрыты по умолчанию). На вкладке «Теория» (`open`) —
 * разделом на виду; у листа без вкладок — свёрнутой строкой «Источники · N книг» внизу: нужны для сверки, не на сессии.
 */
export function GuideSources({ text, open }: { text: string; open?: boolean }) {
  if (!text.trim()) return null;
  const { books, other } = sourceRows(text);
  const body = (
    <>
      {books.length > 0 && (
        <ul className="gd-books">
          {books.map((b) => (
            <li key={b.title}>
              <span className="gd-book">{b.title}</span>
              {(b.by || b.where) && <span className="ds-sub">{[b.by, b.where].filter(Boolean).join(' · ')}</span>}
            </li>
          ))}
        </ul>
      )}
      {other && <p className="ds-sub">{other}</p>}
      <CitesSwitch />
    </>
  );
  if (open) return <div className="gd-sources"><GuideSection title="Источники">{body}</GuideSection></div>;
  const title = books.length ? `Источники · ${books.length} ${pluralRu(books.length, 'книга', 'книги', 'книг')}` : 'Источники';
  return (
    <div className="gd-more gd-sources">
      <Disclosure classes={DS_FOLD} title={title}>{body}</Disclosure>
    </div>
  );
}

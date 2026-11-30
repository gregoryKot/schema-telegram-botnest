import { ConceptMark, ConceptSign } from './conceptPaper';
import type { DigestItem } from './conceptDigestModel';
import { digestLineParts } from './digestLine';

// Знак в начале подписи группы («✗ блокированы:») рисуется тихим значком-путём, текст модели (он же идёт в экспорт) не меняется.
const CAPTION_MARK = { '✗': 'block', '✓': 'meet' } as const;

function Caption({ text }: { text: string }) {
  const glyph = text.charAt(0);
  const kind = Object.hasOwn(CAPTION_MARK, glyph)
    ? CAPTION_MARK[glyph as keyof typeof CAPTION_MARK]
    : null;
  return (
    <span className="cg-caption">
      {kind && <ConceptMark kind={kind} />}
      {kind ? text.slice(1).trim() : text}
    </span>
  );
}

/**
 * Строка «Коротко» и блока «Главное»: сущности текстом через «·» без белых чипов, у первой серии одного знака — знак
 * (digestLineParts); подпись и стрелка — тихим значком и текстом. Длинный перечень переносится.
 */
export function DigestChips({ items }: { items: DigestItem[] }) {
  return (
    <span className="cg-line">
      {digestLineParts(items).map((p, i) =>
        p.kind === 'arrow' ? (
          <ConceptMark key={i} kind="arrow" />
        ) : p.kind === 'caption' ? (
          <Caption key={i} text={p.text} />
        ) : (
          <span key={i} className="cg-item">
            <ConceptSign sign={p.sign} />
            {p.text}
            {p.sep && (
              <span className="cg-sep" aria-hidden="true">
                {' '}
                ·
              </span>
            )}
          </span>
        ),
      )}
    </span>
  );
}

import { ConceptMark, ConceptSign } from './conceptPaper';
import type { DigestItem, DigestRef } from './conceptDigestModel';
import { Fragment } from 'react';
import { digestLineParts, type DigestPart } from './digestLine';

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
 * Строка «Коротко» и блока «Главное»: сущности текстом через запятую без белых чипов, у первой серии одного знака — знак
 * (digestLineParts); подпись и стрелка — тихим значком и текстом; подпись группы («✓ есть опора:») — с новой строки. Длинный перечень переносится.
 */
export function DigestChips({
  items,
  onOpen,
}: {
  items: DigestItem[];
  onOpen?: (ref: DigestRef) => void;
}) {
  return (
    <span className="cg-line">
      {digestLineParts(items).map((p, i) => (
        <Fragment key={i}>
          {i > 0 && (p.kind === 'caption' ? <br /> : ' ')}
          {p.kind === 'arrow' ? (
            <ConceptMark kind="arrow" />
          ) : p.kind === 'caption' ? (
            <Caption text={p.text} />
          ) : (
            <Item part={p} onOpen={onOpen} />
          )}
        </Fragment>
      ))}
    </span>
  );
}

type ItemPart = Extract<DigestPart, { kind: 'item' }>;

// U+2060 (WORD JOINER) запрещает перенос по обе стороны: знак держится за названием, «→» и запятая — за последним словом.
const Join = () => <span aria-hidden="true">{'\u2060'}</span>;

function Item({
  part: p,
  onOpen,
}: {
  part: ItemPart;
  onOpen?: (ref: DigestRef) => void;
}) {
  const { ref } = p;
  const label = (
    <>
      {p.sign && (
        <>
          <ConceptSign sign={p.sign} />
          <Join />
        </>
      )}
      {p.text}
    </>
  );
  // Стрелка и запятая — внутри кнопки (у запятой inline-block не берёт подчёркивание), чтобы не отрываться от названия переносом.
  const tail = (
    <>
      {p.arrow && (
        <>
          <Join />
          <ConceptMark kind="arrow" />
        </>
      )}
      {p.sep && (
        <>
          <Join />
          <span className="cg-sep" aria-hidden="true">
            ,
          </span>
        </>
      )}
    </>
  );
  return (
    <span className="cg-item">
      {ref && onOpen ? (
        <button type="button" className="cg-link" onClick={() => onOpen(ref)}>
          {label}
          {tail}
        </button>
      ) : (
        <>
          {label}
          {tail}
        </>
      )}
    </span>
  );
}

// Оглавление: главы с тем, сколько отвечено; у открытой главы — зачем она. На телефоне это первый экран.
import { SignArt } from '../../art/SignArt';
import { chapterProgress } from './fcModel';
import type { FcChapter } from './fcChapters';
import type { Doc, FcQuestion } from './fcTypes';

interface Props {
  chapters: FcChapter[];
  questions: FcQuestion[];
  doc: Doc;
  currentChapter: string;
  onOpen: (chapter: string) => void;
}

export function FcToc({ chapters, questions, doc, currentChapter, onOpen }: Props) {
  return (
    <nav className="fc-toc" aria-label="Главы">
      {chapters.map((c) => {
        const { done, total } = chapterProgress(questions, c.id, doc);
        const full = total > 0 && done === total;
        return (
          <button key={c.id} type="button" style={{ '--h': c.hue } as React.CSSProperties}
            className={`fc-toc-item${c.id === currentChapter ? ' is-on' : ''}`} aria-current={c.id === currentChapter || undefined} onClick={() => onOpen(c.id)}>
            <span className="pp-row-art fc-sign" aria-hidden="true"><SignArt sign={c.sign} size="row" /></span>
            <span className="fc-toc-text">
              <span className="fc-toc-title">{c.title}</span>
              <span className="ds-sub fc-toc-sub">{c.sub}</span>
            </span>
            {full ? <span className="fc-toc-count" role="img" aria-label="всё отвечено">✓</span>
              : done > 0 && <span className="fc-toc-count">{done} из {total}</span>}
            {c.id === currentChapter && <span className="ds-sub fc-toc-about">{c.about}</span>}
          </button>
        );
      })}
    </nav>
  );
}

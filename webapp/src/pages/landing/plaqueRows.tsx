import type { ReactNode } from 'react';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import { formatPrice } from '../../../../shared/src/booking/priceRegion';
import { CRISIS_HOTLINES } from '../../../../shared/src/utils/crisisMarkers';
import type { OptionPrice } from '../../utils/sessionPrice';
import { PlaqueRow, PqP, PqPair } from './PlaqueRow';
import {
  WORK_THEMES, BOUNDARIES, TRUST, FAQ_ITEMS, EDUCATION_GROUPS, APPROACH, STEPS, BOUNDARY_TERMS,
  INTRO_FEATURES, SESSION_FEATURES, PRACTICE_ROWS as R,
} from '../../../../src/practice-landing.content';
import { faqAnswer } from './faqAnswer';

interface PlaqueRowDef {
  id: string;
  label: string;
  answer: ReactNode;
  panel: ReactNode;
}

const Lines = ({ items }: { items: string[] }) => <ul>{items.map((f) => <li key={f}>{f}</li>)}</ul>;

function buildPlaqueRows(price: OptionPrice): PlaqueRowDef[] {
  return [
    {
      id: 'work', label: R.work.label, answer: R.work.answer,
      panel: (<>
        {R.work.intro.map((t) => <PqP key={t}>{t}</PqP>)}
        {WORK_THEMES.map((t) => <PqPair key={t.title} id={t.id} term={t.title}>{t.text}</PqPair>)}
      </>),
    },
    {
      id: 'approach', label: R.approach.label, answer: R.approach.answer,
      panel: (<>
        <PqP>{R.approach.intro[0]}</PqP>
        {APPROACH.map(([t, text]) => <PqPair key={t} term={t}>{text}</PqPair>)}
      </>),
    },
    {
      id: 'education', label: R.education.label, answer: R.education.answer,
      panel: (<>
        <PqP>{R.education.intro[0]}</PqP>
        {EDUCATION_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="pq-group">{g.title}</p>
            {g.items.map((it) => (
              <PqPair key={it.title} variant="year" term={it.year}>
                <b>{it.title}</b><br />
                <span className="pq-note">
                  {it.placeUrl ? <a href={it.placeUrl} target="_blank" rel="noopener noreferrer">{it.place}&nbsp;↗</a> : it.place}
                  {' · '}{it.note}
                </span>
              </PqPair>
            ))}
          </div>
        ))}
      </>),
    },
    {
      id: 'trust', label: R.trust.label, answer: R.trust.answer,
      panel: (<>
        <PqP>{R.trust.intro[0]}</PqP>
        {TRUST.map((t) => <PqPair key={t.title} term={t.title}>{t.text}</PqPair>)}
      </>),
    },
    {
      id: 'process', label: R.process.label, answer: R.process.answer,
      panel: STEPS.map(([title, sub], i) => (
        <PqPair key={title} variant="num" term={`0${i + 1}`}><b>{title}</b><br />{sub}</PqPair>
      )),
    },
    {
      id: 'prices', label: R.prices.label, answer: `50 минут онлайн, ${price.text}`,
      panel: (<>
        <PqPair term="Знакомство"><b>{formatPrice(0, price.currency)}</b><Lines items={INTRO_FEATURES} /></PqPair>
        <PqPair term="Сессия"><b>{price.text}</b> · основной формат<Lines items={SESSION_FEATURES} /></PqPair>
      </>),
    },
    {
      id: 'boundaries', label: R.boundaries.label, answer: R.boundaries.answer,
      panel: (<>
        <PqP>{R.boundaries.intro[0]}</PqP>
        {BOUNDARIES.map((b, i) => <PqPair key={b} term={BOUNDARY_TERMS[i]}>{glueSpaces(b)}</PqPair>)}
        <PqP>{R.boundaries.outro}</PqP>
        <div className="pq-sos">
          <span>Бесплатные телефоны доверия в кризисной ситуации</span>
          <a href={CRISIS_HOTLINES[0].tel} style={{ fontSize: '1.25rem' }}>{CRISIS_HOTLINES[0].display}</a>
          <span><a href={CRISIS_HOTLINES[1].tel} style={{ fontSize: '1rem' }}>{CRISIS_HOTLINES[1].display}</a> – для подростков и родителей</span>
        </div>
      </>),
    },
    {
      id: 'faq', label: R.faq.label, answer: R.faq.answer,
      panel: FAQ_ITEMS.map((f) => (
        <PqPair key={f.q} variant="wide" term={f.q}>{faqAnswer(f.a, price.text)}</PqPair>
      )),
    },
  ];
}

/** Восемь строк таблицы; open — раскрытые id. */
export function PlaqueRows({ price, open, onToggle }: { price: OptionPrice; open: Set<string>; onToggle: (id: string) => void }) {
  return (
    <div className="pq-rows">
      {buildPlaqueRows(price).map((r) => (
        <PlaqueRow key={r.id} id={r.id} label={r.label} answer={r.answer} open={open.has(r.id)} onToggle={() => onToggle(r.id)}>
          {r.panel}
        </PlaqueRow>
      ))}
    </div>
  );
}

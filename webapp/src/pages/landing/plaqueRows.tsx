import type { ReactNode } from 'react';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import { formatPrice } from '../../../../shared/src/booking/priceRegion';
import { CRISIS_HOTLINES } from '../../../../shared/src/utils/crisisMarkers';
import type { OptionPrice } from '../../utils/sessionPrice';
import { PlaqueRow, PqP, PqPair } from './PlaqueRow';
import { WORK_THEMES, BOUNDARIES, TRUST, FAQ_ITEMS } from './constants';
import { EDUCATION_GROUPS } from './education';
import { faqAnswer } from './faqAnswer';

interface PlaqueRowDef {
  id: string;
  label: string;
  answer: ReactNode;
  panel: ReactNode;
}

const APPROACH: [string, string][] = [
  ['Схема-терапия', 'Работаем со схемами и режимами, которые сформировались ещё в детстве – и тихо управляют сегодняшними выборами.'],
  ['Тёплый контакт', 'Наши отношения – не нейтральный экран, а инструмент изменений. В сессии я живой человек и использую этот контакт как часть терапии.'],
  ['Доказательная база', 'У схема-терапии есть рандомизированные исследования при расстройствах личности и депрессии. Где данных меньше – скажу прямо.'],
  ['Работа вглубь', 'Работаем не с одним симптомом, а с тем, как вы воспринимаете себя. Медленнее, зато с прицелом на устойчивые перемены.'],
];
const STEPS: [string, string][] = [
  ['Оставьте заявку', 'Имя и контакт – этого достаточно. Можно добавить пару слов о запросе.'],
  ['Знакомство 15 минут', 'Бесплатная встреча: расскажете о ситуации, я – о подходе. Без давления.'],
  ['Начинаем работу', 'Если подходим друг другу – назначаем регулярные сессии и двигаемся вглубь.'],
];
const BOUNDARY_TERMS = ['Острое состояние', 'Нужен врач', 'Зависимость'];
const TRUST_TERMS = ['Супервизия', 'Личная терапия', 'Конфиденциальность'];
const INTRO_FEATURES = ['15 минут онлайн', 'Рассказываете о запросе', 'Я рассказываю о подходе', 'Никаких обязательств'];
const SESSION_FEATURES = ['50 минут онлайн (видео)', 'Индивидуальная работа', 'Схема-терапия и КПТ', 'Регулярные встречи'];

const Lines = ({ items }: { items: string[] }) => <ul>{items.map((f) => <li key={f}>{f}</li>)}</ul>;

function buildPlaqueRows(price: OptionPrice): PlaqueRowDef[] {
  return [
    {
      id: 'work', label: 'С чем приходят', answer: 'отношения, самооценка, тревога, эмиграция, СДВГ и другое',
      panel: (<>
        <PqP>Эти темы чаще всего приносят на сессии. Не обязательно формулировать запрос идеально – достаточно ощущения «это про меня».</PqP>
        <PqP>Часть из них знаю по себе: я сам нейроотличный и с 2018 года живу в эмиграции. Переезд, маскинг и выгорание знакомы мне изнутри.</PqP>
        {WORK_THEMES.map((t) => <PqPair key={t.title} id={t.id} term={t.title}>{t.text}</PqPair>)}
      </>),
    },
    {
      id: 'approach', label: 'Подход', answer: 'схема-терапия и КПТ',
      panel: (<>
        <PqP>Меня интересует «что» происходит с человеком и «почему» – какие ранние убеждения и режимы стоят за сегодняшними трудностями. Работаю онлайн.</PqP>
        {APPROACH.map(([t, text]) => <PqPair key={t} term={t}>{text}</PqPair>)}
      </>),
    },
    {
      id: 'education', label: 'Обучение', answer: 'схема-терапия, КПТ, майндфулнесс, нейроотличия',
      panel: (<>
        <PqP>Учусь постоянно. Ниже – то, на что опираюсь в работе с вами.</PqP>
        {EDUCATION_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="pq-group">{g.title}</p>
            {g.items.map((it) => (
              <PqPair key={it.title} variant="year" term={it.year}>
                <b>{it.title}</b><br />
                <span className="pq-note">
                  {it.placeUrl ? <a href={it.placeUrl} target="_blank" rel="noopener noreferrer">{it.place} ↗</a> : it.place}
                  {' · '}{it.note}
                </span>
              </PqPair>
            ))}
          </div>
        ))}
      </>),
    },
    {
      id: 'trust', label: 'Опора', answer: 'работаю под супервизией (разбираю свою работу с опытным коллегой) и сам шестой год прохожу личную терапию',
      panel: (<>
        <PqP>Веду частную практику с 2025 года. Шестой год прохожу личную терапию: убеждён, что сопровождать другого можно, только зная этот путь изнутри.</PqP>
        <PqP>Пробовал разные подходы – гештальт, психоаналитическую терапию – и выбрал то, что доказано работает.</PqP>
        <PqP>Супервизия – это когда терапевт регулярно разбирает свою работу с более опытным коллегой. Кроме личной супервизии, хожу в супервизионные и интервизионные группы: в первых разбор ведёт супервизор, во вторых коллеги разбирают случаи на равных.</PqP>
        <PqP>Зачем это вам: взгляд со стороны замечает то, что изнутри не видно, – что я упускаю и где мои собственные реакции мешают работе. Так метод применяется точно и в ваших интересах.</PqP>
        {TRUST.map((t, i) => <PqPair key={t.title} term={TRUST_TERMS[i]}>{t.text}</PqPair>)}
      </>),
    },
    {
      id: 'process', label: 'Первая встреча', answer: '15 минут, бесплатно',
      panel: STEPS.map(([title, sub], i) => (
        <PqPair key={title} variant="num" term={`0${i + 1}`}><b>{title}</b><br />{sub}</PqPair>
      )),
    },
    {
      id: 'prices', label: 'Сессия', answer: `50 минут онлайн, ${price.text}`,
      panel: (<>
        <PqPair term="Знакомство"><b>{formatPrice(0, price.currency)}</b><Lines items={INTRO_FEATURES} /></PqPair>
        <PqPair term="Сессия"><b>{price.text}</b> · основной формат<Lines items={SESSION_FEATURES} /></PqPair>
      </>),
    },
    {
      id: 'boundaries', label: 'Границы', answer: 'когда нужен другой специалист',
      panel: (<>
        <PqP>Это психологическое консультирование, а не медицинская психотерапия по ФЗ-323. Есть ситуации, где эффективнее и безопаснее другая помощь – и я сразу об этом скажу.</PqP>
        {BOUNDARIES.map((b, i) => <PqPair key={b} term={BOUNDARY_TERMS[i]}>{glueSpaces(b)}</PqPair>)}
        <PqP>Если на знакомстве станет ясно, что вам нужен врач, – помогу сориентироваться.</PqP>
        <div className="pq-sos">
          <span>Бесплатные телефоны доверия в кризисной ситуации</span>
          <a href={CRISIS_HOTLINES[0].tel} style={{ fontSize: 20 }}>{CRISIS_HOTLINES[0].display}</a>
          <span><a href={CRISIS_HOTLINES[1].tel} style={{ fontSize: 16 }}>{CRISIS_HOTLINES[1].display}</a> – для подростков и родителей</span>
        </div>
      </>),
    },
    {
      id: 'faq', label: 'Вопросы', answer: 'семь частых',
      panel: FAQ_ITEMS.map((f) => (
        <PqPair key={f.q} variant="wide" term={f.q}>{faqAnswer(f.a, price.text, price.online)}</PqPair>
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

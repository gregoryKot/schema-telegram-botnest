// Лента «Моего пути»: группы по месяцам (заголовок спокойной подписью), строка — знак сущности шага
// на её бумаге (rowArt от площадки, journeyLook.ts), название, дата тоном --text-sub и шеврон SVG.
// Строка открывает шаг целиком (деталь, «Поделиться карточкой»). Одна копия (правило №3); без rowArt
// строка рисуется без картинки — эмодзи journeyMeta сюда не идут. Классы — webapp/src/styles/journey.css.
import type { JourneyMonthGroup } from './journeyMeta';
import { collapseTrackerRuns } from './journeyRuns';
import { JourneyRow, JourneyRun, type JourneyRowProps } from './JourneyRows';

export { JourneyChevron } from './JourneyRows';

export interface JourneyTimelineProps extends JourneyRowProps {
  groups: JourneyMonthGroup[];
}

export function JourneyTimeline({ groups, ...row }: JourneyTimelineProps) {
  return (
    <div className="jr-feed">
      {groups.map((g) => (
        <section key={g.key} className="jr-month">
          <h3 className="ds-label jr-month-title">{g.label}</h3>
          <div className="jr-rows">
            {collapseTrackerRuns(g.items).map((e, i) =>
              e.kind === 'run' ? (
                <JourneyRun key={i} items={e.items} {...row} />
              ) : (
                <JourneyRow key={i} item={e.item} {...row} />
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

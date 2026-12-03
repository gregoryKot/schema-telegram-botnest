// Тело экрана «Мой путь» — одна копия (правило №3): герой, плитки счётчиков, чипы периода и групп,
// лента. Вёрстку героя, плитки, чипа и знак строки даёт площадка (`kit`, journeyKit.ts); обёртка
// (лист, заголовок) — площадки. Классы jr-* и pa-spread — webapp/src/styles/journey.css, paper-app.css:
// на ≥1024 герой слева липнет, лента справа (разворот, docs/design/APP_2026-11.md, принцип 4).
import type { ReactNode } from 'react';
import {
  type JourneyItem,
  JOURNEY_FILTERS,
  groupJourneyByMonth,
} from './journeyMeta';
import { nextPeriod, periodLabel } from './journeyPeriodCycle';
import type { JourneyState } from './useJourney';
import { JourneyTimeline } from './JourneyTimeline';
import { journeyStatLook } from './journeyLook';
import { spreadStatTiles } from './journeyStatOrder';
import type { JourneyKit } from './journeyKit';

export interface JourneyViewProps {
  tr: (ty: string, vy: string) => string;
  /** Состояние из useJourney — одним объектом */
  j: JourneyState;
  subtitle: (item: JourneyItem) => string | null;
  /** Тап по записи ленты → открыть запись целиком (детальный вид) */
  onOpenItem: (item: JourneyItem) => void;
  /** Кнопка в hero → карточка итогов («дневник 5 раз, трекер 7 раз…») */
  onShareFeed: () => void;
  /** Вёрстка героя, плитки, чипа и знак строки от площадки (journeyKit.ts) */
  kit: JourneyKit;
  /** Скелетон по форме контента — из примитивов конкретного фронтенда */
  skeleton: ReactNode;
  /** Пустой путь — кнопка героя открывает трекер; нет — герой без кнопки. */
  onStart?: () => void;
}

/** Плиток счётчиков — три самых частых занятия; остальное видно в ленте и фильтрах. */
export const JOURNEY_STAT_TILES = 3;

export function JourneyView({
  tr,
  j,
  subtitle,
  onOpenItem,
  onShareFeed,
  kit,
  skeleton,
  onStart,
}: JourneyViewProps) {
  const {
    stats,
    total,
    items,
    group,
    setGroup,
    period,
    setPeriod,
    sortDir,
    setSortDir,
  } = j;
  const loading = !j.data && !j.failed;
  const { Hero, EmptyHero, Stat, Chip, Alert } = kit;

  // Откуда это и зачем — до первого действия (правило онбординга).
  const explainer = tr(
    'Всё, что ты делаешь в приложении — трекер, дневники, практики, тесты, — собирается здесь, шаг за шагом.',
    'Всё, что вы делаете в приложении — трекер, дневники, практики, тесты, — собирается здесь, шаг за шагом.',
  );

  if (loading) return <div className="u-mt12">{skeleton}</div>;
  if (j.failed)
    return (
      <Alert
        text={tr(
          'Не получилось загрузить путь. Проверь интернет.',
          'Не получилось загрузить путь. Проверьте интернет.',
        )}
        onRetry={j.reload}
      />
    );
  if (total === 0)
    return <EmptyHero tr={tr} explainer={explainer} onStart={onStart} />;

  return (
    <div className="pa-spread jr-spread">
      <div className="pa-spread-side">
        <Hero total={total} explainer={explainer} onShareFeed={onShareFeed} />
      </div>
      <div className="pa-spread-main">
        {/* Счётчики «сколько чего» — плитки бумаги со знаком занятия */}
        <div className="jr-stats">
          {spreadStatTiles(
            stats.slice(0, JOURNEY_STAT_TILES),
            (s) => journeyStatLook(s.type)?.hue,
          ).map((s) => (
            <Stat key={s.label} row={s} />
          ))}
        </div>

        {/* Один ряд: фильтр по типу, период и сортировка — кнопками-переключателями в конце ряда */}
        <div className="jr-chips">
          {JOURNEY_FILTERS.map((f) => (
            <Chip
              key={f.id}
              label={f.label}
              on={group === f.id}
              onToggle={() => setGroup(f.id)}
            />
          ))}
          <button
            type="button"
            className="ds-chip jr-sort"
            onClick={() => setPeriod(nextPeriod(period))}
            aria-label={`Период: ${periodLabel(period)}. Сменить`}
          >
            {periodLabel(period)}
          </button>
          <button
            type="button"
            className="ds-chip jr-sort jr-sort--dir"
            onClick={() => setSortDir(sortDir === 'desc' ? 'asc' : 'desc')}
            aria-label={sortDir === 'desc' ? 'Сначала новые' : 'Сначала старые'}
          >
            {sortDir === 'desc' ? '↓ новые' : '↑ старые'}
          </button>
        </div>

        {items.length === 0 ? (
          <p className="jr-note">
            Здесь пока пусто — в другом периоде или группе записи есть
          </p>
        ) : (
          <>
            <JourneyTimeline
              groups={groupJourneyByMonth(items)}
              subtitle={subtitle}
              onOpenItem={onOpenItem}
              rowArt={kit.rowArt}
            />
            <p className="jr-note jr-note--hint">
              Тап по записи — открыть и поделиться
            </p>
          </>
        )}
      </div>
    </div>
  );
}

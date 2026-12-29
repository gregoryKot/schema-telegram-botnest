import type { Need } from '../../types';
import { useNeedData } from '../../needData';
import { formatDateString } from '../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../shared/src/utils/format';
import { glue } from '../../../../shared/src/utils/typo';
import { isRated } from '../../../../shared/src/needs/ratingRecord';
import { LOW_RATING } from '../../../../shared/src/needs/persistentLow';
import { CURATED } from '../../../../shared/src/practices/curated';
import { useTr } from '../../utils/addressForm';
import { DayBars } from './DayBars';
import { CompletionTail } from './CompletionTail';
import { PathHeader } from '../path/PathHeader';
import { NeedPersonLink } from '../path/NeedPersonLink';
import { usePathStep } from '../path/usePathStep';
import { TaskName } from '../taskRun/TaskName';
import { TaskOutcomeLine } from '../taskRun/TaskOutcomeLine';
import { Skeleton } from '../Skeleton';
import { nextUnrated } from './trackerFlow';
import { dayVerdict, verdictCard, verdictTitle } from './dayVerdict';
import { usePastDays } from './usePastDays';
import { trackDoneNextStep } from '../../sections/today/trackHomeTile';
import { sheetEnter } from '../../hooks/openSheets';
import '../../styles/tracker-done.css';

// QA B-З9: на 5xx и без сети оценка ждёт в очереди и уходит сама — экран обязан это сказать.
const QUEUED_TEXT = glue('Оценки пока не дошли до сервера. Они сохранены на этом устройстве и отправятся сами');

/** Экран «Готово»: что сегодня проседает, пять полос, одна карточка и один следующий шаг. */
export function CompletionScreen({
  needs, effectiveRatings, isBackfill, date, onDone, goBack, onReview,
  onOpenNote, onOpenHistory, onOpenCase, onOpenPractice, queued,
}: {
  needs: Need[];
  effectiveRatings: Record<string, number>;
  isBackfill: boolean;
  /** Дата backfill-дня (YYYY-MM-DD); undefined = сегодня */
  date?: string;
  onDone?: () => void;
  goBack: (then?: unknown) => void; // then-функция — соседний лист после закрытия
  /** Вернуться к вопросам: «Поправить» — к первому, «Дооценить» — к первому пустому. */
  onReview: (idx: number) => void;
  onOpenNote?: () => void;
  onOpenHistory?: () => void;
  /** «Разобрать»: «Готово» закрывается, открывается «Что случилось» (с потребностью, если зовём из-за неё). */
  onOpenCase?: (needId?: string) => void;
  /** «Сначала сделать что-то для себя» — шаг по потребности (лист плана поверх «Готово»). */
  onOpenPractice?: (needId: string) => void;
  /** Хотя бы одна оценка не дошла до сервера и ждёт в очереди (shared/src/api/ratingApi.ts). */
  queued?: boolean;
}) {
  const NEED_DATA = useNeedData();
  const tr = useTr();
  const ids = needs.map((n) => n.id);
  const filled = ids.filter((id) => isRated(effectiveRatings, id)).length;
  const complete = filled === ids.length;
  const anyLow = complete && ids.some((id) => effectiveRatings[id] <= LOW_RATING);
  const past = usePastDays(anyLow && !isBackfill);
  const { step } = usePathStep({ todayMarked: complete && !isBackfill });
  const verdict = past && dayVerdict(ids, effectiveRatings, past, date ?? todayStr());
  const day = date ? formatDateString(date, { day: 'numeric', month: 'long' }) : undefined;
  const card = verdict && verdictCard(verdict, isBackfill, tr);
  const focus = verdict && verdict.kind !== 'partial' ? verdict.focus : [];
  // Что это за потребность — пока она не повторяется: дальше заголовок и так о ней.
  const about = verdict?.kind === 'low' && verdict.streak < 3 && focus.length === 1
    ? NEED_DATA[focus[0]]?.subtitle : undefined;
  const invite = !!card?.invite && !!onOpenCase;
  const firstEmpty = nextUnrated(ids, effectiveRatings, -1, false);
  const close = isBackfill ? (onDone ?? goBack) : goBack;
  const toCase = () => {
    trackDoneNextStep({ from: 'tracker', to: 'case' });
    const needId = invite && focus.length === 1 ? focus[0] : undefined;
    goBack(() => onOpenCase?.(needId));
  };
  const practiceId = invite && onOpenPractice && (CURATED[focus[0]]?.length ?? 0) > 0 ? focus[0] : null;
  const toPractice = (id: string) => {
    trackDoneNextStep({ from: 'tracker', to: 'practice' });
    onOpenPractice?.(id);
  };

  return (
    <div ref={sheetEnter} className="tk2-overlay">
      <div className="tq-body">
        <div className="pt-page">
          <PathHeader onBack={close} step={isBackfill ? null : step} />
          <TaskName />
          {verdict
            ? <h1 className="tq-fin-title">{glue(verdictTitle(verdict, { filled, total: ids.length }, day))}</h1>
            : <Skeleton height={64} radius={16} />}
          {about && <p className="tq-fin-about">{glue(`Это ${about.toLowerCase()}.`)}</p>}
          <DayBars needs={needs} ratings={effectiveRatings} focus={focus} />
          {queued && <p className="tq-fin-note" role="status">{QUEUED_TEXT}</p>}
          <TaskOutcomeLine />
          {card ? (
            <div className="pt-field">
              <h2 className="tq-fin-card-title">{glue(card.title)}</h2>
              <p>{glue(card.text)}</p>
              {invite && <button type="button" className="ds-btn ds-btn--lg tq-fin-card-btn" onClick={toCase}>Разобрать момент</button>}
            </div>
          ) : <Skeleton height={140} radius={24} />}
          <div className="pt-end">
            {card && !invite && <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={close}>Готово</button>}
            {card && !invite && !isBackfill && onOpenCase && (
              <button type="button" className="ds-link pt-link" onClick={toCase}>Что-то задело сейчас? Разобрать →</button>
            )}
            {practiceId && (
              <button type="button" className="ds-link pt-link" onClick={() => toPractice(practiceId)}>Сначала сделать что-то для себя</button>
            )}
            <CompletionTail
              needs={needs} ratings={effectiveRatings} date={date}
              editLabel={complete ? 'Поправить' : 'Дооценить'} onEdit={() => onReview(complete ? 0 : (firstEmpty ?? 0))}
              onOpenHistory={onOpenHistory && (() => goBack(onOpenHistory))}
              onOpenNote={isBackfill ? undefined : onOpenNote}
            />
            <NeedPersonLink />
          </div>
        </div>
      </div>
    </div>
  );
}

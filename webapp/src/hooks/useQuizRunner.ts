import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeQuizResultId, type QuizDto, type QuizQuestionDto, type QuizResultDto } from '../../../shared/src/quiz/quizEngine';
import { readPicks, writePicks } from './quizPicks';

export interface QuizRunner {
  /** номер текущего вопроса (0-based) = сколько уже отвечено */
  index: number;
  total: number;
  question: QuizQuestionDto | null;
  finished: boolean;
  result: QuizResultDto | null;
  answer: (optionIdx: number) => void;
  /** Вернуться к прошлому вопросу и ответить заново. */
  back: () => void;
  restart: () => void;
}

const NONE: number[] = [];

// Состояние прохождения мини-теста: копим индексы ответов, по последнему
// считаем результат (shared computeQuizResultId — паритет с бэкендом).
export function useQuizRunner(quiz: QuizDto | null): QuizRunner {
  const [saved, setSaved] = useState<{ id: string; picks: number[] } | null>(null);
  if (quiz && saved?.id !== quiz.id) setSaved({ id: quiz.id, picks: readPicks(quiz) });
  const picks = saved?.picks ?? NONE;
  useEffect(() => { if (saved) writePicks(saved.id, saved.picks); }, [saved]);
  const total = quiz?.questions.length ?? 0;
  const change = useCallback((next: (prev: number[]) => number[]) => setSaved((s) => s && { ...s, picks: next(s.picks) }), []);

  const answer = useCallback((optionIdx: number) => change((prev) => {
    const option = quiz?.questions[prev.length]?.options[optionIdx];
    return option ? [...prev, optionIdx] : prev;
  }), [quiz, change]);

  const back = useCallback(() => change((prev) => prev.slice(0, -1)), [change]);
  const restart = useCallback(() => change(() => []), [change]);

  const finished = quiz !== null && picks.length === total && total > 0;
  const result = useMemo(() => {
    if (!quiz || !finished) return null;
    const id = computeQuizResultId(quiz, picks);
    return quiz.results.find((r) => r.id === id) ?? null;
  }, [quiz, finished, picks]);

  return {
    index: Math.min(picks.length, Math.max(total - 1, 0)),
    total,
    question: quiz && !finished ? quiz.questions[picks.length] : null,
    finished,
    result,
    answer,
    back,
    restart,
  };
}

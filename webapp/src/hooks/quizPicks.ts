// Ответы мини-теста переживают уход на вход и возврат «Назад» (вкладка та же — sessionStorage).
import { readSession, writeSession } from '../../../shared/src/utils/safeLocalStorage';
import type { QuizDto } from '../../../shared/src/quiz/quizEngine';

const key = (quizId: string) => `quiz_picks:${quizId}`;

export const writePicks = (quizId: string, picks: number[]) => writeSession(key(quizId), JSON.stringify(picks));

/** Только то, что подходит к нынешним вопросам: тест мог измениться. */
export function readPicks(quiz: QuizDto): number[] {
  try {
    const saved: unknown = JSON.parse(readSession(key(quiz.id)) ?? '[]');
    const fits = Array.isArray(saved) && saved.length <= quiz.questions.length
      && saved.every((pick, i) => typeof pick === 'number' && quiz.questions[i].options[pick] !== undefined);
    return fits ? (saved as number[]) : [];
  } catch {
    return [];
  }
}

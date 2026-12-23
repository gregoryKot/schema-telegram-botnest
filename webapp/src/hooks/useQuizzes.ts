import { useCallback } from 'react';
import { api, type QuizDto } from '../api';
import { idle, useAsyncData } from './useAsyncData';
import { useAuth } from '../auth/authContext';

// Загрузка контента мини-тестов с публичного API. Аноним получает «ты»
// (дефолт проекта); залогиненный с формой «вы» — «вы»-контент (правило
// ты/вы: юзер с «вы» не должен нигде увидеть «ты»).
export function useQuizzes(): { quizzes: QuizDto[] | null; error: boolean } {
  const { isAuthenticated, isLoading } = useAuth();
  const fetcher = useCallback(async () => {
    if (isLoading) return idle<QuizDto[]>();
    let form: 'ty' | 'vy' | undefined;
    if (isAuthenticated) {
      const settings = await api.getSettings().catch(() => null);
      if (settings?.addressForm === 'vy') form = 'vy';
    }
    return (await api.getQuizzes(form)).quizzes;
  }, [isAuthenticated, isLoading]);
  const { data: quizzes, failed: error } = useAsyncData<QuizDto[] | null>(fetcher, null);

  return { quizzes, error };
}

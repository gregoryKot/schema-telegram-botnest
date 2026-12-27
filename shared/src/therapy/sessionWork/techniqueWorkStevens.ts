import type { StevensTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техника из книги Стивенс и Рёдигер. */
export const STEVENS_TECHNIQUE_WORK: Record<
  StevensTechniqueId,
  TechniqueWorkDef
> = {
  emotional_learning_inquiry: {
    name: 'Эмоциональное обучение: завершение предложения',
    fields: [
      ['problem', 'Трудность, которую исследовали'],
      ['sentence', 'Как закончилось «Эта проблема нужна мне, потому что…»'],
      ['learning', 'Какое знание обнаружилось'],
      ['next', 'Что до следующей встречи'],
    ],
  },
};

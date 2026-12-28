import { describe, expect, it } from 'vitest';
import { NEED_NAMES } from '../needs/needNames';
import {
  SELF_ANSWER_GENERIC,
  SELF_ANSWER_PHRASES,
  selfAnswerPhrases,
} from './selfAnswerPhrases';

describe('selfAnswerPhrases', () => {
  it('у каждой потребности проекта по три разные фразы', () => {
    expect(Object.keys(SELF_ANSWER_PHRASES).sort()).toEqual(
      Object.keys(NEED_NAMES).sort(),
    );
    for (const list of [
      ...Object.values(SELF_ANSWER_PHRASES),
      SELF_ANSWER_GENERIC,
    ])
      expect(new Set(list).size).toBe(3);
  });

  it('потребность неизвестна — общие фразы', () => {
    expect(selfAnswerPhrases(null)).toBe(SELF_ANSWER_GENERIC);
    expect(selfAnswerPhrases('нет такой')).toBe(SELF_ANSWER_GENERIC);
    expect(selfAnswerPhrases('attachment')[0]).toBe(
      'Сейчас одиноко. Это можно чувствовать.',
    );
  });
});

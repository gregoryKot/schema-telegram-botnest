import { useState } from 'react';

export type ConceptView = 'graph' | 'fields';

/** Схема, если на карте уже есть режимы, иначе поля: пустую схему не открывают. */
export function defaultConceptView(modeCount: number): ConceptView {
  return modeCount > 0 ? 'graph' : 'fields';
}

/**
 * Вид выбирается один раз при открытии: если считать его на каждом рендере,
 * первый же добавленный в «Полях» режим перебросил бы терапевта на схему
 * посреди выбора. Переключатель «Схема · Поля» — LineTabs quiet в шапке вкладки сайта.
 */
export function useConceptView(
  modeCount: number,
): [ConceptView, (v: ConceptView) => void] {
  return useState<ConceptView>(() => defaultConceptView(modeCount));
}

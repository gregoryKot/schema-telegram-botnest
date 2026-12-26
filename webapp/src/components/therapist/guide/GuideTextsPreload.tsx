import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';

/** Грузит тексты справочника с появления плашки, а не с первого тапа по ней. */
export function GuideTextsPreload() { useGuide(); return null; }

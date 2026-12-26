// Закрытые наборы полной концептуализации. Подписи — в контенте экрана.

// Девять детских потребностей (подробнее пяти потребностей продукта).
export const FC_NEEDS = [
  'attachment',
  'expression',
  'safety',
  'limits',
  'play',
  'competence',
  'autonomy',
  'worth',
  'model',
] as const;
export type FcNeedId = (typeof FC_NEEDS)[number];

export const FC_SPHERES = [
  'work',
  'intimate',
  'family',
  'friends',
  'alone',
  'selfcare',
] as const;
export type FcSphereId = (typeof FC_SPHERES)[number];

// Восемь сторон Здорового Взрослого.
export const FC_QUALITIES = [
  'reflect',
  'feel',
  'reality',
  'identity',
  'assert',
  'responsibility',
  'care',
  'hope',
] as const;
export type FcQualityId = (typeof FC_QUALITIES)[number];

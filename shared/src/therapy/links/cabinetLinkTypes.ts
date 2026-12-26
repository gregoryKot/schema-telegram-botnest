// Форма строки реестра связей кабинета (cabinetLinks.ts и его части).

/** Путь в коде, причина «так задумано» или код дыры из описи. */
export type LinkRule =
  { where: string } | { intended: string } | { hole: `CL${number}` };

type Links<A extends string> = Readonly<Record<A, LinkRule>> & {
  /** Связи сверх обязательных действий: дыры и решения из описи. */
  extra?: Readonly<Record<string, LinkRule>>;
};
export type ViewLinks = Links<'add' | 'remove' | 'openSource'>;
export type ModelLinks = Links<
  'add' | 'remove' | 'openSource' | 'onParentDelete'
>;

// Неофициальные схемы — только для справочника терапевта (#2079), как неофициальные режимы (modeProposed.ts):
// не входят в SCHEMA_DOMAINS и ALL_SCHEMAS, поэтому их нет в тесте схем клиента, YSQ и карточках.
// Предложены рабочей группой Арнтца и соавторов (2021); факты — по [Мамали, 2026].

export type ProposedSchema = {
  id: string;
  name: string;
  emoji: string;
  /** Одна строка: суть по примеру пункта опросника. */
  short: string;
  /** Новая потребность переформулированной модели; отдельной записи потребности нет. */
  need: string;
};

const s = (
  id: string,
  name: string,
  emoji: string,
  short: string,
  need: string,
): ProposedSchema => ({ id, name, emoji, short, need });

// prettier-ignore
export const PROPOSED_SCHEMAS: ProposedSchema[] = [
  s('unfairness', 'Несправедливость', '⚖️', 'Мир устроен несправедливо', 'справедливость'),
  s('incoherent_identity', 'Несвязная идентичность', '🧩', 'Хаос внутри при мысли «кто я»', 'связность Я'),
  s('incomprehensible_world', 'Непостижимый мир', '🌫️', 'Чужой тому, как устроено общество', 'связность Я'),
];

export function getProposedSchemaById(id: string): ProposedSchema | undefined {
  return PROPOSED_SCHEMAS.find((p) => p.id === id);
}

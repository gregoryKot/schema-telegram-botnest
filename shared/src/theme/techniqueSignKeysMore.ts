/** Хвост списка знаков техник (после Рафаэли): пары, тетрадь Фаррелл–Шоу, Стивенс, Райс; см. techniqueSignKeys.ts. */
export const TECHNIQUE_OWN_SIGN_KEYS_MORE = [
  // TechniqueSignsCouples.tsx — техники из книги о схема-терапии пар
  'need_wish',
  'mutual_hold',
  'friend_pair',
  'couple_chairs',
  // TechniqueSignsFarrellShaw.tsx — тетрадь Фаррелл и Шоу; sentence_gap — TechniqueSignsStevens.tsx; edge_line, paper_masks — TechniqueSignsReiss.tsx
  'monitor_ring',
  'mode_page',
  'review_rows',
  'sentence_gap',
  'edge_line',
  'paper_masks',
  'double_ask',
  // TechniqueSignsReissNotes.tsx — заметки «Для терапевта» (Райс–Фогель)
  'dropout_plan',
  'anger_axes',
  // TechniqueSignsSimpsonNotes.tsx — заметка «Для терапевта» (Симпсон)
  'balance_grid',
  // TechniqueSignsSimpsonNotes.tsx — техника «Построение позитивной схемы» (Симпсон)
  'schema_pair',
  // TechniqueSignsSimpsonD.tsx — заметки «Для терапевта» (Симпсон): КСТ при булимии, группа при РПП
  'phase_steps',
  'group_ring',
  // TechniqueSignsSimpsonZ.tsx — техника «Болезнь на стуле в комнате жизни» и заметка «Режимы, мешающие выздоровлению» (Симпсон)
  'room_chair',
  'block_wall',
  // TechniqueSignsSimpsonI.tsx — заметки «Для терапевта» (Симпсон): застревание группы при РПП, химия терапевта и клиента
  'stuck_gate',
  'chemistry_pair',
  // TechniqueSignsGroupFormats.tsx — заметки «Для терапевта» о форматах группы (Хендбук, гл. IV.5)
  'group_formats',
  'group_inpatient',
  'group_brief_steps',
  'group_depth',
  // TechniqueSignsSimpsonJ.tsx — заметки «Для терапевта» (Симпсон, гл. 10): послания Здорового Взрослого, послания Здорового Взрослого
  'adult_voice',
] as const;
export type TechniqueOwnSignMore =
  (typeof TECHNIQUE_OWN_SIGN_KEYS_MORE)[number];

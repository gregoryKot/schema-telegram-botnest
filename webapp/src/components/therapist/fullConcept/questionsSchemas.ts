// Глава 4 «Главные схемы»: выбор, затем по вопросу на каждую.
import { FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcMainSchema } from '../../../../../shared/src/therapy/fullConcept/types';
import { getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { patchChapter } from './fcDoc';
import { itemList } from './fcLists';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import type { Doc, FcQuestion } from './fcTypes';

const PRIMARY_HINT = 'Первичные схемы растут прямо из нехватки в детстве. Вторичные часто помогают с ними справляться: под такой стоит поискать первичную.';
const CANDIDATES = 12;

const main = itemList<FcMainSchema>(
  (d) => d.schemas?.main,
  (d, list) => patchChapter(d, 'schemas', { main: list }),
  'schemaId',
  (schemaId) => ({ schemaId }),
);

function schemaQuestion(id: string, s: FcSources, hint?: string): FcQuestion {
  const name = getSchemaById(id)?.name.split(' / ')[0] ?? id;
  const note = s.schemaNotes.find((n) => n.schemaId === id);
  return {
    id: `schema-${id}`, chapter: 'schemas', title: `Что происходит, когда включается «${name}»?`,
    hint, about: { kind: 'schema', id },
    blocks: [{
      kind: 'texts',
      fields: [{
        id: `schema-${id}`, label: 'Что запускает, что чувствует и делает', max: FC_MID,
        ...main.field(id, 'experience', ''),
        suggest: suggestions(
          [s.schemaLinks.find((l) => l.schemaId === id)?.belief, `${FROM_CONCEPT} · убеждение`],
          [note?.triggers, `${FROM_CARD} · что запускает`],
          [note?.feelings, `${FROM_CARD} · чувства`],
          [note?.thoughts, `${FROM_CARD} · мысли`],
          [note?.behavior, `${FROM_CARD} · поступки`],
        ),
      }],
    }],
  };
}

export function schemasQuestions(s: FcSources, doc: Doc): FcQuestion[] {
  const fromNeeds = Object.values(doc.roots?.needs ?? {}).flatMap((n) => n?.schemaIds ?? []);
  const pick: FcQuestion = {
    id: 'schemas', chapter: 'schemas', title: 'Какие схемы здесь главные?',
    hint: 'Обычно хватает четырёх–шести. Дальше по вопросу на каждую.',
    blocks: [{
      kind: 'pick', catalog: 'schema', label: 'Главные схемы', max: FC_MAX.main, ...main.choice, written: main.written,
      quick: [...new Set([...fromNeeds, ...s.ysqTop, ...s.schemaIds])].slice(0, CANDIDATES), marked: new Set(s.ysqTop),
    }],
  };
  // Подсказка про первичные и вторичные — один раз, у первой схемы.
  return [pick, ...main.choice.value(doc).map((id, i) => schemaQuestion(id, s, i === 0 ? PRIMARY_HINT : undefined))];
}

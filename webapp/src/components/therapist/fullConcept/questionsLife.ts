// Глава 2 «Жизнь сейчас»: сферы по одной и главные трудности.
import { FC_SPHERES, type FcSphereId } from '../../../../../shared/src/therapy/fullConcept/ids';
import { FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcSphere } from '../../../../../shared/src/therapy/fullConcept/types';
import { entry, patchChapter } from './fcDoc';
import { SPHERE_MARKS } from './help/fcMarks';
import { FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import type { Doc, FcQuestion } from './fcTypes';

export const SPHERE_NAMES: Record<FcSphereId, string> = {
  work: 'Работа и учёба', intimate: 'Пара и близость', family: 'Семья',
  friends: 'Друзья и общение', alone: 'Наедине с собой', selfcare: 'Забота о себе',
};
export const LOW_SPHERE = 3;

const sphere = (id: FcSphereId) =>
  entry<FcSphere>((d) => d.life?.spheres, (d, spheres) => patchChapter(d, 'life', { spheres }), id);

export function lifeQuestions(s: FcSources, doc: Doc): FcQuestion[] {
  const low = FC_SPHERES.filter((id) => {
    const score = doc.life?.spheres?.[id]?.score;
    return !!score && score <= LOW_SPHERE;
  });
  const spheres: FcQuestion[] = FC_SPHERES.map((id) => ({
    id: `sphere-${id}`, chapter: 'life', help: `sphere-${id}`, group: 'Сферы жизни', title: SPHERE_NAMES[id],
    blocks: [
      {
        kind: 'scale', label: 'Как здесь сейчас дела', ends: ['совсем плохо', 'всё хорошо'], marks: SPHERE_MARKS,
        options: [1, 2, 3, 4, 5, 6].map((n) => ({ id: n, label: String(n) })),
        ...sphere(id)('score', undefined as number | undefined),
      },
      { kind: 'texts', fields: [{ id: `note-${id}`, label: 'Почему такая оценка', max: FC_MID, ...sphere(id)('note', '') }] },
    ],
  }));
  const problems: FcQuestion = {
    id: 'problems', chapter: 'life', help: 'problems', group: 'Трудности', title: 'Какие трудности сейчас главные?',
    blocks: [{
      kind: 'problems',
      suggest: suggestions(
        ...low.map((id): [string, string] => {
          const note = doc.life?.spheres?.[id]?.note?.trim();
          return [`${SPHERE_NAMES[id]}${note ? `: ${note}` : ''}`, 'низкая оценка сферы'];
        }),
        [s.currentProblems, `${FROM_CONCEPT} · «Запрос»`],
      ),
    }],
  };
  return [...spheres, problems];
}

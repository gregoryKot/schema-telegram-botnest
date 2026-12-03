import type { UserTask } from '../../api';
import { getModeById, getSchemaById } from '../../../../shared/src/schemaTherapy/schemaTherapyData';
import { findLegacyTaskTarget, resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { GuideTerm } from './guide/GuideTerm';
import type { GuideTermRef } from './guide/guideTermContext';

/** Схема или режим, чью карточку выдали заданием: тип `schema_intro`/`mode_intro` или старый формат с id в тексте. */
function taskTerm(task: Pick<UserTask, 'type' | 'text'>): (GuideTermRef & { name: string }) | null {
  const legacy = findLegacyTaskTarget(task.text);
  const kind = task.type === 'schema_intro' ? 'schema' : task.type === 'mode_intro' ? 'mode' : legacy?.type;
  if (!kind || (legacy && legacy.type !== kind)) return null;
  const name = (kind === 'schema' ? getSchemaById(task.text) : getModeById(task.text))?.name;
  return name ? { kind, id: task.text, name } : null;
}

/** Название задания в карточке клиента: у «Карточка схемы/режима: …» имя — ссылка на запись справочника. */
export function TaskTitleText({ task }: { task: Pick<UserTask, 'type' | 'text'> }) {
  const full = resolveTaskDisplayText(task, 'full');
  const term = taskTerm(task);
  if (!term || !full.endsWith(term.name)) return <>{full}</>;
  return <>{full.slice(0, -term.name.length)}<GuideTerm kind={term.kind} id={term.id}>{term.name}</GuideTerm></>;
}

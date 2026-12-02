import { MODE_GROUPS } from '../../../schemaTherapyData';
import { modeLook } from '../../../../../shared/src/theme/entityLook';
import { groupSchemasByDomain } from '../clientOverviewModel';
import '../../../styles/therapist-concept.css'; // tcp-sch-*: строки схем берёт и «Обзор»
import { DigestChips } from '../../../../../shared/src/therapy/conceptGraph/DigestChips';

// Спокойный вид карточек «Поля»: только выбранное, без кнопок-переключателей. Схемы — по строке на домен: тихая подпись
// и названия через «·» текстом, без знаков и плашек. Режимы — строкой «Коротко» (DigestChips) со знаком группы.
export function SelectedSchemas({ ids }: { ids: string[] }) {
  const domains = groupSchemasByDomain(ids);
  if (domains.length === 0) return null;
  return (
    <div className="tcp-sch-doms">
      {domains.map((d) => (
        <div key={d.id} className="tcp-sch-dom">
          <span className="ds-label">{d.name}</span>
          <span>{d.schemas.map((s) => s.name).join(' · ')}</span>
        </div>
      ))}
    </div>
  );
}
export function SelectedModes({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  const items = MODE_GROUPS.flatMap((group) =>
    group.items.filter((m) => ids.includes(m.id)).map((m) => ({ text: m.name, sign: modeLook(m.id, group.id).sign })),
  );
  return <DigestChips items={items} />;
}

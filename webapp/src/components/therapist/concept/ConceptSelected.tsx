import { MODE_GROUPS } from '../../../schemaTherapyData';
import { modeLook } from '../../../../../shared/src/theme/entityLook';
import { groupSchemasByDomain } from '../clientOverviewModel';
import '../../../styles/therapist-concept.css'; // tcp-sch-*: строки схем берёт и «Обзор»
import { DigestChips } from '../../../../../shared/src/therapy/conceptGraph/DigestChips';
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import { Fragment } from 'react';
import { GuideTerm } from '../guide/GuideTerm';
import { useGuideTermOpen } from '../guide/guideTermContext';

// Спокойный вид карточек «Поля»: только выбранное, без кнопок-переключателей. Схемы — по строке на домен: тихая подпись
// и названия через «·» текстом, без знаков и плашек. Режимы — строкой «Коротко» (DigestChips) со знаком группы.
// Имя — тихая ссылка на запись справочника (GuideTerm); домен ведёт на лист своей потребности.
const need = (domainId: string) => domainNeedId(domainId) ?? '';
export function SelectedSchemas({ ids }: { ids: string[] }) {
  const domains = groupSchemasByDomain(ids);
  if (domains.length === 0) return null;
  return (
    <div className="tcp-sch-doms">
      {domains.map((d) => (
        <div key={d.id} className="tcp-sch-dom">
          <span className="ds-label"><GuideTerm kind="need" id={need(d.id)}>{d.name}</GuideTerm></span>
          <span>
            {d.schemas.map((s, i) => (
              <Fragment key={s.id}>{i > 0 && ' · '}<GuideTerm kind="schema" id={s.id}>{s.name}</GuideTerm></Fragment>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
export function SelectedModes({ ids }: { ids: string[] }) {
  const open = useGuideTermOpen();
  if (ids.length === 0) return null;
  const items = MODE_GROUPS.flatMap((group) =>
    group.items.filter((m) => ids.includes(m.id)).map((m) => ({ text: m.name, sign: modeLook(m.id, group.id).sign, ref: { kind: 'mode' as const, id: m.id } })),
  );
  return <DigestChips items={items} onOpen={open ?? undefined} />;
}

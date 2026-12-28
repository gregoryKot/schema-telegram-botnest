import { trackDoneNextStep } from '../../sections/today/trackHomeTile';
import type { SchemaInfo } from '../../hooks/useYsqTest';

type Tr = (ty: string, vy: string) => string;

/** Верх результата: оговорка про диагноз на виду и одна точка начала — схема с самым высоким баллом
 *  (`schemas` уже по убыванию балла). Одна выраженная схема в подсказке не нуждается. */
export function YsqStartHere({ schemas, tr, onOpen }: { schemas: SchemaInfo[]; tr: Tr; onOpen?: (name: string) => void }) {
  const top = schemas.length > 1 ? schemas[0] : null;
  const open = onOpen && ((name: string) => { trackDoneNextStep({ from: 'ysq_result', to: 'schema' }); onOpen(name); });
  return (
    <section className="ds-card ds-card--tile ss-card-stack">
      <p className="ss-body">Диагноз здесь не ставится. Это подсказка, к чему присмотреться.</p>
      {top && (
        <>
          <p className="ss-body">
            {tr('Разбирать всё сразу не нужно. Начни с той, где балл выше всего: ', 'Разбирать всё сразу не нужно. Начните с той, где балл выше всего: ')}
            «{top.name}».
          </p>
          {open && <button type="button" className="ds-link pt-link" onClick={() => open(top.name)}>Открыть эту схему</button>}
        </>
      )}
    </section>
  );
}

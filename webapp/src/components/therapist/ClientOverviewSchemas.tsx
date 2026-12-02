import { SelectedSchemas } from './concept/ConceptSelected';

/** «Активные схемы» «Обзора»: строка на домен — тихая подпись и названия текстом, тот же вид, что в «Концептуализации». */
export function OverviewSchemas({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <section className="tk-sec">
      <div className="ds-head-row tk-card-head">
        <h2 className="ds-label tk-sec-label">Активные схемы</h2>
        <span className="ds-sub">{ids.length} в работе</span>
      </div>
      <SelectedSchemas ids={ids} />
    </section>
  );
}

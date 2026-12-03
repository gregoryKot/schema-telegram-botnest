import { SelectedModes, SelectedSchemas } from './concept/ConceptSelected';

/** «Активные схемы» «Обзора»: домены группами с чертой оттенка — тот же вид, что в «Концептуализации». */
export function OverviewSchemas({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <section className="tk-sec">
      <div className="tk-sec-head">
        <h2 className="tk-sec-title">Активные схемы</h2>
        <span className="ds-sub">{ids.length} в работе</span>
      </div>
      <SelectedSchemas ids={ids} />
    </section>
  );
}

/** «Карта режимов» «Обзора»: режимы по группам с чертой оттенка — тот же SelectedModes, что в «Концептуализации». */
export function OverviewModes({ ids, onEdit }: { ids: string[]; onEdit: () => void }) {
  if (ids.length === 0) return null;
  return (
    <section className="tk-sec">
      <div className="tk-sec-head">
        <h2 className="tk-sec-title">Карта режимов</h2>
        <button className="ds-link" onClick={onEdit}>Редактировать →</button>
      </div>
      <SelectedModes ids={ids} />
    </section>
  );
}

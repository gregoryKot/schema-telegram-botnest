import { MMIcon } from '../../modeMapIcons';

/** «+ В план» у рубрики или пункта листа справочника: тихая ссылка в строке заголовка, открывает лист выбора частей (plan/PlanAddSheet). `field` — поле реестра planRegistry (сверка «реестр ↔ экран»). */
export function PlanButton({ label, field, onClick }: { label: string; field?: string; onClick: () => void }) {
  return (
    <button type="button" className="ds-link gd-plan" aria-label={`В план: ${label}`} data-plan-field={field} onClick={onClick}>
      <MMIcon name="plus" size={14} />В план
    </button>
  );
}

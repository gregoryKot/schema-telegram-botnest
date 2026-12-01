import { CustomizeLink } from '../../components/customize/CustomizeGear';
interface Props { mobile: boolean; onOpenLibrary: () => void; onCustomize: () => void }

// Шапка «Паттернов» — один состав на любой ширине (#906), без подписи: разделы называют вкладки ниже.
// Общие «Настройки» — в «Ещё» и в боковой панели; в шапке только «Настроить экран» (#2047).
export function PatternsHeader({ mobile, onOpenLibrary, onCustomize }: Props) {
  return (
    <div className="ds-head-row cs-head">
      <div className="cs-head-text">
        <div className="ds-eyebrow">Схема-терапия</div>
        <h1 className="ds-h1">{mobile ? 'Паттерны' : <>Мои <i>паттерны</i></>}</h1>
      </div>
      <div className="cs-head-actions">
        <div className="cs-head-tools"><CustomizeLink onClick={onCustomize} /></div>
        <button type="button" onClick={onOpenLibrary} className="ds-btn ds-btn--secondary cs-head-lib">Библиотека</button>
      </div>
    </div>
  );
}

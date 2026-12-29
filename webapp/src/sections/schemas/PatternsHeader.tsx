import { CustomizeLink } from '../../components/customize/CustomizeGear';
import { PageHeader } from '../../components/PageHeader';
interface Props { mobile: boolean; onOpenLibrary: () => void; onCustomize: () => void }

// Шапка «Паттернов» — один состав на любой ширине (#906), без подписи: разделы называют вкладки ниже.
// Общие «Настройки» — в «Ещё» и в боковой панели; в шапке только «Настроить экран». На телефоне обе ссылки —
// строкой под именем (К26): рядом с надписью не помещаются.
export function PatternsHeader({ mobile, onOpenLibrary, onCustomize }: Props) {
  const library = <button type="button" onClick={onOpenLibrary} className="ds-link cz-link cs-head-lib">Библиотека</button>;
  const customize = <CustomizeLink onClick={onCustomize} />;
  return (
    <PageHeader eyebrow="Схема-терапия" title={mobile ? 'Паттерны' : 'Мои паттерны'}
      actions={mobile ? undefined : <>{customize}{library}</>}
      main={mobile ? <div className="cs-head-links">{library}{customize}</div> : undefined} />
  );
}

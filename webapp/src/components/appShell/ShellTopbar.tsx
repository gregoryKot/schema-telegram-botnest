// Верхняя строка на компьютере у клиента (вынесена из AppShell.tsx, правило №10): «Перейти к… ⌘K» и
// «Мне плохо» у самого края. «Мне плохо» — постоянный вход в помощь из любого раздела: бережная
// бумага «Мне плохо» (ENTITY_LOOK.sos, роза 25) и её знак Heart. Поиск тише: бумага страницы и линия.
// В кабинете терапевта строки нет: там один поиск, и он живёт в боковом меню (SidebarSearch), а не
// отдельной пустой полосой над карточкой. Офлайн — плашка (OfflineBanner). На телефоне строка скрыта (index.css).
import { NavSign } from './NavSign';

export function ShellTopbar({ therapistMode, onSearch, onSos }: {
  therapistMode: boolean;
  onSearch: () => void;
  onSos: () => void;
}) {
  if (therapistMode) return null;
  return (
    <div className="topbar">
      <div className="t-spacer" />
      <button className="search-pill" onClick={onSearch}>
        <span>Перейти к…</span>
        <span className="sp-spacer" />
        <span className="ds-kbd kbd-hint">⌘K</span>
      </button>
      <button className="topbar-sos" onClick={onSos}><NavSign sign="heart" />Мне плохо</button>
    </div>
  );
}

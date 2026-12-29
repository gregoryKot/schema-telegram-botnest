import { PageHeader } from '../../components/PageHeader';

// Шапка «Записей»: заголовок — имя вкладки, и единственная залитая кнопка экрана — «Записать»
// открывает «Дневник одной страницей». Без линий и картинки (владелец 2026-11-05 по
// скриншоту: «перегружено»).
export function DiaryHeader({ onWrite }: { onWrite: () => void }) {
  return (
    <PageHeader eyebrow="Дневники" title="Записи"
      main={<button type="button" className="ds-btn cd-write" onClick={onWrite}>Записать</button>} />
  );
}

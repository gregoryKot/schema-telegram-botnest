import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { pickForm } from '../utils/addressForm';
import { buildSheet } from '../worksheets/sheets/buildSheet';
import { sheetFromPath } from '../worksheets/sheetLinks';
import { useBlankSheet } from '../worksheets/useBlankSheet';
import { NotFoundPage } from './NotFoundPage';
import '../styles/sheet-page.css';

/** Пустой бланк по ссылке: сюда ведёт «Скачать PDF» из Telegram и MAX. Входа не требует, данных человека здесь нет. */
export function SheetPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const parsed = sheetFromPath(id, search);
  return parsed ? <Blank {...parsed} /> : <NotFoundPage />;
}

function Blank({ request, form }: NonNullable<ReturnType<typeof sheetFromPath>>) {
  const tr = (ty: string, vy: string) => pickForm(form, ty, vy);
  const sheet = buildSheet(request, tr);
  const { file, failed, retry } = useBlankSheet(request, form);
  useEffect(() => { document.title = `${sheet.title}: бланк — Всё по схеме`; }, [sheet.title]);
  return (
    <main className="shp">
      <div className="ds-eyebrow">{sheet.eyebrow}</div>
      <h1 className="ds-h1">{sheet.title}</h1>
      <p className="ds-sub">{sheet.lede}</p>
      {failed
        ? <button type="button" className="ds-btn ds-btn--lg" onClick={retry}>Собрать ещё раз</button>
        : <a className={file ? 'ds-btn ds-btn--lg' : 'ds-btn ds-btn--lg shp-wait'} aria-disabled={!file} href={file?.url} download={file?.name}>
            {file ? 'Скачать PDF' : 'Готовлю лист…'}
          </a>}
      <p className="ds-sub shp-note">
        {failed ? tr('Лист не собрался. Проверь связь.', 'Лист не собрался. Проверьте связь.') : 'Лист A4: его можно распечатать или заполнить на планшете.'}
      </p>
    </main>
  );
}

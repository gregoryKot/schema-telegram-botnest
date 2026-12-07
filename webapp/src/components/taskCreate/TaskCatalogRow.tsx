// Строка каталога «Из справочника» (TaskCatalogSection): раскрытие с «зачем», вариантами текста и «Взять»;
// режимы и схемы в «Когда давать» — ссылки на раздел справочника, откуда текст.
import { catalogTaskSources, type CatalogSource } from '../../../../shared/src/tasks/catalog/catalogSources';
import type { CatalogTask, CatalogVariant } from '../../../../shared/src/tasks/catalog/taskCatalog';

function SourceLinks({ variant, onOpen }: { variant: CatalogVariant; onOpen: (source: CatalogSource) => void }) {
  return (
    <ul className="sk-cat-sources">
      {catalogTaskSources(variant).map((source) => (
        <li key={`${source.kind}:${source.id}`}>
          <button type="button" className="ds-link sk-cat-source" aria-label={`Открыть в справочнике: ${source.name}`} onClick={() => onOpen(source)}>
            {source.name} →
          </button>
        </li>
      ))}
    </ul>
  );
}

export function CatalogRow({ task, open, onToggle, onTake, onOpenSource }: {
  task: CatalogTask; open: boolean; onToggle: () => void; onTake: (variant: CatalogVariant) => void; onOpenSource: (source: CatalogSource) => void;
}) {
  const many = task.variants.length > 1;
  return (
    <li className="sk-cat-item">
      <button
        type="button" aria-expanded={open} onClick={onToggle}
        className={'ds-list-row ds-list-row--nav ds-list-row--hover ds-list-row--inset sk-cat-row' + (open ? ' is-open' : '')}
      >
        <span className="ds-list-title">{task.title}</span>
        <span className="ds-fold-chev" aria-hidden="true" />
      </button>
      {open && (
        <div className="sk-cat-body">
          {task.why && (
            <>
              <div className="ds-label">Зачем — увидит клиент</div>
              <p className="sk-cat-text">{task.why}</p>
            </>
          )}
          {many && <p className="ds-sub sk-cat-text">В справочнике {task.variants.length} варианта текста — для разных режимов и схем.</p>}
          {/* Варианты одного названия: у каждого свой текст, свои режимы и схемы и своя «Взять». */}
          {task.variants.map((variant, i) => (
            <div key={variant.text} className="sk-cat-variant" role="group" aria-label={many ? `Вариант ${i + 1}` : undefined}>
              <div className="ds-label">Когда давать</div>
              <SourceLinks variant={variant} onOpen={onOpenSource} />
              <div className="ds-label">Что делать</div>
              <p className="sk-cat-text">{variant.text}</p>
              <button type="button" className="ds-btn ds-btn--secondary sk-cat-take" onClick={() => onTake(variant)}>
                {many ? 'Взять этот вариант' : 'Взять'}
              </button>
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

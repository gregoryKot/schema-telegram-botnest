import { useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { api, type Article, type ArticleDto } from '../../api';
import { card } from './shared';
import { DIAGRAM_OPTIONS } from '../articleDiagrams';
import { ArticleCover } from '../../components/art/ArticleCover'; import { MMIcon } from '../../components/modeMapIcons';
import { DateField } from '../../components/DateField';

/** Create/edit form for a single article, with a TipTap WYSIWYG editor for the body. */
export function ArticleEditor({ adminKey, article, onDone, onCancel }: {
  adminKey: string; article: Article | null; onDone: () => void; onCancel: () => void;
}) {
  const [slug, setSlug] = useState(article?.slug ?? '');
  const [title, setTitle] = useState(article?.title ?? '');
  const [description, setDescription] = useState(article?.description ?? '');
  const [date, setDate] = useState(article?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10));
  const [readMin, setReadMin] = useState(article?.readMin ?? 5);
  const [diagramKey, setDiagramKey] = useState<string>(article?.diagramKey ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editor = useEditor({
    extensions: [StarterKit],
    content: article?.content ?? '<p></p>',
  });

  const save = async () => {
    if (!slug.trim() || !title.trim()) { setError('Заполните заголовок и slug'); return; }
    setSaving(true);
    setError(null);
    const dto: ArticleDto = {
      slug: slug.trim(), title: title.trim(), description: description.trim(),
      content: editor?.getHTML() ?? '', date, readMin: Math.max(1, Math.round(readMin)),
      diagramKey: diagramKey || null,
    };
    try {
      if (article) await api.adminUpdateArticle(adminKey, article.id, dto);
      else await api.adminCreateArticle(adminKey, dto);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={card}>
      <h2 className="adm-h">
        {article ? 'Редактировать статью' : 'Новая статья'}
      </h2>

      <Field label="Заголовок"><input className="ds-input" value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Slug (латиницей, для URL /articles/...)"><input aria-label="Slug (латиницей)" className="ds-input" value={slug} onChange={e => setSlug(e.target.value)} placeholder="moya-statya" /></Field>
      <Field label="Описание (для карточки и превью)">
        <textarea className="ds-textarea" style={{ resize: 'vertical' }} value={description} onChange={e => setDescription(e.target.value)} />
      </Field>
      <div style={{ display: 'flex', gap: 'var(--space-12)', marginBottom: 14 }}>
        <Field label="Дата" className="adm-date" style={{ flex: 1 }}><DateField label="Дата" value={date} onChange={setDate} /></Field>
        <Field label="Время чтения (мин)" style={{ width: 140 }}><input className="ds-input" type="number" min={1} value={readMin} onChange={e => setReadMin(Number(e.target.value))} /></Field>
      </div>

      {/* Фото-обложек больше нет: обложка — иллюстрация стиля сайта по slug (articleCoverModel.ts);
          у статьи без своей — листы веером. Превью показывает, что увидит читатель. */}
      <Field label="Обложка — иллюстрация по slug, фото не загружаются">
        <div style={{ width: 240, borderRadius: 'var(--r-24)', overflow: 'hidden' }}>
          <ArticleCover slug={slug.trim()} className="ac-cover" />
        </div>
      </Field>

      <Field label="Диаграмма (рисуется после первого абзаца, вне текста)">
        <select className="ds-input" value={diagramKey} onChange={e => setDiagramKey(e.target.value)}>
          <option value="">— без диаграммы —</option>
          {DIAGRAM_OPTIONS.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </Field>

      <Field label="Текст статьи">
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--r-16)', overflow: 'hidden' }}>
          <EditorToolbar editor={editor} />
          <div style={{ padding: '12px 14px', maxHeight: 480, overflowY: 'auto' }}>
            <EditorContent editor={editor} />
          </div>
        </div>
      </Field>

      {error && <p style={{ color: 'var(--accent-red)', font: 'var(--type-caption)', margin: '8px 0' }}>{error}</p>}

      <div style={{ display: 'flex', gap: 'var(--space-10)', marginTop: 16 }}>
        <button className="ds-btn" onClick={save} disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить'}</button>
        <button className="ds-btn ds-btn--secondary" onClick={onCancel}>Отмена</button>
      </div>

      <style>{`
        .ProseMirror { outline: none; font: var(--type-text); color: var(--text); min-height: 200px; }
        .ProseMirror h2 { font: var(--type-section); margin: 20px 0 8px; }
        .ProseMirror h3 { font: var(--type-row); margin: 16px 0 6px; }
        .ProseMirror p { margin: 0 0 10px; }
        .ProseMirror ul, .ProseMirror ol { padding-left: 20px; margin: 0 0 10px; }
      `}</style>
    </section>
  );
}

function EditorToolbar({ editor }: { editor: ReturnType<typeof useEditor> }) {
  if (!editor) return null;
  const tbBtn = (active: boolean): React.CSSProperties => ({
    minHeight: 44, minWidth: 44, padding: '0 12px', cursor: 'pointer',
    background: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--accent)' : 'var(--text-sub)',
    border: 'none',
  });
  return (
    <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', padding: '8px 10px', borderBottom: '1px solid var(--line)' }}>
      <button type="button" className="adm-tool-btn" aria-label="Жирный" style={tbBtn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}>Ж</button>
      <button type="button" className="adm-tool-btn" aria-label="Курсив" style={tbBtn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><i>К</i></button>
      <button type="button" className="adm-tool-btn" aria-label="Заголовок 2" style={tbBtn(editor.isActive('heading', { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button>
      <button type="button" className="adm-tool-btn" aria-label="Заголовок 3" style={tbBtn(editor.isActive('heading', { level: 3 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</button>
      <button type="button" className="adm-tool-btn" style={tbBtn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}>• Список</button>
      <button type="button" className="adm-tool-btn" style={tbBtn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. Список</button>
      <button type="button" className="adm-tool-btn" aria-label="Разделитель" style={tbBtn(false)} onClick={() => editor.chain().focus().setHorizontalRule().run()}>―</button>
      <button type="button" className="adm-tool-btn" aria-label="Отменить" style={tbBtn(false)} onClick={() => editor.chain().focus().undo().run()}><MMIcon name="undo" size={16} stroke={2.2} /></button>
      <button type="button" className="adm-tool-btn" aria-label="Повторить" style={tbBtn(false)} onClick={() => editor.chain().focus().redo().run()}><MMIcon name="redo" size={16} stroke={2.2} /></button>
    </div>
  );
}

function Field({ label, children, style, className }: { label: string; children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={className} style={{ marginBottom: 14, ...style }}>
      <label style={{ display: 'block', font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  );
}

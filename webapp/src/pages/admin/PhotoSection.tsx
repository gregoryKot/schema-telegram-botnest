import { useState, useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import { card } from './shared';
import { compressImage } from './imageCompress';
import { useTimedFlag } from '../../../../shared/src/hooks/useTimedFlag';

// Portrait hero photo — narrower and a touch tighter budget than article images.
const compressPhoto = (file: File) => compressImage(file, 800, 200 * 1024);

/** Photo admin tab: upload + client-side compress the hero photo shown on the landing page. */
export function PhotoSection({ adminKey }: { adminKey: string }) {
  // Только что сохранённое фото главнее ответа GET, даже пришедшего позже.
  const [savedPhoto, setSavedPhoto] = useState<string | null>(null);
  const fetcher = useCallback(() => api.getSiteContent().then(c => c.heroPhoto), []);
  const { data: loaded } = useAsyncData<string | null>(fetcher, null);
  const current = savedPhoto ?? loaded;
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, flashSaved] = useTimedFlag(1500);
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      setPreview(await compressPhoto(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обработать фото');
    }
  };

  const save = async () => {
    if (!preview) return;
    setSaving(true);
    setError(null);
    try {
      await api.adminSetHeroPhoto(adminKey, preview);
      setSavedPhoto(preview);
      setPreview(null);
      flashSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={card}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: '1.625rem', fontWeight: 400, letterSpacing: '-0.01em', color: 'var(--text)', marginTop: 0, marginBottom: 14 }}>Фото на сайте</h2>
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-faint)', marginBottom: 16 }}>Используется в блоке «Обо мне» и в шапке. Загрузите новое фото — оно автоматически сожмётся под нужный размер.</p>

      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', margin: '0 0 8px' }}>Сейчас на сайте</p>
          <img src={current ?? '/gregory.jpg'} alt="Текущее фото" style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 'var(--r-14)', border: '1px solid var(--line)' }} />
        </div>
        {preview && (
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', margin: '0 0 8px' }}>Новое (превью)</p>
            <img src={preview} alt="Новое фото" style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 'var(--r-14)', border: '1px solid var(--accent)' }} />
          </div>
        )}
      </div>

      <div className="u-mt16">
        <input type="file" accept="image/*" onChange={onFile} />
      </div>

      {error && <p style={{ color: 'var(--accent-red)', fontSize: '0.8125rem', margin: '10px 0 0' }}>{error}</p>}
      {saved && <p style={{ color: 'var(--accent-green)', fontSize: '0.8125rem', margin: '10px 0 0' }}>Фото сохранено ✓</p>}

      {preview && (
        <div className="u-mt16">
          <button className="ds-btn" onClick={save} disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить фото'}</button>
        </div>
      )}
    </section>
  );
}

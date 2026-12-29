import { useState, useCallback } from 'react';
import { useReportedData } from '../../hooks/useAsyncData';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { api } from '../../api';
import type { HealthyAdultPhrase, HealthyAdultPoolStatus } from '../../api';
import { card } from './shared';

/**
 * Массовое добавление фраз в пул канала + остаток пула.
 *
 * Пул пополняется вручную пачками (см. HEALTHY_ADULT.md): просишь Claude Code
 * сгенерировать 10 штук по брифу, читаешь, вставляешь сюда списком. Отдельный
 * файл от HealthyAdultSection — там уже 172 строки, а правило №10 не даёт
 * файлам пухнуть.
 */
export function HealthyAdultImport({
  adminKey,
  onImported,
}: {
  adminKey: string;
  onImported: (rows: HealthyAdultPhrase[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const fetcher = useCallback(() => api.adminPhrasePoolStatus(adminKey), [adminKey]);
  const { data: status, failed: statusFailed, reload, retry } = useReportedData<HealthyAdultPoolStatus | null>('admin.healthyAdult', fetcher, null, adminKey);

  const lineCount = draft.split('\n').filter((l) => l.trim() !== '').length;

  const submit = async () => {
    setBusy(true);
    setReport(null);
    try {
      const res = await api.adminImportPhrases(adminKey, draft);
      setReport(res.message);
      if (res.created.length > 0) {
        onImported(res.created);
        setDraft('');
        void reload();
      }
    } catch (e) {
      setReport(e instanceof Error ? e.message : 'Не удалось добавить');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section style={card}>
      <h3 className="adm-h">
        Добавить списком
      </h3>
      <p style={{ color: 'var(--text-sub)', font: 'var(--type-caption)', margin: '0 0 12px' }}>
        По одной фразе на строку. Пачка генерируется через Claude Code по
        брифу из <code>HEALTHY_ADULT.md</code> — удачные фразы можно вставить
        сюда. Дубли и повторы зачинов отсеются сами, отчёт будет ниже.
      </p>

      {statusFailed
        ? <PaperAlert title="Не удалось загрузить остаток пула" sign="cup" onRetry={() => void retry()} />
        : <PoolMeter status={status} />}

      <textarea aria-label="Фразы списком"
        className="ds-textarea" style={{ minHeight: 160, resize: 'vertical', marginTop: 12 }}
        placeholder={'Нет сил – значит нет сил.\nОшибка не делает человека плохим.\n…'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div style={{ display: 'flex', gap: 'var(--space-10)', marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="ds-btn ds-btn--secondary" onClick={submit} disabled={busy || lineCount === 0}>
          {busy ? 'Добавляю…' : `Добавить (${lineCount})`}
        </button>
      </div>

      {report && (
        <p className="adm-report">
          {report}
        </p>
      )}
    </section>
  );
}

/** Остаток пула словами: сколько ещё не звучало и на сколько дней хватит. */
function PoolMeter({ status }: { status: HealthyAdultPoolStatus | null }) {
  if (status === null) {
    // Скелетон по форме будущей строки, а не спиннер (правило про загрузку).
    return (
      <div style={{ height: 80, borderRadius: 'var(--r-16)', background: 'var(--surface)' }} />
    );
  }
  const low = status.daysLeft < 7;
  const left = `Ещё не звучали: ${status.unused} из ${status.enabled}. Хватит примерно на ${status.daysLeft} дн.`;
  if (status.enabled === 0) return <PaperAlert title="Пул пуст — канал сейчас публиковать нечего." />;
  return low ? <PaperAlert title={left} text="Пора пополнить." /> : <p className="adm-cap u-sub">{left}</p>;
}

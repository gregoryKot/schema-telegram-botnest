import '../styles/task-progress.css';

/** Полоса «шаг из N» над вопросом: тест схем, «Критик или забота?», «Что случилось». */
export function StepProgress({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="ss-progress" role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step}>
      <span style={{ width: `${(step / total) * 100}%` }} />
    </div>
  );
}

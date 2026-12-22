/** Шапка листов моста («Поговорить с кем-то», «Специалистам»): одна кнопка «Назад» в колонке листа. */
export function TherapySheetHead({ goBack, label }: { goBack: () => void; label: string }) {
  return (
    <div className="ds-sheet-head ds-sheet-head--page cw-head">
      <button type="button" className="ds-back" onClick={goBack}><span aria-hidden="true">←</span>{label}</button>
    </div>
  );
}

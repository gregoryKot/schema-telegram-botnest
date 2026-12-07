import { useTr } from '../../../../utils/addressForm';
import { PaperEmpty } from '../../../art/PaperEmpty';
import { BlankSection } from '../../blank/BlankSection';

/** Пути нет: откуда фазы и зачем они, одно действие — «Собрать путь». */
export function PathEmpty({ onCreate }: { onCreate: () => void }) {
  const tr = useTr();
  return (
    <BlankSection sign="pattern_steps" title="Фазы">
      <PaperEmpty title="Путь ещё не собран">
        {tr(
          'Путь делит терапию на фазы, как их описывают книги по схема-терапии: оценка, работа с режимами, автономия, завершение. На ленте видно, где ты с клиентом сейчас и что впереди. Даты фаз — ориентир, переход решают критерии.',
          'Путь делит терапию на фазы, как их описывают книги по схема-терапии: оценка, работа с режимами, автономия, завершение. На ленте видно, где вы с клиентом сейчас и что впереди. Даты фаз — ориентир, переход решают критерии.',
        )}
      </PaperEmpty>
      <div className="tb-actions tb-mt16"><button type="button" className="ds-btn" onClick={onCreate}>Собрать путь</button></div>
    </BlankSection>
  );
}

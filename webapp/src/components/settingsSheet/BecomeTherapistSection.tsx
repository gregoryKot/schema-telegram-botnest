import { useTr } from '../../utils/addressForm';
import { SSection } from './ui';
import { TherapistRequestFlow } from './TherapistRequestFlow';

// Раздел настроек «Стать специалистом»: вводная строка и общая заявка (TherapistRequestFlow).
export function BecomeTherapistSection() {
  const tr = useTr();
  return (
    <SSection id="s-specialist" label="Стать специалистом">
      <div className="st-body-block">
        <p className="st-text st-text--lead">
          {tr('Если ты практикующий специалист — подай заявку. Администратор проверит квалификацию и откроет кабинет: карточки клиентов, концептуализация, задания.',
            'Если вы практикующий специалист — подайте заявку. Администратор проверит квалификацию и откроет кабинет: карточки клиентов, концептуализация, задания.')}
        </p>
        <TherapistRequestFlow quiet />
      </div>
    </SSection>
  );
}

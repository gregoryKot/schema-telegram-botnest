// 404 продуктового хоста: лист исхода `wait`, а не молчаливый уход на главную — человек видит, что
// ссылка не сработала, и одну дорогу дальше. Гостю — на главную, вошедшему — в приложение (/today).
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { PaperOutcome } from '../components/paper/PaperOutcome';
import { notFoundExit } from './notFoundExit';

/** `title` и `exit` — у раздела со своим списком (статьи): тот же экран, дорога — в список. */
export function NotFoundPage({ title = 'Такой страницы нет', exit: own }: { title?: string; exit?: { to: string; label: string } }) {
  const { isAuthenticated } = useAuth();
  const exit = own ?? notFoundExit(isAuthenticated);
  return (
    <PaperOutcome outcome="wait" eyebrow="404" title={title}
                  lead="Адрес мог устареть, или в нём опечатка.">
      <Link className="ds-btn ds-btn--lg pa-outcome-action" to={exit.to} replace>{exit.label}</Link>
    </PaperOutcome>
  );
}

// Автор проекта на фото — общий компонент лендинга и кабинета (перенос из pages/landing,
// редизайн 2026-11):
//  • AuthorPhoto — наклеенная фотокарточка в белой рамке с полоской скотча и наклейкой со знаком
//    Talk (разговор с человеком): «Кто это делает» на лендинге и листы «Поговорить» без
//    терапевта — одна карточка, а не копия. Сломанное фото прячет карточку целиком.
// Вид карточки — styles/author-photo.css; раскладку вокруг задаёт место (className).
import { SignScene } from './art/SceneParts';
import { Talk } from './art/PaperArtSigns';
import '../styles/author-photo.css';

const AUTHOR_NAME = 'Григорий Котляревский';

export function AuthorPhoto({ photo = '/gregory.jpg', className }: { photo?: string; className?: string }) {
  return (
    <div className={className ? `author-photo ${className}` : 'author-photo'}>
      <img className="author-photo-img" src={photo} alt={AUTHOR_NAME} loading="lazy" decoding="async"
        width={300} height={360} onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }} />
      <span className="author-photo-sticker"><SignScene Art={Talk} /></span>
    </div>
  );
}

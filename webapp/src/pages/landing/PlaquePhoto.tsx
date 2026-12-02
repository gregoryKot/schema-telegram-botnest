export const AUTHOR_NAME = 'Григорий Котляревский';

/** Фото по умолчанию; главная подменяет его фото из админки. */
export const AUTHOR_PHOTO = '/gregory.jpg';

/** Фото с красной подписью — правая колонка страниц визитки. */
export function PlaquePhoto({ photo = AUTHOR_PHOTO }: { photo?: string }) {
  return (
    <figure className="pq-photo">
      {/* Не utils/hideOnError: импорт оттуда в главный поток сдвигает чанки CSS (check-css-link-order). */}
      <img src={photo} alt={AUTHOR_NAME} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      <figcaption>Принимаю онлайн. Камера включена, чай – на ваше усмотрение.</figcaption>
    </figure>
  );
}

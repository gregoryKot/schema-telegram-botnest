import { ValidateBy, ValidationOptions, buildMessage } from 'class-validator';
import { GUIDE_ADDRESS_MAX, parseGuideAddress } from '../guide-mark-address';

// Адрес раздела справочника в теле запроса: тот же разбор, что у сайта (копия shared,
// сверка — guide-mark-address.sync.spec.ts). Текст разделов сервер не знает: битый путь
// внутри статьи сайт покажет как «раздел изменился».

export { GUIDE_ADDRESS_MAX };

/** class-validator: строка — адрес `<вид>:<id>/<путь>` известного вида статьи. */
export function IsGuideAddress(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isGuideAddress',
      validator: {
        validate: (value) =>
          typeof value === 'string' &&
          value.length <= GUIDE_ADDRESS_MAX &&
          parseGuideAddress(value) !== null,
        defaultMessage: buildMessage(
          (each) => `${each}$property: not a guide address`,
          options,
        ),
      },
    },
    options,
  );
}

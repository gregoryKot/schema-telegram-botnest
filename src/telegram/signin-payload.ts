// `/start signin` — кнопка «Открыть бота» на экране входа сайта и приложения
// (webapp/src/utils/botConfig.ts, botSigninUrl). Это не вход через Telegram: бот открывает
// сайт внутри Telegram на шаге, где к своему аккаунту добавляют VK ID или Яндекс ID.
import { Markup, type Context } from 'telegraf';
import { t, type AddressForm } from '../notification/address-form';
import { APP_URL } from './telegram.constants';

export const SIGNIN_PAYLOAD = 'signin';

export async function replySignin(
  ctx: Context,
  form: AddressForm,
): Promise<void> {
  await ctx.reply(
    t(
      form,
      'Добавь здесь VK ID или Яндекс ID — и входи им в приложении и на сайте. Записи останутся на месте.',
      'Добавьте здесь VK ID или Яндекс ID — и входите им в приложении и на сайте. Записи останутся на месте.',
    ),
    Markup.inlineKeyboard([
      [Markup.button.webApp('Добавить вход', `${APP_URL}/install`)],
    ]),
  );
}

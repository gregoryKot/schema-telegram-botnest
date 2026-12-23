// Перерывы: 3 → lapsing_3, 7 → dormant_7, 30 → reengagement_30, дальше nudge раз в 45 дней.
// Гейт по ВЫБРАННОЙ юзером частоте (notifyFrequency), а не по эффективному уровню.
// Если человек сам попросил редкий контакт (≥2×/нед и реже), перерыв 3–7 дней для него
// ожидаем — «тебя не было пару дней» прозвучало бы навязчиво. Но если частоту снизил САМ
// движок из-за игноров (notifyFrequency низкий, adaptive высокий), редкого контакта юзер
// не выбирал — заботливое сообщение про перерыв уместно. Раньше гейт стоял на effective
// уровне, из-за чего адаптивно-задавленный юзер переставал получать мягкие сообщения и
// оставался с сухими напоминаниями (см. инцидент со скриншотом 2026-07-15).
export function breakType(daysSince: number, notifyFrequency: number) {
  const chosenSparse = notifyFrequency >= 2;
  return daysSince === 3 && !chosenSparse
    ? 'lapsing_3'
    : daysSince === 7 && !chosenSparse
      ? 'dormant_7'
      : daysSince === 30
        ? 'reengagement_30'
        : daysSince > 30 && (daysSince - 30) % 45 === 0
          ? 'nudge'
          : null;
}

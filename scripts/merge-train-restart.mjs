// Перезапуск поезда: main ушёл вперёд (мерж мимо поезда) — в ветку поезда вливается свежий main
// (update-branch), PR и состав прежние, бейслайны и одобрение CI — заново джобами train-baselines
// и train-depart. Не влился (конфликт, отказ) — false: поезд пересобирается. Движок — merge-train.mjs.
export function trainRestart({ call, R, api, cancelRuns, newHead, output }) {
  return async (train) => {
    const r = await call('PUT', `${R}/pulls/${train.number}/update-branch`, { expected_head_sha: train.sha });
    if (!r.ok) return console.log(`Поезд #${train.number}: свежий main не влился (update-branch HTTP ${r.status}) — пересборка`) ?? false;
    const head = await newHead({ number: train.number, sha: train.sha });
    if (head === train.sha) return console.log(`::warning::поезд #${train.number}: голова не сменилась после update-branch — пересборка`) ?? false;
    await cancelRuns(train.sha);
    await api.comment(train.number, 'Поезд перезапущен: main ушёл вперёд (мерж мимо поезда), в ветку влит свежий main — состав прежний, CI заново.');
    output(`train_pr=${train.number}`);
    output(`train_ref=${train.branch}`);
    console.log(`Поезд #${train.number} перезапущен: main ушёл вперёд, состав прежний`);
    return true;
  };
}

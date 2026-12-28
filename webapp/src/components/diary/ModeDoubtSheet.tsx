import { useHistorySheet } from '../../hooks/useHistorySheet';
import { GlyphArrowLeft } from '../exercises/ExScreen';
import { SignArt } from '../art/SignArt';
import { hueStyle } from '../../lib/tone';
import '../../styles/sheet-diary.css';
import { haptic } from '../../haptic';
import { api } from '../../api';
import { getModeById } from '../../schemaTherapyData';
import { modeLookById as lookOf } from './modeLookById';
import { getDoubtsForMode } from '../../../../shared/src/mode/modeDoubts';
import { modeClinicalName } from '../../../../shared/src/mode/modeDisplayName';
import { getModeLeafLabel } from '../../../../shared/src/mode/modeFeelGates';
import { MODE_DOUBT_SWITCHED_EVENT } from '../../../../shared/src/share/analytics';
import { glue } from '../../../../shared/src/utils/typo';
import { FocusTrap } from '../FocusTrap';

/**
 * Лист «Сомневаешься? Сравни с похожими» (открывает useModeDoubt): якорь выбранного режима и
 * соседи по путанице (shared/mode/modeDoubts). Лист — fixed-оверлей, поэтому useHistorySheet.
 * Редизайн 2026-11: якорь — бумага группы выбранного режима с его знаком; сосед — бумага своей
 * группы и её знак у заголовка (не цветная точка), «Проверить» — белой вставкой, «Это ближе» —
 * второстепенной кнопкой, «Оставляю: …» — залитой, липнет к низу листа. Заголовок карточки —
 * имя режима (modeClinicalName), живая фраза (getModeLeafLabel) — подписью под ним. «Это ближе» переключает
 * выбор через onSwitch и закрывает лист. Тексты карточек склеиваются (glue): предлог не висит в конце строки.
 */
export function ModeDoubtSheet({ modeId, onSwitch, onClose }: {
  modeId: string;
  onSwitch: (id: string) => void;
  onClose: () => void;
}) {
  const goBack = useHistorySheet(onClose);
  const mode = getModeById(modeId);
  const now = lookOf(modeId);
  const doubts = getDoubtsForMode(modeId);

  return (
    <FocusTrap label="Сомнение в режиме"><div className="ex-screen">
      <div className="ds-sheet-head sd-top">
        <button type="button" className="ds-back" onClick={goBack}>
          <GlyphArrowLeft /> Назад
        </button>
      </div>
      <div className="page">
        <div className="sd-doubt">
          <div className="ds-card ds-card--tile sd-doubt-now" style={hueStyle(now.hue)}>
            <div className="sd-doubt-now-text">
              <div className="sd-doubt-now-name">{mode?.name ?? ''}</div>
              <div className="ds-label sd-doubt-now-label">сейчас выбран</div>
            </div>
            <span className="sd-doubt-now-sign" aria-hidden="true"><SignArt sign={now.sign} size="square" /></span>
          </div>
          <p className="sd-doubt-lede">{glue('Вот с чем его чаще всего путают — и как отличить.')}</p>
          <div className="sd-doubt-list">
            {doubts.map((d) => {
              const leaf = getModeLeafLabel(d.otherId), look = lookOf(d.otherId);
              return (
                <section key={d.otherId} className="ds-card ds-card--tile sd-doubt-card" style={hueStyle(look.hue)}>
                  <div className="sd-doubt-head">
                    <span className="sd-doubt-sign" aria-hidden="true"><SignArt sign={look.sign} size="row" /></span>
                    <div className="sd-doubt-head-text">
                      <h3 className="sd-doubt-title">{glue(modeClinicalName(d.otherId))}</h3>
                      {leaf && leaf !== modeClinicalName(d.otherId) && <div className="sd-doubt-mode">{glue(leaf)}</div>}
                    </div>
                  </div>
                  <p className="sd-doubt-gist">{glue(d.gist)}</p>
                  <div className="sd-doubt-check">{glue(`Проверить: ${d.check}`)}</div>
                  <button
                    type="button"
                    className="ds-btn ds-btn--secondary sd-doubt-btn"
                    onClick={() => {
                      haptic.select();
                      api.trackEvent(MODE_DOUBT_SWITCHED_EVENT, { from: modeId, to: d.otherId });
                      onSwitch(d.otherId);
                      goBack();
                    }}
                  >
                    Это ближе
                  </button>
                </section>
              );
            })}
          </div>

          <div className="sd-doubt-keep">
            <button
              type="button"
              className="ds-btn sd-doubt-keep-btn"
              onClick={() => {
                haptic.tap();
                goBack();
              }}
            >
              Оставляю: {mode?.name ?? ''}
            </button>
          </div>
        </div>
      </div>
    </div></FocusTrap>
  );
}

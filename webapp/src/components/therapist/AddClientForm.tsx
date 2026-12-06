import type { ReactNode } from 'react';
import { CLIENT_NAME_MAX } from '../../../../shared/src/limits/textLimits';
import type { useAddClient } from './useAddClient';
import { SignArt } from '../art/SignArt';
import { BrandMark } from '../art/BrandMark';
import { PaperAlert } from '../paper/PaperAlert';
import { hueStyle } from '../../lib/tone';
import { INVITE_SIGN, INVITES_LOOK } from './cabinetLook';
import { CLIENT_STATE_HUE } from './clientStateLook';
import { AddClientReceipt } from './AddClientReceipt';
import '../../styles/therapist-clients.css';

interface Props {
  addClient: ReturnType<typeof useAddClient>;
  /** «Отмена» — только когда под формой есть список; при пустом списке форма и есть экран. */
  cancelable?: boolean;
}

function Choice({ on, hue, sign, title, sub, onPick }: { on: boolean; hue: number; sign: ReactNode; title: string; sub: string; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={on ? 'tc-opt pp-paper' : 'tc-opt'} style={hueStyle(hue)} onClick={onPick}>
      <span className="gr-mark" aria-hidden="true">{sign}</span>
      <span className="tc-opt-text"><b>{title}</b><span className="ds-sub">{sub}</span></span>
      <span className="tc-radio" aria-hidden="true" />
    </button>
  );
}

// Открыта ли форма, решает useAddClient (`open`). Форма — имя и две плитки-переключателя (приглашение на соломе,
// карточка без аккаунта — оттенком «без приложения»); итог — квитанция (AddClientReceipt).
export function AddClientForm({ addClient, cancelable = false }: Props) {
  const { name, setName, withInvite, setWithInvite, created, submitting, error, valid, inputRef, submit, close } = addClient;
  if (created) return <AddClientReceipt addClient={addClient} />;

  return (
    <section className="tc-add" aria-label="Новый клиент">
      <div className="ds-eyebrow">Новый клиент</div>
      <input
        className="tc-add-name"
        id="add-client-name" ref={inputRef}
        aria-label="Имя клиента"
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()}
        placeholder="Имя клиента, например Анна К."
        autoComplete="off"
        maxLength={CLIENT_NAME_MAX}
      />
      <div className="tc-choice" role="radiogroup" aria-label="Как вести клиента">
        <Choice on={withInvite} hue={INVITES_LOOK.hue} sign={<SignArt sign={INVITE_SIGN} size="row" />}
          title="Пригласить в приложение" sub="Клиент получит ссылку и код" onPick={() => setWithInvite(true)} />
        <Choice on={!withInvite} hue={CLIENT_STATE_HUE.offline} sign={<BrandMark size={34} simple bare />}
          title="Только карточка" sub="Записи без аккаунта клиента" onPick={() => setWithInvite(false)} />
      </div>
      {withInvite && (
        <p className="tc-add-note">Карточка с этим именем появится, когда клиент подключится по ссылке или коду</p>
      )}
      {error && <PaperAlert className="tc-add-err" title={error} />}
      <div className="tc-add-actions">
        <button type="button" className="ds-btn" onClick={submit} disabled={!valid || submitting}>
          {submitting ? '...' : withInvite ? 'Создать приглашение' : 'Создать карточку'}
        </button>
        {cancelable && <button type="button" className="ds-link" onClick={close}>Отмена</button>}
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { isDesktopApp, openFintocWidget } from '../utils/fintocBridge';

export default function BankSyncView({ onImportMovements }) {
  const desktop = isDesktopApp();
  const [status, setStatus] = useState(null);
  const [secretKey, setSecretKey] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const refreshStatus = async () => {
    if (!desktop) return;
    const s = await window.fintoc.getStatus();
    setStatus(s);
    setPublicKey(s.publicKey || '');
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  if (!desktop) {
    return (
      <section className="view active">
        <header className="view__header">
          <h1 className="view__title">Banco</h1>
        </header>
        <div className="card">
          <p className="empty-state">La sincronización con tu banco solo está disponible en la app de escritorio.</p>
        </div>
      </section>
    );
  }

  const saveKeys = async () => {
    if (!secretKey.trim() && !status?.hasSecretKey) {
      setMessage({ type: 'error', text: 'Ingresa tu Secret Key de Fintoc.' });
      return;
    }
    await window.fintoc.saveKeys({ secretKey: secretKey.trim() || undefined, publicKey: publicKey.trim() });
    setSecretKey('');
    setMessage({ type: 'ok', text: '✓ Llaves guardadas.' });
    refreshStatus();
  };

  const connect = async () => {
    setMessage(null);
    if (!status?.hasPublicKey) {
      setMessage({ type: 'error', text: 'Guarda primero tu Public Key.' });
      return;
    }
    openFintocWidget({
      publicKey: status.publicKey,
      onLinkToken: async (token) => {
        await window.fintoc.saveLink(token);
        setMessage({ type: 'ok', text: '✓ Cuenta bancaria conectada.' });
        refreshStatus();
      },
      onError: (err) => setMessage({ type: 'error', text: err.message }),
    });
  };

  const disconnect = async () => {
    await window.fintoc.clearLink();
    setMessage({ type: 'ok', text: 'Cuenta desconectada.' });
    refreshStatus();
  };

  const sync = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const movements = await window.fintoc.sync();
      const result = onImportMovements(movements);
      setMessage({ type: 'ok', text: `✓ ${result.imported} movimiento(s) nuevo(s) importado(s), ${result.skipped} ya existían.` });
      refreshStatus();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="view active">
      <header className="view__header">
        <h1 className="view__title">Banco</h1>
      </header>

      <div className="card form-card">
        <p className="card__title">Llaves de Fintoc</p>
        <p className="empty-state" style={{ padding: 0, textAlign: 'left', marginBottom: 12 }}>
          Consíguelas gratis en <strong>dashboard.fintoc.com</strong> (hasta 5 cuentas personales sin costo).
        </p>
        <div className="form-grid">
          <div className="field field--full">
            <label className="field__label">Secret Key {status?.hasSecretKey && '(ya guardada)'}</label>
            <input
              className="field__input field__input--mono"
              type="password"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder={status?.hasSecretKey ? '••••••••••••' : 'sk_live_...'}
            />
          </div>
          <div className="field field--full">
            <label className="field__label">Public Key</label>
            <input
              className="field__input field__input--mono"
              type="text"
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
              placeholder="pk_live_..."
            />
          </div>
        </div>
        <button className="btn btn--secondary" onClick={saveKeys}>Guardar llaves</button>
      </div>

      <div className="card">
        <p className="card__title">Conexión bancaria</p>
        <p className="empty-state" style={{ padding: 0, textAlign: 'left', marginBottom: 12 }}>
          Estado: {status?.hasLink ? '✓ Cuenta conectada' : 'Sin conectar'}
          {status?.lastSyncAt && ` · Última sincronización: ${new Date(status.lastSyncAt).toLocaleString('es-CL')}`}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!status?.hasLink && (
            <button className="btn btn--primary" onClick={connect} disabled={!status?.hasPublicKey}>
              Conectar cuenta bancaria
            </button>
          )}
          {status?.hasLink && (
            <>
              <button className="btn btn--primary" onClick={sync} disabled={busy}>
                {busy ? 'Sincronizando…' : 'Sincronizar movimientos'}
              </button>
              <button className="btn btn--ghost btn--danger" onClick={disconnect}>
                Desconectar
              </button>
            </>
          )}
        </div>
        {message && (
          <p className={message.type === 'error' ? 'field__error' : 'empty-state'} style={{ padding: 0, marginTop: 12, textAlign: 'left' }}>
            {message.text}
          </p>
        )}
      </div>
    </section>
  );
}

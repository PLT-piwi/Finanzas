import { useCallback, useEffect, useRef, useState } from 'react';
import { mergeData, sameData } from '../utils/sync';

// En el PC existe el puente de Electron; en el teléfono la página viene del servidor del PC
const desktop = window.finanzasSync;
const CODE_KEY = 'finanzas_sync_code';

export default function SyncPanel({ data, setData }) {
  const [isPhone, setIsPhone] = useState(false);
  const [info, setInfo] = useState(null);
  const [code, setCode] = useState(() => localStorage.getItem(CODE_KEY) || '');
  const [status, setStatus] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (desktop) {
      desktop.info().then(setInfo);
      return;
    }
    fetch('/sync')
      .then((res) => res.json())
      .then((json) => setIsPhone(json.app === 'mis-finanzas'))
      .catch(() => setIsPhone(!!localStorage.getItem(CODE_KEY)));
  }, []);

  const sync = useCallback(async () => {
    if (!desktop && !code) return;
    try {
      let merged;
      if (desktop) {
        merged = await desktop.push(dataRef.current);
        if (!merged) return;
      } else {
        const res = await fetch('/sync', { method: 'POST', headers: { Authorization: `Bearer ${code}` }, body: JSON.stringify(dataRef.current) });
        if (res.status === 401) {
          localStorage.removeItem(CODE_KEY);
          setCode('');
          setStatus('Código incorrecto.');
          return;
        }
        if (!res.ok) throw new Error(`Error ${res.status}`);
        merged = await res.json();
        setStatus('Sincronizado con el PC');
      }
      setData((current) => {
        const next = mergeData(current, merged);
        return sameData(next, current) ? current : next;
      });
    } catch {
      setStatus('No se encontró el PC. Tus cambios están guardados aquí.');
    }
  }, [code, setData]);

  // Sin sondeo: sincroniza tras un cambio, al volver a la app o cuando el teléfono envía algo
  useEffect(() => {
    const timer = setTimeout(sync, 800);
    return () => clearTimeout(timer);
  }, [data, info, sync]);

  useEffect(() => {
    window.addEventListener('focus', sync);
    window.addEventListener('online', sync);
    const unsubscribe = desktop?.onChange(sync);
    return () => {
      window.removeEventListener('focus', sync);
      window.removeEventListener('online', sync);
      unsubscribe?.();
    };
  }, [sync]);

  if (!desktop && !isPhone) return null;

  const openDesktop = async () => {
    try {
      setInfo(await desktop.enable());
      setStatus('');
      setIsOpen(true);
    } catch {
      setStatus('No se pudo activar. Cierra otras ventanas de la app e inténtalo de nuevo.');
    }
  };

  const turnOff = async () => {
    setInfo(await desktop.disable());
    setIsOpen(false);
  };

  const pair = (event) => {
    event.preventDefault();
    const value = new FormData(event.target).get('code').trim().toLowerCase();
    localStorage.setItem(CODE_KEY, value);
    setCode(value);
    setStatus('');
    setIsOpen(false);
  };

  const unpair = () => {
    localStorage.removeItem(CODE_KEY);
    setCode('');
    setStatus('');
  };

  const close = <button type="button" className="btn btn--ghost" onClick={() => setIsOpen(false)}>Cerrar</button>;

  return (
    <>
      {desktop && <button className="btn btn--ghost" onClick={openDesktop}>{info?.enabled ? 'Wi-Fi activado' : 'Sincronizar por Wi-Fi'}</button>}
      {!desktop && <button className="btn btn--ghost" onClick={code ? unpair : () => setIsOpen(true)}>{code ? 'Desvincular del PC' : 'Vincular con el PC'}</button>}
      {status && <p className="sync-status" role="status">{status}</p>}
      {isOpen && desktop && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Sincronizar por Wi-Fi">
          <div className="modal">
            <p className="modal__title">Sincronizar por Wi-Fi</p>
            <p>Con el teléfono en la misma red, abre esta dirección en su navegador:</p>
            {info.urls.length ? info.urls.map((url) => <p className="sync-value" key={url}>{url}</p>) : <p className="field__error">Este PC no está conectado a una red.</p>}
            <p>Luego pulsa “Vincular con el PC” y escribe este código:</p>
            <p className="sync-value">{info.code}</p>
            <div className="modal__actions">
              {close}
              <button className="btn btn--ghost btn--danger" onClick={turnOff}>Desactivar</button>
            </div>
          </div>
        </div>
      )}
      {isOpen && !desktop && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Vincular con el PC">
          <form className="modal" onSubmit={pair}>
            <p className="modal__title">Vincular con el PC</p>
            <label className="field">
              <span className="field__label">Código que muestra el PC</span>
              <input className="field__input" name="code" required autoFocus autoComplete="off" autoCapitalize="none" />
            </label>
            <div className="modal__actions">
              <button className="btn btn--primary">Vincular</button>
              {close}
            </div>
          </form>
        </div>
      )}
    </>
  );
}

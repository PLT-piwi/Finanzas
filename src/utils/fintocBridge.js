export const isDesktopApp = () => typeof window !== 'undefined' && !!window.fintoc;

let widgetScriptPromise = null;

function loadWidgetScript() {
  if (window.Fintoc) return Promise.resolve();
  if (widgetScriptPromise) return widgetScriptPromise;

  widgetScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://js.fintoc.com/v1/';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar el widget de Fintoc. ¿Tienes internet?'));
    document.head.appendChild(script);
  });

  return widgetScriptPromise;
}

export async function openFintocWidget({ publicKey, onLinkToken, onExit, onError }) {
  try {
    await loadWidgetScript();
  } catch (e) {
    onError?.(e);
    return;
  }

  if (!window.Fintoc) {
    onError?.(new Error('El widget de Fintoc no está disponible.'));
    return;
  }

  const widget = window.Fintoc.create({
    product: 'movements',
    holderType: 'individual',
    publicKey,
    onEvent: (eventName, metadata) => {
      if (eventName === 'link_created' || eventName === 'link_success') {
        const token = metadata?.link_token || metadata?.linkToken || metadata?.token;
        if (token) onLinkToken?.(token);
        else onError?.(new Error('La conexión se creó pero no se recibió el link_token. Revisa la consola.'));
      }
      if (eventName === 'closed' || eventName === 'exit') {
        onExit?.();
      }
      if (eventName === 'on_error' || eventName === 'error') {
        onError?.(new Error(metadata?.message || 'Error desconocido del widget de Fintoc.'));
      }
    },
  });

  widget.open();
}

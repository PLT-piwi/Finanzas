// Combina los datos de dos equipos. Lo usan la app y el servidor Wi-Fi.

const byId = (a, b) => Number(a.id) - Number(b.id);

function mergeRecords(a = [], b = [], deleted) {
  const map = new Map();
  for (const r of [...a, ...b]) {
    const prev = map.get(r.id);
    if (!deleted.has(r.id) && (!prev || (r.updatedAt || 0) > (prev.updatedAt || 0))) map.set(r.id, r);
  }
  return [...map.values()];
}

// Gana el cambio más reciente de cada registro; un borrado gana siempre.
// shortcut: dos depósitos a la misma meta sin sincronizar entre medio dejan solo el último; si pasa, guardar los movimientos de cada meta.
export function mergeData(a, b) {
  const deleted = new Set([...(a.deleted || []), ...(b.deleted || [])]);
  return {
    transactions: mergeRecords(a.transactions, b.transactions, deleted).sort((x, y) => byId(y, x)),
    goals: mergeRecords(a.goals, b.goals, deleted).sort(byId),
    deleted: [...deleted].sort(),
  };
}

const stable = (v) =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
export const sameData = (a, b) => stable(a) === stable(b);

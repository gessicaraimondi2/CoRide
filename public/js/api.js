// Wrapper unico per chiamare le API PHP (../api/<file>.php?action=<azione>)
const api = {
  async call(file, action, { method = 'GET', body = null, params = {} } = {}) {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    const qs = new URLSearchParams({ action, ...clean });
    const res = await fetch(`../api/${file}.php?${qs}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : null,
      credentials: 'same-origin',
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* risposta non JSON */ }
    if (!res.ok) {
      const err = new Error((data && data.errore) || 'Errore di rete, riprova');
      err.status = res.status;
      err.campi = (data && data.campi) || {};
      throw err;
    }
    return data;
  },
};

// "2026-12-10 08:30:00" -> "giovedì 10 dicembre, 08:30"
function formatData(s) {
  return new Date(s.replace(' ', 'T')).toLocaleString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  });
}

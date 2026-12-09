// MODALITÀ DEMO: si attiva solo aggiungendo ?demo all'indirizzo della pagina.
// Usa attività INVENTATE, tenute solo in memoria: non legge e non scrive mai il Google Sheet.
// Serve a provare l'aspetto dell'app senza toccare i dati veri.

export function modoDemo() {
  return new URLSearchParams(location.search).has('demo');
}

function giorni(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const attivitaDemo = [
  { id: 'demo1', nome: '[DEMO] Bar finto 1',     via: 'Corso Martiri', civico: '1', lat: 44.5961, lng: 11.0475, consegnata: false },
  { id: 'demo2', nome: '[DEMO] Negozio finto 2', via: 'Corso Martiri', civico: '2', lat: 44.5957, lng: 11.0492, consegnata: true, dataConsegna: giorni(-3), dove: 'Buca delle lettere', dataSollecito: giorni(7) },
  { id: 'demo3', nome: '[DEMO] Negozio finto 3', via: 'Via finta',     civico: '3', lat: 44.5951, lng: 11.0481, consegnata: true, dataConsegna: giorni(-12), dove: 'Sotto la vetrina', dataSollecito: giorni(-2) },
  { id: 'demo4', nome: '[DEMO] Bar finto 4',     via: 'Via finta',     civico: '4', lat: 44.5966, lng: 11.0501, consegnata: false },
  { id: 'demo5', nome: '[DEMO] Studio finto 5',  via: 'Via finta',     civico: '5', lat: 44.5947, lng: 11.0469, consegnata: true, dataConsegna: giorni(-15), dove: 'Consegna a mano', dataSollecito: giorni(-5), esito: 'Interessato' }
].map((a, i) => ({ categoria: '', dataConsegna: '', dove: '', dataSollecito: '', esito: '', note: '', riga: i + 2, ...a }));

export async function chiamaDemo(azione) {
  await new Promise((r) => setTimeout(r, 300)); // simula la rete
  if (azione === 'ping') return { ok: true };
  if (azione === 'elenco') {
    return {
      ok: true,
      attivita: structuredClone(attivitaDemo),
      giorniSollecito: 10,
      valoriDove: ['Buca delle lettere', 'Sotto la vetrina', 'Consegna a mano'],
      aggiornatoAlle: new Date().toISOString()
    };
  }
  return { ok: false, codice: 'azione', errore: 'Azione non disponibile in demo: ' + azione };
}

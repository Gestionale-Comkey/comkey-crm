// MODALITÀ DEMO: si attiva solo aggiungendo ?demo all'indirizzo della pagina.
// Usa attività INVENTATE in un "foglio finto" tenuto in memoria (si azzera ricaricando la pagina):
// non legge e non scrive mai il Google Sheet. Quello che l'app salva sul telefono in demo
// (coda, copia dei dati) sta in uno spazio separato ("comkey-crm:demo:...").
// Serve a provare l'app senza toccare i dati veri.
// Per simulare l'assenza di campo: aggiungere anche &senzarete all'indirizzo
// (oppure, per le prove automatiche, window.demoSenzaRete = true / false).

export function modoDemo() {
  return new URLSearchParams(location.search).has('demo');
}

if (modoDemo() && new URLSearchParams(location.search).has('senzarete')) window.demoSenzaRete = true;

function dataLocale(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function giorni(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return dataLocale(d);
}

const GIORNI_SOLLECITO = 10;
const VALORI_DOVE = ['Buca delle lettere', 'Sotto la vetrina', 'Consegna a mano'];

const attivitaDemo = [
  { id: 'demo1', nome: '[DEMO] Bar finto 1',     via: 'Corso Martiri', civico: '1', lat: 44.5961, lng: 11.0475, consegnata: false },
  { id: 'demo2', nome: '[DEMO] Negozio finto 2', via: 'Corso Martiri', civico: '2', lat: 44.5957, lng: 11.0492, consegnata: true, dataConsegna: giorni(-3), dove: 'Buca delle lettere', dataSollecito: giorni(7) },
  { id: 'demo3', nome: '[DEMO] Negozio finto 3', via: 'Via finta',     civico: '3', lat: 44.5951, lng: 11.0481, consegnata: true, dataConsegna: giorni(-12), dove: 'Sotto la vetrina', dataSollecito: giorni(-2) },
  { id: 'demo4', nome: '[DEMO] Bar finto 4',     via: 'Via finta',     civico: '4', lat: 44.5966, lng: 11.0501, consegnata: false },
  { id: 'demo5', nome: '[DEMO] Studio finto 5',  via: 'Via finta',     civico: '5', lat: 44.5947, lng: 11.0469, consegnata: true, dataConsegna: giorni(-15), dove: 'Consegna a mano', dataSollecito: giorni(-5), esito: 'Interessato' },
  { id: 'demo6', nome: '[DEMO] Laboratorio finto 6', via: 'Via finta', civico: '6', lat: 44.5970, lng: 11.0482, consegnata: false, nonConsegnabile: 'Chiuso o inaccessibile' }
].map((a, i) => ({ categoria: '', dataConsegna: '', dove: '', nonConsegnabile: '', notaNonConsegna: '',
  dataSollecito: '', esito: '', note: '', riga: i + 2, ...a }));

/** Registro delle richieste arrivate al "foglio finto", utile per le prove. */
window.demoRichieste = [];

export async function chiamaDemo(azione, dati = {}) {
  await new Promise((r) => setTimeout(r, 300)); // simula la rete
  if (window.demoSenzaRete) return { ok: false, codice: 'rete', errore: 'Nessuna connessione (simulata).' };
  window.demoRichieste.push({ azione, dati: structuredClone(dati) });

  if (azione === 'ping') return { ok: true };
  if (azione === 'elenco') {
    return {
      ok: true,
      attivita: structuredClone(attivitaDemo),
      giorniSollecito: GIORNI_SOLLECITO,
      valoriDove: VALORI_DOVE,
      valoriNonConsegnabile: ['Nessuna buca né vetrina', 'Chiuso o inaccessibile', 'Altro'],
      aggiornatoAlle: new Date().toISOString()
    };
  }
  if (azione === 'aggiorna') {
    const a = attivitaDemo.find((x) => x.id === dati.id);
    if (!a) return { ok: false, codice: 'nontrovata', errore: 'Attività non trovata.' };
    Object.assign(a, dati.campi);
    if ('dataConsegna' in dati.campi) {
      const d = dati.campi.dataConsegna;
      if (d) {
        const [y, m, g] = d.split('-').map(Number);
        a.dataSollecito = dataLocale(new Date(y, m - 1, g + GIORNI_SOLLECITO, 12));
      } else {
        a.dataSollecito = '';
      }
    }
    return { ok: true, attivita: structuredClone(a) };
  }
  if (azione === 'nuova') {
    let a = attivitaDemo.find((x) => x.id === dati.attivita.id);
    if (!a) {
      a = { categoria: '', consegnata: false, dataConsegna: '', dove: '', dataSollecito: '', esito: '', note: '',
        riga: attivitaDemo.length + 2, ...dati.attivita };
      attivitaDemo.push(a);
    }
    return { ok: true, attivita: structuredClone(a) };
  }
  return { ok: false, codice: 'azione', errore: 'Azione sconosciuta: ' + azione };
}

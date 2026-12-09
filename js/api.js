// Comunicazione con lo script Google collegato al foglio.
import { CONFIG } from './config.js';
import { leggi } from './archivio.js';
import { chiamaDemo, modoDemo } from './demo.js';

export class ErroreApi extends Error {
  constructor(messaggio, codice) {
    super(messaggio);
    this.codice = codice; // 'password', 'rete', 'nontrovata', 'dati', 'config', ...
  }
}

/** Manda una richiesta allo script e restituisce la risposta. Lancia ErroreApi se qualcosa va storto. */
export async function chiama(azione, dati = {}, password = leggi('password')) {
  if (modoDemo()) return chiamaDemo(azione, dati);
  if (!CONFIG.scriptUrl) throw new ErroreApi('Manca l\'indirizzo dello script in config.js.', 'config');

  let risposta;
  try {
    risposta = await fetch(CONFIG.scriptUrl, {
      method: 'POST',
      // text/plain evita controlli extra del browser che lo script Google non gestisce
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...dati, azione, password }),
      redirect: 'follow'
    });
  } catch {
    throw new ErroreApi('Nessuna connessione.', 'rete');
  }
  if (!risposta.ok) throw new ErroreApi('Il server ha risposto con errore ' + risposta.status + '.', 'rete');

  let json;
  try {
    json = await risposta.json();
  } catch {
    throw new ErroreApi('Risposta non valida dallo script.', 'rete');
  }
  if (!json.ok) throw new ErroreApi(json.errore || 'Errore sconosciuto.', json.codice || 'errore');
  return json;
}

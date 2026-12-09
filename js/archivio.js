// Piccolo archivio sul telefono (localStorage): password, ultima copia dei dati, coda dei salvataggi.
import { CONFIG } from './config.js';

// In modalità demo i dati stanno in uno spazio separato, così non si mescolano mai con quelli veri.
const demo = new URLSearchParams(location.search).has('demo');
const chiave = (nome) => CONFIG.prefissoArchivio + (demo ? 'demo:' : '') + nome;

export function leggi(nome, predefinito = null) {
  try {
    const t = localStorage.getItem(chiave(nome));
    return t === null ? predefinito : JSON.parse(t);
  } catch {
    return predefinito;
  }
}

export function scrivi(nome, valore) {
  localStorage.setItem(chiave(nome), JSON.stringify(valore));
}

export function cancella(nome) {
  localStorage.removeItem(chiave(nome));
}

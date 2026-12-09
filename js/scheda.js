// La scheda in basso con i dettagli di un'attività.
import { STATI } from './campagne/lettere.js';

const scheda = document.getElementById('scheda');
const contenuto = document.getElementById('scheda-contenuto');

export function apriScheda(a, stato) {
  contenuto.replaceChildren();
  contenuto.append(
    el('h2', 'scheda-nome', a.nome),
    el('p', 'scheda-indirizzo', [a.via, a.civico].filter(Boolean).join(' ') || 'Indirizzo non indicato')
  );
  if (a.categoria) contenuto.append(el('p', 'scheda-categoria', a.categoria));

  const etichetta = el('p', 'scheda-stato');
  const pallino = el('span', 'pallino');
  pallino.style.background = STATI[stato].colore;
  etichetta.append(pallino, document.createTextNode(STATI[stato].etichetta));
  contenuto.append(etichetta);

  const righe = [
    ['Consegnata il', dataItaliana(a.dataConsegna)],
    ['Lasciata', a.dove],
    ['Sollecito dal', dataItaliana(a.dataSollecito)],
    ['Esito', a.esito],
    ['Note', a.note]
  ].filter(([, v]) => v);
  if (righe.length) {
    const dl = el('dl', 'scheda-dettagli');
    for (const [k, v] of righe) dl.append(el('dt', '', k), el('dd', '', v));
    contenuto.append(dl);
  }
  scheda.hidden = false;
}

export function chiudiScheda() {
  scheda.hidden = true;
}

export function schedaAperta() {
  return !scheda.hidden;
}

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

/** "2026-12-09" -> "09/12/2026" */
export function dataItaliana(t) {
  if (!t) return '';
  const [a, m, g] = t.split('-');
  return g + '/' + m + '/' + a;
}

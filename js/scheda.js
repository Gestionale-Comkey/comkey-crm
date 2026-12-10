// La scheda in basso con i dettagli di un'attività e i pulsanti della campagna lettere.
import { STATI, MOTIVO_CON_NOTA } from './campagne/lettere.js';
import { dataItaliana, oggi } from './date.js';

const scheda = document.getElementById('scheda');
const contenuto = document.getElementById('scheda-contenuto');

/**
 * opzioni: {
 *   stato, inAttesa (bool), valoriDove, doveScelto, valoriNonConsegnabile,
 *   bozza: { motiviAperti, altroAperto, nota }   (stato della scelta del motivo, tenuto da app.js)
 *   alConsegna(dove), alAnnulla(), alCambioDove(dove),
 *   alApriMotivi(), alScegliAltro(), alNota(testo), alNonConsegnabile(motivo, nota), alAnnullaNonConsegnabile()
 * }
 */
export function apriScheda(a, o) {
  const scorrimento = scheda.hidden ? 0 : scheda.scrollTop;
  const notaAttiva = document.activeElement && document.activeElement.id === 'nota-non-consegna';

  contenuto.replaceChildren();
  contenuto.append(
    el('h2', 'scheda-nome', a.nome),
    el('p', 'scheda-indirizzo', [a.via, a.civico].filter(Boolean).join(' ') || 'Indirizzo non indicato')
  );
  const categoriaZona = [a.categoria, a.zona].filter(Boolean).join(' · ');
  if (categoriaZona) contenuto.append(el('p', 'scheda-categoria', categoriaZona));

  const etichetta = el('p', 'scheda-stato');
  const pallino = el('span', 'pallino');
  pallino.style.background = STATI[o.stato].colore;
  etichetta.append(pallino, document.createTextNode(STATI[o.stato].etichetta));
  if (o.inAttesa) etichetta.append(el('span', 'in-attesa-scheda', '⏳ da inviare al foglio'));
  contenuto.append(etichetta);

  if (a.consegnata) {
    contenuto.append(el('p', 'scheda-fatto',
      '✔ Consegnata ' + (a.dataConsegna === oggi() ? 'oggi' : 'il ' + dataItaliana(a.dataConsegna)) +
      (a.dove ? ' · ' + a.dove : '')));
    contenuto.append(bottone('bottone bottone-annulla', '↶  Annulla consegna', o.alAnnulla));
  } else if (a.nonConsegnabile) {
    contenuto.append(el('p', 'scheda-non-consegnabile',
      '⛔ Non consegnabile · ' + a.nonConsegnabile + (a.notaNonConsegna ? ' — ' + a.notaNonConsegna : '')));
    contenuto.append(bottone('bottone bottone-annulla', '↶  Annulla "non consegnabile"', o.alAnnullaNonConsegnabile));
    contenuto.append(el('p', 'scheda-domanda', 'Sei riuscito a consegnarla? Dove l\'hai lasciata?'));
    contenuto.append(scelteDove(o), bottone('bottone bottone-consegna', '✉  Lettera consegnata', () => o.alConsegna(o.doveScelto)));
  } else {
    contenuto.append(el('p', 'scheda-domanda', 'Dove l\'hai lasciata?'));
    contenuto.append(scelteDove(o), bottone('bottone bottone-consegna', '✉  Lettera consegnata', () => o.alConsegna(o.doveScelto)));

    if (!o.bozza.motiviAperti) {
      contenuto.append(bottone('bottone bottone-non-consegnabile', '⛔  Non consegnabile', o.alApriMotivi));
    } else {
      contenuto.append(pannelloMotivi(o));
    }
  }

  const righe = [
    ['Sollecito dal', dataItaliana(a.dataSollecito)],
    ['Esito', a.esito],
    ['Note', a.note]
  ].filter(([, v]) => v);
  if (righe.length) {
    const dl = el('dl', 'scheda-dettagli');
    for (const [k, v] of righe) dl.append(el('dt', '', k), el('dd', '', v));
    contenuto.append(dl);
  }
  // Dall'elenco: pulsante per vedere l'attività sulla mappa (solo se ha le coordinate).
  if (o.alVediMappa) contenuto.append(bottone('bottone bottone-secondario bottone-vedi-mappa', '🗺️  Vedi sulla mappa', o.alVediMappa));
  scheda.hidden = false;
  scheda.scrollTop = scorrimento;

  // Se stavi scrivendo la nota, il cursore resta dov'era anche quando la scheda si aggiorna.
  const nota = document.getElementById('nota-non-consegna');
  if (nota && (notaAttiva || o.bozza.altroAppenaAperto)) {
    nota.focus();
    nota.setSelectionRange(nota.value.length, nota.value.length);
    if (o.bozza.altroAppenaAperto) nota.scrollIntoView({ block: 'center' });
  }
}

function scelteDove(o) {
  const scelte = el('div', 'scelte-dove');
  scelte.setAttribute('role', 'radiogroup');
  scelte.setAttribute('aria-label', 'Dove l\'hai lasciata');
  for (const v of o.valoriDove) {
    const b = bottone('scelta' + (v === o.doveScelto ? ' scelta-attiva' : ''), v, () => o.alCambioDove(v));
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(v === o.doveScelto));
    scelte.append(b);
  }
  return scelte;
}

function pannelloMotivi(o) {
  const box = el('div', 'pannello-motivi');
  box.append(el('p', 'scheda-domanda', 'Perché non si può consegnare?'));
  for (const motivo of o.valoriNonConsegnabile) {
    if (motivo === MOTIVO_CON_NOTA) {
      box.append(bottone('motivo' + (o.bozza.altroAperto ? ' scelta-attiva' : ''), motivo + '…', o.alScegliAltro));
    } else {
      box.append(bottone('motivo', motivo, () => o.alNonConsegnabile(motivo, '')));
    }
  }
  if (o.bozza.altroAperto) {
    const area = document.createElement('textarea');
    area.id = 'nota-non-consegna';
    area.className = 'nota';
    area.rows = 2;
    area.maxLength = 500;
    area.placeholder = 'Scrivi il motivo';
    area.value = o.bozza.nota || '';
    area.addEventListener('input', () => {
      o.alNota(area.value);
      salva.disabled = !area.value.trim();
    });
    const salva = bottone('bottone bottone-salva-motivo', 'Salva come non consegnabile',
      () => o.alNonConsegnabile(MOTIVO_CON_NOTA, area.value.trim()));
    salva.disabled = !area.value.trim();
    box.append(area, salva);
  }
  return box;
}

export function chiudiScheda() {
  scheda.hidden = true;
}

// ---------- Modulo "Nuova attività" ----------

/** opzioni: { alSalva({ nome, via, civico }), alAnnulla() } */
export function apriNuova(o) {
  contenuto.replaceChildren();
  const modulo = document.createElement('form');
  modulo.className = 'modulo-nuova';
  modulo.noValidate = true;
  modulo.append(
    el('h2', 'scheda-nome', 'Nuova attività'),
    el('p', 'suggerimento', 'Il segnaposto blu si può trascinare, oppure tocca la mappa per spostarlo.')
  );

  const nome = campo(modulo, 'nuova-nome', 'Nome dell\'attività', { obbligatorio: true, invio: 'next' });
  const via = campo(modulo, 'nuova-via', 'Via', { invio: 'next' });
  const civico = campo(modulo, 'nuova-civico', 'Civico', { invio: 'done' });
  civico.classList.add('campo-corto');
  modulo.append(el('p', 'suggerimento', ''));
  modulo.lastChild.id = 'stato-indirizzo';

  const salva = el('button', 'bottone bottone-primario bottone-salva-nuova', 'Salva attività');
  salva.type = 'submit';
  salva.disabled = true;
  nome.addEventListener('input', () => { salva.disabled = !nome.value.trim(); });
  const annulla = el('button', 'bottone bottone-secondario', 'Annulla');
  annulla.type = 'button';
  annulla.addEventListener('click', o.alAnnulla);
  modulo.append(salva, annulla);

  modulo.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!nome.value.trim()) { nome.focus(); return; }
    o.alSalva({ nome: nome.value.trim(), via: via.value.trim(), civico: civico.value.trim() });
  });

  contenuto.append(modulo);
  scheda.hidden = false;
  scheda.scrollTop = 0;
  nome.focus();
}

/** Scrive l'indirizzo suggerito, ma solo nei campi che non hai già toccato tu. */
export function riempiIndirizzo(suggerito, stato) {
  const avviso = document.getElementById('stato-indirizzo');
  if (avviso) avviso.textContent = stato || '';
  if (!suggerito) return;
  for (const [id, valore] of [['nuova-via', suggerito.via], ['nuova-civico', suggerito.civico]]) {
    const input = document.getElementById(id);
    if (input && !input.dataset.toccato) input.value = valore;
  }
}

function campo(modulo, id, etichetta, { obbligatorio = false, invio = 'next' } = {}) {
  const label = el('label', 'etichetta-campo', etichetta + (obbligatorio ? ' *' : ''));
  label.htmlFor = id;
  const input = document.createElement('input');
  input.id = id;
  input.type = 'text';
  input.className = 'campo';
  input.autocomplete = 'off';
  input.enterKeyHint = invio;
  input.addEventListener('input', () => { input.dataset.toccato = '1'; });
  modulo.append(label, input);
  return input;
}

function bottone(classe, testo, alClic) {
  const b = el('button', classe, testo);
  b.type = 'button';
  b.addEventListener('click', alClic);
  return b;
}

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

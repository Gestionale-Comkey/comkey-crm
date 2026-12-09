// Avvio dell'app: accesso con password, caricamento dei dati, mappa, consegne.
import { chiama } from './api.js';
import { leggi, scrivi, cancella } from './archivio.js';
import { modoDemo } from './demo.js';
import { oggi, dataItaliana } from './date.js';
import { STATI, statoLettera } from './campagne/lettere.js';
import * as dati from './dati.js';
import * as coda from './coda.js';
import { creaMappa, disegnaPin, evidenzia } from './mappa.js';
import { apriScheda, chiudiScheda } from './scheda.js';

const $ = (id) => document.getElementById(id);

let selezionata = null;     // id dell'attività aperta nella scheda
let caricamento = false;
let salvataggiRiusciti = 0; // serve a capire se un elenco è arrivato "vecchio"
let mappaPronta = false;
let codaAvviata = false;

const statoDi = (a) => statoLettera(a, oggi());

// ---------- Accesso ----------
function mostraAccesso(messaggio = '') {
  $('app').hidden = true;
  $('accesso').hidden = false;
  $('accesso-messaggio').textContent = messaggio;
  $('campo-password').value = '';
  $('campo-password').focus();
}

$('modulo-accesso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = $('campo-password').value;
  const bottone = $('modulo-accesso').querySelector('button');
  bottone.disabled = true;
  $('accesso-messaggio').textContent = 'Controllo…';
  try {
    await chiama('ping', {}, password);
    scrivi('password', password);
    $('accesso-messaggio').textContent = '';
    avviaApp();
  } catch (err) {
    $('accesso-messaggio').textContent =
      err.codice === 'password' ? 'Password sbagliata.' :
      err.codice === 'rete' ? 'Nessuna connessione. Riprova quando hai campo.' :
      err.message;
  } finally {
    bottone.disabled = false;
  }
});

function passwordNonValida() {
  cancella('password');
  mostraAccesso('La password è cambiata: inseriscila di nuovo. Le consegne non ancora inviate restano salvate.');
}

// ---------- Avvio ----------
function avviaApp() {
  $('accesso').hidden = true;
  $('app').hidden = false;
  if (!mappaPronta) {
    creaMappa($('mappa'), { alToccoVuoto: chiudi });
    mappaPronta = true;
  }
  // Prima mostra subito l'ultima copia salvata sul telefono, poi aggiorna dal foglio.
  dati.caricaCopiaLocale(coda.inAttesa());
  ricarica();
  if (!codaAvviata) {
    codaAvviata = true;
    coda.avviaCoda({
      alSuccesso(op, risposta) {
        salvataggiRiusciti++;
        if (risposta.attivita) dati.daServer(risposta.attivita, coda.inAttesa());
      },
      alErrore(op, err) {
        mostraAvviso('Un salvataggio è stato rifiutato dal foglio: ' + err.message + ' Ricarico i dati.');
        ricarica();
      },
      alPassword: passwordNonValida,
      alCambio: mostraInAttesa
    });
  } else {
    coda.elabora();
  }
}

async function ricarica() {
  if (caricamento) return;
  caricamento = true;
  $('bottone-aggiorna').classList.add('gira');
  let ripeti = false;
  try {
    const riuscitiPrima = salvataggiRiusciti;
    const r = await chiama('elenco');
    if (salvataggiRiusciti !== riuscitiPrima) {
      ripeti = true; // nel frattempo è arrivato un salvataggio: questo elenco potrebbe non contenerlo
    } else {
      mostraAvviso('');
      dati.daElencoServer(r, coda.inAttesa());
    }
  } catch (err) {
    if (err.codice === 'password') passwordNonValida();
    else if (err.codice === 'rete') mostraAvviso('Senza connessione: vedi i dati dell\'ultimo aggiornamento.');
    else mostraAvviso('Errore: ' + err.message);
  } finally {
    caricamento = false;
    $('bottone-aggiorna').classList.remove('gira');
  }
  if (ripeti) ricarica();
}

// ---------- Disegno ----------
dati.alCambio(ridisegna);

function ridisegna() {
  const tutte = dati.elenco();
  disegnaPin(tutte, (a) => STATI[statoDi(a)].colore, apri);
  evidenzia(selezionata);
  aggiornaContatori(tutte);
  if (selezionata) {
    if (dati.trova(selezionata)) mostraScheda(selezionata);
    else chiudi();
  }
}

function aggiornaContatori(tutte) {
  const conteggio = {};
  for (const chiave of Object.keys(STATI)) conteggio[chiave] = 0;
  for (const a of tutte) conteggio[statoDi(a)]++;
  const box = $('contatori');
  box.replaceChildren();
  for (const chiave of Object.keys(STATI)) {
    if (chiave === 'nonconsegnabile' && !conteggio[chiave]) continue; // compare solo se ce ne sono
    const voce = document.createElement('span');
    voce.className = 'contatore';
    const pallino = document.createElement('span');
    pallino.className = 'pallino';
    pallino.style.background = STATI[chiave].colore;
    voce.append(pallino, document.createTextNode(conteggio[chiave] + ' ' + STATI[chiave].plurale));
    box.append(voce);
  }
  const senzaCoordinate = tutte.filter((a) => typeof a.lat !== 'number' || typeof a.lng !== 'number').length;
  if (senzaCoordinate && $('avviso').hidden) {
    mostraAvviso(senzaCoordinate + (senzaCoordinate === 1 ? ' attività non ha' : ' attività non hanno') +
      ' le coordinate e non compare sulla mappa.', true);
  }
}

function mostraInAttesa(numero) {
  const b = $('in-attesa');
  b.hidden = numero === 0;
  b.textContent = '⏳ ' + numero + ' da inviare';
  if (numero === 0 && $('avviso').textContent.startsWith('Senza connessione')) mostraAvviso('');
  if (selezionata) mostraScheda(selezionata);
}

function mostraAvviso(testo, morbido = false) {
  const box = $('avviso');
  box.textContent = testo;
  box.hidden = !testo;
  box.classList.toggle('avviso-morbido', morbido);
}

// ---------- Scheda e consegne ----------
// Scelta del motivo "non consegnabile" in corso (resta anche se la scheda si ridisegna).
let bozza = nuovaBozza();
function nuovaBozza() {
  return { motiviAperti: false, altroAperto: false, altroAppenaAperto: false, nota: '' };
}

function apri(id) {
  if (!dati.trova(id)) return;
  if (id !== selezionata) bozza = nuovaBozza();
  selezionata = id;
  evidenzia(id);
  mostraScheda(id);
}

function chiudi() {
  selezionata = null;
  bozza = nuovaBozza();
  evidenzia(null);
  chiudiScheda();
}

function mostraScheda(id) {
  const a = dati.trova(id);
  const valori = dati.valoriDove();
  let dove = leggi('ultimoDove');
  if (!valori.includes(dove)) dove = valori[0];
  apriScheda(a, {
    stato: statoDi(a),
    inAttesa: coda.inAttesa().some((op) => op.dati.id === id),
    valoriDove: valori,
    doveScelto: dove,
    valoriNonConsegnabile: dati.valoriNonConsegnabile(),
    bozza,
    alCambioDove(v) {
      scrivi('ultimoDove', v);
      mostraScheda(id);
    },
    alConsegna(v) {
      // Consegnare toglie anche un eventuale "non consegnabile".
      salva(id, { consegnata: true, dataConsegna: oggi(), dove: v, nonConsegnabile: '', notaNonConsegna: '' });
      if (navigator.vibrate) navigator.vibrate(40);
    },
    alAnnulla() {
      if (a.dataConsegna && a.dataConsegna !== oggi() &&
          !confirm('Annullare la consegna del ' + dataItaliana(a.dataConsegna) + '?')) return;
      salva(id, { consegnata: false, dataConsegna: '', dove: '' });
    },
    alApriMotivi() {
      bozza.motiviAperti = true;
      mostraScheda(id);
    },
    alScegliAltro() {
      bozza.altroAperto = true;
      bozza.altroAppenaAperto = true;
      mostraScheda(id);
      bozza.altroAppenaAperto = false;
    },
    alNota(testo) {
      bozza.nota = testo;
    },
    alNonConsegnabile(motivo, nota) {
      bozza = nuovaBozza();
      salva(id, { nonConsegnabile: motivo, notaNonConsegna: nota, consegnata: false, dataConsegna: '', dove: '' });
      if (navigator.vibrate) navigator.vibrate(40);
    },
    alAnnullaNonConsegnabile() {
      salva(id, { nonConsegnabile: '', notaNonConsegna: '' });
    }
  });
}

function salva(id, campi) {
  const op = coda.aggiungi('aggiorna', { id, campi });
  dati.modificaLocale(op); // si vede subito, anche senza campo
}

// ---------- Pulsanti e eventi ----------
$('scheda-chiudi').addEventListener('click', chiudi);
$('bottone-aggiorna').addEventListener('click', () => {
  coda.elabora();
  ricarica();
});
$('in-attesa').addEventListener('click', () => coda.elabora());

// Quando riapri l'app dopo un po': invia ciò che è in coda e ricarica i dati.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('app').hidden) {
    coda.elabora();
    ricarica();
  }
});

// ---------- Partenza ----------
if (modoDemo() || leggi('password')) avviaApp();
else mostraAccesso();

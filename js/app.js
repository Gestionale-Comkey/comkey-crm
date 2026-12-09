// Avvio dell'app: accesso con password, caricamento dei dati, mappa.
import { chiama } from './api.js';
import { leggi, scrivi, cancella } from './archivio.js';
import { modoDemo } from './demo.js';
import { STATI, statoLettera } from './campagne/lettere.js';
import { creaMappa, disegnaPin, evidenzia } from './mappa.js';
import { apriScheda, chiudiScheda } from './scheda.js';

const $ = (id) => document.getElementById(id);

const stato = {
  attivita: [],
  selezionata: null, // id dell'attività aperta nella scheda
  caricamento: false
};

// ---------- Date ----------
/** Data di oggi sul telefono, come "AAAA-MM-GG". */
export function oggi() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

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
  const bottone = e.submitter || $('modulo-accesso').querySelector('button');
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

// ---------- App ----------
let mappaPronta = false;

function avviaApp() {
  $('accesso').hidden = true;
  $('app').hidden = false;
  if (!mappaPronta) {
    creaMappa($('mappa'), { alToccoVuoto: chiudi });
    mappaPronta = true;
  }
  // Prima mostra subito l'ultima copia salvata sul telefono, poi aggiorna dal foglio.
  const copia = modoDemo() ? null : leggi('attivita');
  if (copia) {
    stato.attivita = copia;
    ridisegna();
  }
  ricarica();
}

async function ricarica() {
  if (stato.caricamento) return;
  stato.caricamento = true;
  $('bottone-aggiorna').classList.add('gira');
  try {
    const r = await chiama('elenco');
    stato.attivita = r.attivita;
    if (!modoDemo()) scrivi('attivita', r.attivita);
    mostraAvviso('');
    ridisegna();
  } catch (err) {
    if (err.codice === 'password') {
      cancella('password');
      mostraAccesso('La password è cambiata: inseriscila di nuovo.');
    } else if (err.codice === 'rete') {
      mostraAvviso('Senza connessione: vedi i dati dell\'ultimo aggiornamento.');
    } else {
      mostraAvviso('Errore: ' + err.message);
    }
  } finally {
    stato.caricamento = false;
    $('bottone-aggiorna').classList.remove('gira');
  }
}

function ridisegna() {
  disegnaPin(stato.attivita, (a) => STATI[statoDi(a)].colore, apri);
  evidenzia(stato.selezionata);
  aggiornaContatori();
  if (stato.selezionata) {
    const a = trova(stato.selezionata);
    if (a) apriScheda(a, statoDi(a)); else chiudi();
  }
}

function aggiornaContatori() {
  const conteggio = { dafare: 0, consegnata: 0, sollecito: 0 };
  for (const a of stato.attivita) conteggio[statoDi(a)]++;
  const box = $('contatori');
  box.replaceChildren();
  for (const chiave of Object.keys(STATI)) {
    const voce = document.createElement('span');
    voce.className = 'contatore';
    const pallino = document.createElement('span');
    pallino.className = 'pallino';
    pallino.style.background = STATI[chiave].colore;
    voce.append(pallino, document.createTextNode(conteggio[chiave] + ' ' + STATI[chiave].plurale));
    box.append(voce);
  }
  const senzaCoordinate = stato.attivita.filter((a) => typeof a.lat !== 'number' || typeof a.lng !== 'number').length;
  if (senzaCoordinate) {
    mostraAvviso(senzaCoordinate + (senzaCoordinate === 1 ? ' attività non ha' : ' attività non hanno') +
      ' le coordinate e non compare sulla mappa.', true);
  }
}

function trova(id) {
  return stato.attivita.find((a) => a.id === id);
}

function apri(id) {
  const a = trova(id);
  if (!a) return;
  stato.selezionata = id;
  evidenzia(id);
  apriScheda(a, statoDi(a));
}

function chiudi() {
  stato.selezionata = null;
  evidenzia(null);
  chiudiScheda();
}

function mostraAvviso(testo, morbido = false) {
  const box = $('avviso');
  box.textContent = testo;
  box.hidden = !testo;
  box.classList.toggle('avviso-morbido', morbido);
}

$('scheda-chiudi').addEventListener('click', chiudi);
$('bottone-aggiorna').addEventListener('click', ricarica);

// Quando riapri l'app dopo un po', ricarica i dati (e ricalcola i colori con la data di oggi).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('app').hidden) ricarica();
});

// ---------- Partenza ----------
if (modoDemo() || leggi('password')) avviaApp();
else mostraAccesso();

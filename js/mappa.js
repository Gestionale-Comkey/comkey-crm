// La mappa (Leaflet + OpenStreetMap): pin delle attività, la mia posizione, il segnaposto per una nuova attività.
import { CONFIG } from './config.js';
import { leggi, scrivi } from './archivio.js';

let mappa;
let livelloPin;
const pinPerId = new Map();
let idEvidenziato = null;
let ultimaPressioneLunga = 0;

/**
 * Crea la mappa.
 * alToccoVuoto(): tocco sulla mappa fuori dai pin.
 * alPressioneLunga(lat, lng): dito tenuto premuto sulla mappa (o clic destro sul computer).
 */
export function creaMappa(elemento, { alToccoVuoto, alPressioneLunga }) {
  const vista = leggi('vistaMappa');
  // Su Android Chrome la pressione lunga genera già da sola l'evento "contextmenu".
  mappa = L.map(elemento, { zoomControl: false })
    .setView(vista ? vista.centro : CONFIG.centroMappa, vista ? vista.zoom : CONFIG.zoomIniziale);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mappa);

  livelloPin = L.layerGroup().addTo(mappa);

  // Ricorda dove stavi guardando, così alla prossima apertura riparti da lì.
  mappa.on('moveend', () => {
    const c = mappa.getCenter();
    scrivi('vistaMappa', { centro: [c.lat, c.lng], zoom: mappa.getZoom() });
  });
  mappa.on('click', (e) => {
    // Alcuni telefoni, dopo la pressione lunga, mandano anche un tocco normale: lo ignoro.
    if (Date.now() - ultimaPressioneLunga < 800) return;
    alToccoVuoto(e.latlng.lat, e.latlng.lng);
  });
  mappa.on('contextmenu', (e) => {
    if (Date.now() - ultimaPressioneLunga < 800) return; // evita il doppio evento
    ultimaPressioneLunga = Date.now();
    alPressioneLunga(e.latlng.lat, e.latlng.lng);
  });
  return mappa;
}

/**
 * Disegna un pin per ogni attività con coordinate.
 * coloreDi(attivita) -> colore del pin; alTocco(id) quando si tocca un pin.
 */
export function disegnaPin(attivita, coloreDi, alTocco) {
  livelloPin.clearLayers();
  pinPerId.clear();
  for (const a of attivita) {
    if (typeof a.lat !== 'number' || typeof a.lng !== 'number') continue;
    const pin = L.marker([a.lat, a.lng], {
      icon: L.divIcon({
        className: 'pin' + (a.id === idEvidenziato ? ' pin-evidenziato' : ''),
        html: '<span class="pin-punto" style="background:' + coloreDi(a) + '"></span>',
        iconSize: [44, 44], // area di tocco grande, il pallino dentro è più piccolo
        iconAnchor: [22, 22]
      }),
      title: a.nome,
      alt: a.nome
    });
    pin.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      alTocco(a.id);
    });
    pin.addTo(livelloPin);
    pinPerId.set(a.id, pin);
  }
}

/** Evidenzia il pin dell'attività aperta (null = nessuno). */
export function evidenzia(id) {
  idEvidenziato = id;
  for (const [pid, pin] of pinPerId) {
    const el = pin.getElement();
    if (el) el.classList.toggle('pin-evidenziato', pid === id);
  }
}

/** Centra la mappa su un punto, avvicinandosi se si è troppo lontani. */
/** Centra la mappa sul punto; con spazioCopertoSotto lo tiene nella parte visibile sopra la scheda. */
export function centraSu(lat, lng, zoomMinimo = 17, spazioCopertoSotto = 0) {
  const zoom = Math.max(mappa.getZoom(), zoomMinimo);
  const punto = mappa.project([lat, lng], zoom).add([0, spazioCopertoSotto / 2]);
  mappa.setView(mappa.unproject(punto, zoom), zoom);
}

// ---------- La mia posizione (pallino blu con cerchio di precisione) ----------
let pallinoPosizione = null;
let cerchioPrecisione = null;

export function mostraPosizione(lat, lng, precisioneMetri) {
  if (!pallinoPosizione) {
    cerchioPrecisione = L.circle([lat, lng], {
      radius: precisioneMetri, color: '#1a73e8', weight: 1, fillColor: '#1a73e8', fillOpacity: 0.12, interactive: false
    }).addTo(mappa);
    pallinoPosizione = L.circleMarker([lat, lng], {
      radius: 9, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1, interactive: false
    }).addTo(mappa);
  } else {
    pallinoPosizione.setLatLng([lat, lng]);
    cerchioPrecisione.setLatLng([lat, lng]).setRadius(precisioneMetri);
  }
}

// ---------- Segnaposto della nuova attività (si può trascinare per correggere) ----------
let segnaposto = null;

/**
 * Mette il segnaposto blu. Con spazioCopertoSotto > 0 sposta la mappa in modo che il segnaposto
 * stia al centro della parte ancora visibile (sopra la scheda).
 */
export function mettiSegnaposto(lat, lng, alSpostamento, spazioCopertoSotto = 0) {
  togliSegnaposto();
  segnaposto = L.marker([lat, lng], {
    draggable: true,
    autoPan: true,
    icon: L.divIcon({ className: 'segnaposto', html: '<span class="segnaposto-punta"></span>', iconSize: [44, 56], iconAnchor: [22, 56] }),
    title: 'Nuova attività: trascinami per spostarmi'
  }).addTo(mappa);
  segnaposto.on('dragend', () => {
    const p = segnaposto.getLatLng();
    alSpostamento(p.lat, p.lng);
  });
  if (spazioCopertoSotto > 0) {
    const punto = mappa.project([lat, lng]).add([0, spazioCopertoSotto / 2]);
    mappa.panTo(mappa.unproject(punto));
  }
}

export function togliSegnaposto() {
  if (segnaposto) segnaposto.remove();
  segnaposto = null;
}

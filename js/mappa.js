// La mappa (Leaflet + OpenStreetMap) e i pin delle attività.
import { CONFIG } from './config.js';
import { leggi, scrivi } from './archivio.js';

let mappa;
let livelloPin;
const pinPerId = new Map();
let idEvidenziato = null;

/** Crea la mappa. alToccoVuoto: chiamata quando si tocca la mappa fuori dai pin. */
export function creaMappa(elemento, { alToccoVuoto }) {
  const vista = leggi('vistaMappa');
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
  mappa.on('click', () => alToccoVuoto());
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

export function centraSu(lat, lng) {
  mappa.panTo([lat, lng]);
}

// Impostazioni dell'app. È l'unico file da toccare per cambiare collegamento o zona.

export const CONFIG = {
  // Indirizzo dell'app web dello script Google (finisce con /exec).
  // Da solo non dà accesso a niente: serve anche la password.
  scriptUrl: 'https://script.google.com/macros/s/AKfycbwYzqvF_EEvb1cpRJZ_u5xyyLDY1xYDPdjhVJan_Pew7X8ANa_EmHocw7RsT-fbHcCNEQ/exec',

  // Dove si apre la mappa la prima volta: centro storico di Castelfranco Emilia.
  centroMappa: [44.5958, 11.0487],
  zoomIniziale: 17,

  // Prefisso dei dati salvati sul telefono (per non mescolarli con altre app).
  prefissoArchivio: 'comkey-crm:'
};

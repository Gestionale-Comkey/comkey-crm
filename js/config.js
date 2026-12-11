// Impostazioni dell'app. È l'unico file da toccare per cambiare collegamento o zona.

export const CONFIG = {
  // false = usa i dati veri del foglio Google. (Con ?demo nell'indirizzo si provano dati finti, salvati a parte.)
  soloDemo: false,

  // Indirizzo dell'app web dello script Google (finisce con /exec).
  // Da solo non dà accesso a niente: serve anche la password.
  scriptUrl: 'https://script.google.com/macros/s/AKfycbwYzqvF_EEvb1cpRJZ_u5xyyLDY1xYDPdjhVJan_Pew7X8ANa_EmHocw7RsT-fbHcCNEQ/exec',

  // Dove si apre la mappa la prima volta: centro storico di Castelfranco Emilia.
  centroMappa: [44.5958, 11.0487],
  zoomIniziale: 17,

  // Prefisso dei dati salvati sul telefono: lo stesso di prima, così restano password, coda e copia locale.
  prefissoArchivio: 'comkey-crm:'
};
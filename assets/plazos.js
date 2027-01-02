// La web se genera unas pocas veces al día: «Finaliza hoy» o «Quedan 2 días» se quedan anticuados entre
// una publicación y la siguiente. Al abrir la página se recalculan con la hora de Madrid, la del plazo.
// Se carga antes que filtros.js, que ordena y filtra con los datos de cada tarjeta.
// Sin JavaScript queda lo que se escribió al generar la página, siempre con la fecha completa.
(function (global) {
  "use strict";

  // Los mismos que URGENT_DAYS y SOON_DAYS (empleo/site.py); lo comprueba tests/test_site.py.
  var URGENTE = 3;
  var PRONTO = 7;

  // «2026-12-26T11:21:36» en Madrid: se compara como texto con data-cierre.
  function enMadrid(fecha) {
    var p = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).formatToParts(fecha).forEach(function (x) { p[x.type] = x.value; });
    return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute + ":" + p.second;
  }

  // Días de calendario que faltan; -1 si el plazo ya ha vencido, aunque sea hoy a una hora ya pasada.
  function faltan(cierre, ahora) {
    if (cierre <= ahora) return -1;
    return Math.round((Date.parse(cierre.slice(0, 10)) - Date.parse(ahora.slice(0, 10))) / 86400000);
  }

  function aviso(dias) {
    if (dias < 0) return "Plazo finalizado.";
    if (dias === 0) return "Finaliza hoy.";
    if (dias === 1) return "Finaliza mañana.";
    return dias <= URGENTE ? "Quedan " + dias + " días." : "";
  }

  function iniciar(doc) {
    var ahora = enMadrid(new Date());
    Array.prototype.forEach.call(doc.querySelectorAll("[data-cierre]"), function (el) {
      var dias = faltan(el.dataset.cierre, ahora);
      var texto = aviso(dias);
      el.textContent = texto;
      el.hidden = !texto;
      var tarjeta = el.closest("li[data-plazo]");
      if (!tarjeta) return;
      tarjeta.dataset.pronto = dias >= 0 && dias <= PRONTO ? "1" : "0";
      if (dias < 0) tarjeta.dataset.plazo = "9999";  // por plazo, al final: con las que no lo tienen
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { enMadrid: enMadrid, faltan: faltan, aviso: aviso, URGENTE: URGENTE, PRONTO: PRONTO };
  } else {
    iniciar(global.document);
  }
})(typeof window !== "undefined" ? window : globalThis);

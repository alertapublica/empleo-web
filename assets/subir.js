// Botón flotante «Arriba»: aparece al bajar más de una pantalla y media. Sin JavaScript no se muestra
// y queda el enlace «Volver arriba» del pie.
(function () {
  "use strict";
  var boton = document.getElementById("subir-flotante");
  if (!boton) return;
  var pendiente = false;
  function actualizar() {
    pendiente = false;
    boton.hidden = window.scrollY < window.innerHeight * 1.5;
  }
  window.addEventListener("scroll", function () {
    if (!pendiente) {
      pendiente = true;
      window.requestAnimationFrame(actualizar);
    }
  }, { passive: true });
  actualizar();
})();
// Ficha: «Volver al listado» conserva la búsqueda y los filtros (van en la dirección del listado) si se ha
// llegado desde él. Si no, y sin JavaScript, lleva al listado entero.
(function () {
  "use strict";
  var enlace = document.querySelector("#volver a");
  if (!enlace || !document.referrer) return;
  var desde = new URL(document.referrer);
  if (desde.origin === location.origin && desde.pathname === enlace.pathname) enlace.href = desde.href;
})();

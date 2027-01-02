// Mejora progresiva: sin JavaScript la página sigue mostrando toda la lista.
// Sirve a las ofertas, a los anuncios de procesos y al histórico: cada formulario
// declara solo los campos que usa y el script se adapta a ellos. En la página de un organismo, solo busca.
(function () {
  "use strict";
  var form = document.getElementById("filtros");
  var list = document.getElementById("lista-ofertas");
  if (!form || !list) return;
  var status = document.getElementById("estado-filtros");
  var items = Array.prototype.slice.call(list.children);
  var initial = new URLSearchParams(location.search);
  // Filtros que la página admite pero no ofrece ahora, porque no serviría de nada (data-admite). Si la dirección
  // trae uno, se añade: sin él, saldrían todas las ofertas como si cumplieran la búsqueda.
  var ETIQUETAS = { teletrabajo: "Teletrabajo", situacion: "Situación", acceso: "Tipo de acceso",
                    sistema: "Sistema de selección", contrato: "Tipo de contrato" };
  var pedidos = (form.dataset.admite || "").split(" ").filter(function (n) { return n && initial.get(n) && !form[n]; });
  pedidos.forEach(function (n) {
    var campo = document.createElement("div");
    var etiqueta = document.createElement("label");
    var select = document.createElement("select");
    campo.className = "campo en-linea";
    etiqueta.htmlFor = select.id = select.name = n;
    etiqueta.textContent = ETIQUETAS[n];
    select.add(new Option("Sin filtrar", ""));
    campo.append(etiqueta, select);
    form.querySelector(".pastillas").appendChild(campo);
  });
  var selects = ["grupo", "comunidad", "organismo", "empresa", "area", "perfil", "tipo", "situacion", "proceso", "unidad", "acceso", "sistema", "contrato"].filter(function (n) { return form[n]; });
  if (pedidos.indexOf("teletrabajo") !== -1) selects.push("teletrabajo");
  // Campos con varios valores separados por espacios (una oferta puede tener dos áreas).
  var VARIOS = { area: true };
  // Casillas: nombre del campo y dato de la tarjeta que tiene que valer "1" («guardadas»: lo pone guardadas.js).
  var casillas = ["pronto", "teletrabajo", "guardadas"].filter(function (n) { return form[n] && form[n].type === "checkbox"; });
  // Panel de filtros plegado, que abre el botón «Filtros».
  var mas = document.getElementById("mas-filtros");
  var botonMas = document.getElementById("btn-filtros");
  var plegados = selects.filter(function (n) { return mas && mas.contains(form[n]); });
  var sinResultados = document.getElementById("sin-resultados");
  var ordenCampo = document.getElementById("orden-campo");
  var names = ["q"].concat(selects, form.orden ? ["orden"] : []);
  var uno = form.dataset.uno || "oferta encontrada";
  var varios = form.dataset.varios || "ofertas encontradas";
  var timer = null;
  var ordenado = "reciente"; // el orden en que está la lista: así llega del servidor
  var perdidas = []; // opciones añadidas para un filtro de la dirección que ya no existe

  function plain(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  // Por qué campo se ordena y en qué sentido. A igualdad, lo más reciente primero.
  var ORDEN = { reciente: ["publicada", -1], plazo: ["plazo", 1], empresa: ["empresa", 1] };
  function comparar(clave) {
    var campo = ORDEN[clave][0], sentido = ORDEN[clave][1];
    return function (a, b) {
      var r = sentido * a.dataset[campo].localeCompare(b.dataset[campo], "es");
      return r || b.dataset.publicada.localeCompare(a.dataset.publicada);
    };
  }

  // Una palabra puede estar solo en «comunicados anteriores», que van plegados: se abren para que se vea
  // por qué sale el proceso. Al vaciar o cambiar la búsqueda, cada uno vuelve a como estaba.
  var plegables = Array.prototype.slice.call(list.querySelectorAll("details.comunicados")).map(function (d) {
    return { details: d, item: d.closest("li"), previo: false, abierto: false };
  });
  var buscado = "";
  function revelar(words) {
    if (words.join(" ") === buscado) return;
    buscado = words.join(" ");
    plegables.forEach(function (x) {
      if (x.abierto) { x.details.open = x.previo; x.abierto = false; }
      if (!words.length) return;
      if (x.dentro === undefined) {
        // Lo que se ve de lo que se busca (data-texto): proceso, organismo y último comunicado, justo encima.
        x.dentro = plain(x.details.querySelector("ol").textContent);
        x.fuera = plain([
          x.item.querySelector("h2, h3").textContent,
          x.item.querySelector("p.dato").textContent.split(" · ")[0],
          x.details.previousElementSibling.querySelector("a").textContent
        ].join(" "));
      }
      if (words.some(function (w) { return x.fuera.indexOf(w) === -1 && x.dentro.indexOf(w) !== -1; })) {
        x.previo = x.details.open;
        x.details.open = x.abierto = true;
      }
    });
  }

  function hayFiltros() {
    return selects.some(function (n) { return form[n].value; }) || casillas.some(function (n) { return form[n].checked; });
  }

  // Sin resultados con palabras y filtros: la misma búsqueda sin los filtros.
  function soloPalabras() {
    selects.forEach(function (n) { form[n].value = ""; });
    casillas.forEach(function (n) {
      if (!form[n].checked) return;
      form[n].checked = false;
      form[n].dispatchEvent(new Event("change")); // guardadas.js repinta su nota
    });
    apply(true);
    irAResultados(); // el botón desaparece: el foco no se pierde
  }

  function irAResultados() {
    if (!status) return;
    status.focus({ preventScroll: true });
    status.scrollIntoView();
  }

  function sugerir(hayPalabras) {
    var texto = form.q.value.trim();
    var filtrado = hayFiltros();
    var procesos = form.dataset.procesos;
    var enlace = function (destino, etiqueta) {
      var a = document.createElement("a");
      a.href = destino + "?q=" + encodeURIComponent(texto);
      a.textContent = etiqueta;
      return a;
    };
    if (!hayPalabras) {
      sinResultados.textContent = "Ningún resultado coincide con estos filtros. Pruebe a quitar alguno.";
      return;
    }
    if (filtrado) {
      var boton = document.createElement("button");
      boton.type = "button";
      boton.className = "quitar";
      boton.textContent = "Buscar solo «" + texto + "», sin los filtros";
      boton.addEventListener("click", soloPalabras);
      sinResultados.append("Ningún resultado coincide con la búsqueda y los filtros. ", boton, ".");
    } else {
      sinResultados.append(procesos ? "Ninguna oferta abierta coincide con la búsqueda." : "Ningún resultado coincide con la búsqueda.");
    }
    if (!procesos) return;
    sinResultados.append(filtrado ? " También puede " : " ",
      enlace(procesos, (filtrado ? "buscar" : "Buscar") + " «" + texto + "» en los procesos selectivos"));
    if (form.dataset.otras) {
      sinResultados.append(" o ", enlace(form.dataset.otras, "en " + form.dataset.otrasTexto));
    }
    sinResultados.append(filtrado ? ", sin los filtros." : ".");
  }

  function apply(announce) {
    var words = plain(form.q.value).split(/\s+/).filter(Boolean);
    var marcadas = casillas.filter(function (n) { return form[n].checked; });
    var shown = 0;
    items.forEach(function (item) {
      var d = item.dataset;
      var match =
        words.every(function (word) { return d.texto.indexOf(word) !== -1; }) &&
        selects.every(function (n) {
          var v = form[n].value;
          return !v || (VARIOS[n] ? (d[n] || "").split(" ").indexOf(v) !== -1 : d[n] === v);
        }) &&
        marcadas.every(function (n) { return d[n] === "1"; });
      item.hidden = !match;
      if (match) shown += 1;
    });
    var activos = plegados.filter(function (n) { return form[n].value; }).length;
    // «Quitar filtros» solo aparece cuando hay algo que quitar.
    // En la portada va junto al recuento, fuera del formulario (atributo form): se busca en form.elements.
    var quitar = Array.prototype.filter.call(form.elements, function (el) { return el.type === "reset"; })[0];
    if (quitar) {
      quitar.hidden = !(words.length || hayFiltros());
    }
    var contador = document.getElementById("n-filtros");
    if (contador) contador.textContent = activos ? " (" + activos + (activos === 1 ? " activo)" : " activos)") : "";
    // Sin resultados, se propone la misma búsqueda entre los procesos selectivos y, si la página lo
    // declara (data-otras), en la otra lista de ofertas (portada o «Investigación»).
    if (sinResultados) {
      sinResultados.hidden = shown !== 0;
      sinResultados.textContent = "";
      if (shown === 0) sugerir(words.length > 0);
    }
    revelar(words);
    if (form.orden && ORDEN[form.orden.value] && form.orden.value !== ordenado) {
      ordenado = form.orden.value;
      items.slice().sort(comparar(ordenado)).forEach(function (item) { list.appendChild(item); });
    }
    perdidas = perdidas.filter(function (opcion) { return opcion.selected || opcion.remove(); });

    if (announce && status) {
      status.textContent = shown === 1
        ? "1 " + uno + "."
        : shown + " " + varios + ".";
    }
    escribirDireccion();
  }

  function escribirDireccion() {
    var params = new URLSearchParams();
    names.forEach(function (name) {
      if (form[name].value && !(name === "orden" && form.orden.value === "reciente")) {
        params.set(name, form[name].value);
      }
    });
    casillas.forEach(function (n) { if (form[n].checked) params.set(n, "1"); });
    var query = params.toString();
    history.replaceState(null, "", query ? "?" + query : location.pathname);
  }

  // ?organismo= de un organismo que se lee en la otra lista (portada o «Investigación»): allí, con la misma búsqueda.
  var pedido = initial.get("organismo");
  var aqui = form.organismo && Array.prototype.some.call(form.organismo.options, function (o) { return o.value === pedido; });
  if (pedido && !aqui && form.dataset.otras &&
      (form.dataset.organismosOtra || "").split(" ").indexOf(pedido) !== -1) {
    location.replace(form.dataset.otras + location.search);
    return;
  }
  names.forEach(function (name) {
    var valor = initial.get(name);
    if (!valor) return;
    var campo = form[name];
    campo.value = valor;
    if (name === "q" || campo.value === valor) return;
    if (name === "orden") { campo.selectedIndex = 0; return; }
    // Un marcador con un filtro que ya no está (la entidad se ha quedado sin ofertas): se conserva y la
    // lista sale vacía; sin él, saldrían las demás ofertas como si cumplieran la búsqueda.
    var opcion = new Option("Selección sin resultados ahora", valor, false, true);
    campo.add(opcion);
    perdidas.push(opcion);
  });
  casillas.forEach(function (n) { form[n].checked = initial.get(n) === "1"; });
  function abrirPanel(abierto) {
    mas.hidden = !abierto;
    botonMas.setAttribute("aria-expanded", String(abierto));
  }
  if (mas && botonMas) {
    botonMas.addEventListener("click", function () { abrirPanel(mas.hidden); });
    if (plegados.some(function (n) { return initial.has(n); })) abrirPanel(true);
  }
  // El orden va junto al recuento, fuera del formulario (atributo form): su cambio no llega al formulario.
  if (form.orden) form.orden.addEventListener("change", function () { apply(true); });
  if (ordenCampo) ordenCampo.hidden = false;
  form.hidden = false;
  apply(initial.toString() !== "");

  var ir = form.querySelector(".ir-resultados a");
  if (ir) ir.addEventListener("click", function (event) { event.preventDefault(); irAResultados(); });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearTimeout(timer);
    apply(true);
  });
  form.addEventListener("change", function () { apply(true); });
  form.q.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { apply(true); }, 500);
  });
  // Se puede abrir una ficha antes de que termine la espera: la dirección, de la que sale «Volver» en la
  // ficha (subir.js), tiene que llevar ya lo escrito.
  ["click", "auxclick"].forEach(function (tipo) { list.addEventListener(tipo, escribirDireccion); });
  form.addEventListener("reset", function () {
    // El botón se oculta al no quedar filtros: el foco pasa a la barra de búsqueda.
    setTimeout(function () { apply(true); form.q.focus(); }, 0);
  });
})();

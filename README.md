# Empleo Público Abierto: web y API

[![Datos: CC BY 4.0](https://img.shields.io/badge/datos-CC%20BY%204.0-lightgrey)](https://creativecommons.org/licenses/by/4.0/deed.es)

Portal independiente y **no oficial** que reúne las ofertas de empleo de empresas públicas, fundaciones, centros de investigación y universidades del sector público español, con avisos por RSS, Telegram y correo y una API JSON abierta.

**Web: <https://alertapublica.es/>**

Este repositorio publica la web y la API con GitHub Pages (rama `gh-pages`, que se sustituye entera en cada actualización) y recoge las incidencias del portal. El código que lee las webs oficiales no está aquí.

## Incidencias

[Abre una incidencia](https://github.com/alertapublica/empleo-web/issues/new/choose) para:

- **Proponer un organismo** que publique ofertas de empleo en su web.
- **Avisar de un error** en una oferta, un plazo o la propia web, con el enlace oficial.
- **Comunicar una barrera de accesibilidad.**

También se puede escribir al correo de contacto que figura en la web. Las vulnerabilidades, nunca en una incidencia pública: ver [SECURITY.md](SECURITY.md).

## Datos abiertos

La API JSON (`https://alertapublica.es/api/`) no necesita clave y admite CORS. Ficheros y campos: [Datos abiertos](https://alertapublica.es/datos/). Los datos elaborados se publican con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es); el texto de cada oferta es el de su organismo.

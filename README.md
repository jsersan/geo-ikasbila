# 🗺️ geo-ikasbila

**Mapa interactivo de centros educativos y ciclos formativos de Formación Profesional (FP) en Euskadi**, construido con [OpenLayers](https://openlayers.org/) y JavaScript.

> *Ikasbila* ("buscador de estudios") — localiza en un mapa los centros que imparten cada ciclo formativo y explora la oferta de FP del País Vasco.

<!--
  NOTA PARA EL AUTOR: las líneas marcadas con "VERIFICAR" son suposiciones
  razonables a partir de los nombres de archivos y deben comprobarse contra el
  código antes de publicar. Borra estos comentarios cuando estén revisadas.
-->

---

## 📑 Índice

- [Descripción](#-descripción)
- [Demo](#-demo)
- [Características](#-características)
- [Tecnologías](#-tecnologías)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Instalación y puesta en marcha](#-instalación-y-puesta-en-marcha)
- [Uso](#-uso)
- [Datos](#-datos)
- [Sistema de coordenadas](#-sistema-de-coordenadas)
- [Internacionalización (i18n)](#-internacionalización-i18n)
- [Estilos (SCSS/CSS)](#-estilos-scsscss)
- [Despliegue](#-despliegue)
- [Problemas conocidos y notas](#-problemas-conocidos-y-notas)
- [Hoja de ruta](#-hoja-de-ruta)
- [Contribuir](#-contribuir)
- [Licencia](#-licencia)
- [Autor](#-autor)
- [Agradecimientos](#-agradecimientos)

---

## 📖 Descripción

`geo-ikasbila` es una aplicación web estática que muestra sobre un mapa los **centros educativos** de Euskadi y los **ciclos formativos** que ofrece cada uno. Está pensada como herramienta de consulta para alumnado, familias y profesorado de FP que necesiten saber **dónde se imparte un determinado ciclo** y **qué ofertas existen en una zona concreta**.

No requiere backend ni proceso de compilación obligatorio: los datos viajan como ficheros JavaScript y el mapa se renderiza íntegramente en el navegador con OpenLayers.

## 🌐 Demo

<!-- VERIFICAR: confirma que esta URL corresponde a ESTE repositorio y no a otra versión del mapa (p. ej. la versión Angular). -->

- Versión publicada: <https://txemaserrano.com/angular/openlayer/euskadi/rutas/>

## ✨ Características

<!-- VERIFICAR cada punto contra app.js / index.html -->

- 📍 **Mapa interactivo** con los centros educativos de FP de Euskadi.
- 🎓 **Catálogo de ciclos formativos** asociado a cada centro.
- 🔎 **Filtrado** de centros por ciclo formativo.
- 🌍 **Interfaz multilingüe** gestionada desde `i18n.js`.
- 🧭 **Reproyección de coordenadas** mediante `proj4`, para trabajar con los sistemas de referencia habituales en la cartografía oficial.
- 📱 Diseño adaptable (estilos mantenidos en SCSS y compilados a CSS).
- ⚡ Aplicación 100 % cliente: se sirve como sitio estático.

## 🛠️ Tecnologías

| Tecnología | Uso |
|---|---|
| **HTML5** | Estructura de la página (`index.html`) |
| **JavaScript (ES6+)** | Lógica de la aplicación (`app.js`) |
| **[OpenLayers](https://openlayers.org/)** | Renderizado del mapa, capas y marcadores |
| **[proj4js](http://proj4js.org/)** | Transformación entre sistemas de coordenadas (`proj4.js`) |
| **SCSS / CSS** | Estilos (`scss/` → `css/`) |
| **JSON embebido en JS** | Datos de centros y ciclos |

## 📁 Estructura del proyecto

```text
geo-ikasbila/
├── Centros/                      # Recursos relacionados con los centros
├── css/                          # Hojas de estilo compiladas
├── images/                       # Iconos e imágenes de la interfaz
├── scss/                         # Código fuente de los estilos (SCSS)
├── app.js                        # Lógica principal: mapa, capas, filtros, eventos
├── centrosEducativos.json.js     # Datos de los centros educativos
├── ciclosFormativos.json.js      # Datos de los ciclos formativos
├── coordenadas                   # Datos/archivo de coordenadas de los centros
├── i18n.js                       # Textos y traducciones de la interfaz
├── index.html                    # Punto de entrada de la aplicación
├── proj4.js                      # Librería proj4 para reproyección
└── README.md
```

<!-- VERIFICAR: describe con precisión el contenido de Centros/, images/ y del archivo "coordenadas". -->

## 🚀 Instalación y puesta en marcha

### Requisitos

- Un navegador moderno (Chrome, Firefox, Edge, Safari).
- Opcional, para desarrollo local: un servidor HTTP estático (Python, Node.js, la extensión *Live Server* de VS Code, etc.).
- Opcional, solo si quieres modificar los estilos: [Sass](https://sass-lang.com/).

### 1. Clonar el repositorio

```bash
git clone https://github.com/jsersan/geo-ikasbila.git
cd geo-ikasbila
```

### 2. Servir la aplicación en local

Aunque en muchos casos basta con abrir `index.html`, es **recomendable usar un servidor local** para evitar restricciones del navegador con rutas y recursos.

**Con Python 3**

```bash
python3 -m http.server 8080
```

**Con Node.js**

```bash
npx serve .
```

Después abre <http://localhost:8080> (o el puerto que indique la herramienta).

## 🧭 Uso

1. Abre la aplicación en el navegador.
2. Desplázate y haz zoom por el mapa para explorar los centros.
3. Selecciona un centro (marcador) para consultar su información y los ciclos que imparte.
4. Utiliza los filtros disponibles para localizar los centros que ofrecen un ciclo concreto.
5. Cambia el idioma de la interfaz si la aplicación lo permite.

<!-- VERIFICAR: ajusta los pasos a los controles reales de la interfaz (buscador, filtros, selector de idioma, popups…). -->

## 🗃️ Datos

Los datos se cargan desde ficheros JavaScript incluidos en el repositorio:

| Archivo | Contenido |
|---|---|
| `centrosEducativos.json.js` | Listado de centros educativos y su información (nombre, ubicación, etc.) |
| `ciclosFormativos.json.js` | Catálogo de ciclos formativos y su relación con los centros |
| `coordenadas` | Información de coordenadas utilizada para situar los centros en el mapa |

<!-- VERIFICAR: documenta aquí el esquema real de cada objeto (campos y tipos). -->

### Ejemplo orientativo de estructura

> ⚠️ Esquema **ilustrativo**; sustitúyelo por el real.

```js
{
  "codigo": "000000",
  "nombre": "Nombre del centro",
  "municipio": "Municipio",
  "territorio": "Territorio histórico",
  "latitud": 43.0,
  "longitud": -2.0,
  "ciclos": ["Código o nombre del ciclo"]
}
```

### Fuente y actualización de los datos

<!-- VERIFICAR: indica la fuente oficial (p. ej. Open Data Euskadi / Gobierno Vasco), la fecha de extracción y el curso académico al que corresponden los datos. -->

- **Fuente:** _pendiente de documentar_.
- **Curso académico:** _pendiente de documentar_.
- **Última actualización:** _pendiente de documentar_.

Para actualizar los datos, sustituye el contenido de los ficheros `*.json.js` manteniendo la estructura existente y comprueba en el navegador que el mapa carga sin errores en la consola.

## 📐 Sistema de coordenadas

El proyecto incluye `proj4.js` para convertir coordenadas entre distintos sistemas de referencia (por ejemplo, entre el sistema proyectado de la cartografía oficial y el sistema web que usa OpenLayers por defecto, **EPSG:3857**).

<!-- VERIFICAR: indica el EPSG de origen de las coordenadas del archivo "coordenadas" y de los datos, y dónde se registra la definición en app.js. -->

## 🌍 Internacionalización (i18n)

Los textos de la interfaz se centralizan en **`i18n.js`**.

Para añadir un nuevo idioma:

1. Abre `i18n.js`.
2. Duplica el bloque de un idioma existente.
3. Traduce todas las claves.
4. Registra el nuevo idioma en el selector/lógica de idioma de `app.js`.

<!-- VERIFICAR: idiomas disponibles (¿castellano, euskera, inglés?) y mecanismo real de cambio de idioma. -->

## 🎨 Estilos (SCSS/CSS)

Los estilos se escriben en `scss/` y se compilan a `css/`.

```bash
# Instalar Sass (una sola vez)
npm install -g sass

# Compilar una vez
sass scss:css

# Compilar en modo observación
sass --watch scss:css
```

<!-- VERIFICAR: confirma el archivo SCSS de entrada y la ruta de salida que usa index.html. -->

## ☁️ Despliegue

Al ser un sitio estático, basta con copiar el contenido del repositorio a cualquier servidor web o hosting estático:

- **GitHub Pages:** *Settings → Pages → Deploy from a branch → `main` / `(root)`*.
- **Hosting tradicional (FTP/SFTP):** sube los archivos tal cual a la carpeta pública.
- **Netlify / Vercel / Cloudflare Pages:** conecta el repositorio sin comando de *build* y con el directorio raíz como carpeta de publicación.

> 💡 Si los datos oficiales se consumen en directo desde un servicio externo, es posible que el navegador bloquee las peticiones por **CORS** o por problemas de certificado HTTPS. En ese caso, una solución habitual es servir los datos desde el propio hosting o mediante un pequeño proxy en el servidor.

## ⚠️ Problemas conocidos y notas

<!-- VERIFICAR: sustituye por los problemas reales. -->

- Los datos pueden quedar desactualizados respecto a la oferta oficial de cada curso académico; conviene contrastarlos con la fuente oficial.
- Algunos nombres de ciclos o familias profesionales pueden presentar diferencias de codificación de caracteres (acentos, guiones blandos) entre idiomas.
- El archivo `coordenadas` no tiene extensión; asegúrate de que el servidor lo sirve con un tipo MIME adecuado si lo cargas por red.

## 🗺️ Hoja de ruta

- [ ] Documentar el esquema completo de los datos.
- [ ] Añadir buscador por nombre de centro y municipio.
- [ ] Agrupación de marcadores (*clustering*) en zooms alejados.
- [ ] Geolocalización del usuario y "centros cercanos".
- [ ] Automatizar la actualización de datos desde la fuente oficial.
- [ ] Añadir licencia y guía de contribución.
- [ ] Tests básicos y flujo de integración continua.

## 🤝 Contribuir

Las contribuciones son bienvenidas.

1. Haz un *fork* del repositorio.
2. Crea una rama: `git checkout -b feature/mi-mejora`.
3. Haz *commit* de tus cambios: `git commit -m "Añade mi mejora"`.
4. Sube la rama: `git push origin feature/mi-mejora`.
5. Abre un *Pull Request* describiendo el cambio.

Para errores o sugerencias, abre un [issue](https://github.com/jsersan/geo-ikasbila/issues).

## 📄 Licencia

<!-- VERIFICAR: el repositorio no muestra una licencia en la página principal. Elige una (p. ej. MIT) y añade el archivo LICENSE. -->

Este repositorio **todavía no declara una licencia**. Hasta que se añada un archivo `LICENSE`, todos los derechos quedan reservados por defecto. Ten en cuenta además las condiciones de reutilización de los datos oficiales y de las librerías de terceros incluidas (OpenLayers, proj4js).

## 👤 Autor

**José María Serrano Sánchez (Txema)**
Profesor de FP y desarrollador web · Euskadi

- GitHub: [@jsersan](https://github.com/jsersan)
- Web: [txemaserrano.com](https://txemaserrano.com)

## 🙏 Agradecimientos

- [OpenLayers](https://openlayers.org/) — biblioteca de mapas web de código abierto.
- [proj4js](http://proj4js.org/) — transformación de coordenadas en JavaScript.
- Gobierno Vasco / Open Data Euskadi, como referencia de datos abiertos educativos y cartográficos. <!-- VERIFICAR que es la fuente utilizada. -->

---

<p align="center">Hecho con ❤️ para la comunidad de FP de Euskadi</p>

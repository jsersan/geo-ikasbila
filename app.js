var features = [];
var pines;
let mimapa;
var mapLat = 43.1145541;
var mapLng = -2.4587807;
var mapDefaultZoom = 9.5;
// Coordenadas iniciales fijas para el reset (nunca se sobreescriben)
const MAP_INIT_LNG = -2.4587807;
const MAP_INIT_LAT = 43.1145541;
const MAP_INIT_ZOOM = 9.5;
var markers;
var loscentros;
let iniciado = false;

let provincias = new Array();

// Geolocalización
var userPosition = null;
var distanciaMaxima = 0; // 0 = sin límite
var geoCoordsTexto = { lat: null, lng: null }; // para poder reformatear al cambiar idioma

function capitalizarTexto(texto) {
    return texto.toLowerCase().split(" ").map(palabra => {
        if (palabra.includes("/")) {
            return palabra.split("/").map(parte => 
                parte.trim().charAt(0).toUpperCase() + parte.trim().slice(1)
            ).join("/");
        }
        return palabra.charAt(0).toUpperCase() + palabra.slice(1);
    }).join(" ");
}

// Función para obtener el icono según tipo de centro e idioma
function obtenerIcono(tipoCentro) {
    const idioma = i18n.currentLanguage;
    const iconosBase = "images/";

    const iconos = {
        "CIFP":   { es: iconosBase + "cifp.png",   eu: iconosBase + "marker-lhii.png"  },
        "CPFPB":  { es: iconosBase + "cpfpb.png",  eu: iconosBase + "marker-olhip.png" },
        "CPES":   { es: iconosBase + "cpes.png",   eu: iconosBase + "marker-bhip.png"  },
        "CPEIPS": { es: iconosBase + "cpeips.png", eu: iconosBase + "marker-lbhip.png" },
        "IES":    { es: iconosBase + "ies.png",    eu: iconosBase + "marker-bhi.png"   },
        "IMFPB":  { es: iconosBase + "imfpb.png",  eu: iconosBase + "marker-olhui.png" }
    };

    if (iconos[tipoCentro]) {
        return iconos[tipoCentro][idioma] || iconos[tipoCentro]["es"];
    }
    return iconosBase + "otro.png";
}

document.getElementById("provincia").addEventListener("change", actualizarMunicipios);
document.getElementById("municipio").addEventListener("change", actualizarMapa);
document.getElementById("tipocentro").addEventListener("change", actualizarMapa);
document.getElementById("familia").addEventListener("change", actualizarCiclos);
document.getElementById("ciclo").addEventListener("change", actualizarMapa);
document.getElementById("rango-distancia").addEventListener("input", actualizarDistancia);

window.onload = function () {
    // Inicializar sistema de traducciones
    i18n.init();
    i18n.updateUI();

    centros.forEach(centro => {
        if (provincias[centro.DTERRC.toUpperCase()] == undefined) {
            provincias[centro.DTERRC.toUpperCase()] = new Array();
        }        
        if (!provincias[centro.DTERRC.toUpperCase()].includes(centro.DMUNIC)) {
            provincias[centro.DTERRC.toUpperCase()].push(centro.DMUNIC)
        }
    });

    for (const provincia in provincias) {
        let x = document.getElementById("provincia");
        let option = document.createElement("option");
        option.setAttribute("value", provincia);
        option.setAttribute("data-provincia", provincia); // guardar clave original
        option.text = obtenerNombreProvincia(provincia);
        x.add(option)
    }

    for (const ciclo in ciclos) {
        let x = document.getElementById("ciclo");
        let option = document.createElement("option");
        option.text = ciclos[ciclo].nom;
        option.setAttribute("value", ciclos[ciclo].codcicl);
        x.add(option)
    }
    
    sessionStorage.setItem("zoom", 14);
    sessionStorage.setItem("coord-center", [mapLat, mapLng]);
    initialize_map();
    
    // Actualizar UI después de inicializar
    i18n.updateUI();

    // Iniciar geolocalización
    iniciarGeolocalizacion();
}

function iniciarGeolocalizacion() {
    const control = document.getElementById("distance-control");
    const dot = document.getElementById("geo-dot");
    const statusText = document.getElementById("geo-status-text");

    if (!navigator.geolocation) {
        dot.className = "error";
        statusText.textContent = i18n.currentLanguage === "eu"
            ? "Geolokalizazioa ez dago erabilgarri"
            : "Geolocalización no disponible";
        control.classList.add("visible");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            userPosition = position;
            geoCoordsTexto.lat = position.coords.latitude.toFixed(4);
            geoCoordsTexto.lng = position.coords.longitude.toFixed(4);
            dot.className = "";
            dot.style.background = "#28a745";
            statusText.textContent = textoUbicacionObtenida();
            control.classList.add("visible");
        },
        function(error) {
            dot.className = "error";
            statusText.textContent = i18n.currentLanguage === "eu"
                ? "Ezin izan da kokapena lortu"
                : "No se pudo obtener ubicación";
            document.getElementById("geo-status").className = "error";
            control.classList.add("visible");
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

function textoUbicacionObtenida() {
    const idioma = i18n.currentLanguage;
    const coords = geoCoordsTexto.lat !== null
        ? ` (${geoCoordsTexto.lat}, ${geoCoordsTexto.lng})`
        : "";
    return idioma === "eu"
        ? `Kokapena lortuta ✓${coords}`
        : `Ubicación obtenida ✓${coords}`;
}

var distanciaAnterior = 0; // para revertir el slider si no hay resultados

function actualizarDistancia() {
    const val = parseInt(document.getElementById("rango-distancia").value);
    distanciaAnterior = distanciaMaxima; // guardar antes de cambiar
    distanciaMaxima = val;
    const badge = document.getElementById("dc-value");
    const textoTodos = i18n.currentLanguage === "eu" ? "Denak" : "Todos";
    badge.textContent = val === 0 ? textoTodos : val + " km";
    if (val === 0) municipiosAnteriores = new Set();
    // Refrescar el mapa si hay filtros activos
    const provincia = document.getElementById("provincia").value;
    const tipoCentro = document.getElementById("tipocentro").value;
    if (provincia || tipoCentro || distanciaMaxima > 0) {
        actualizarMapa(true); // true = origen slider
    }
}

function calcularDistanciaKm(lat1, lng1, lat2, lng2) {
    // Haversine
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function centroEnRango(centro) {
    if (distanciaMaxima === 0 || !userPosition) return true;
    let utm = "+proj=utm +zone=30";
    let wgs84 = "+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs";
    let convertido = proj4(utm, wgs84, [centro.COOR_X, centro.COOR_Y]);
    let centroLng = convertido[0];
    let centroLat = convertido[1];
    const dist = calcularDistanciaKm(
        userPosition.coords.latitude,
        userPosition.coords.longitude,
        centroLat,
        centroLng
    );
    return dist <= distanciaMaxima;
}

// Mapeo bilingüe de provincias
const nombreProvincias = {
    "ARABA/ÁLAVA":  { es: "Álava",     eu: "Araba"   },
    "GIPUZKOA":     { es: "Guipúzcoa", eu: "Gipuzkoa" },
    "BIZKAIA":      { es: "Vizcaya",   eu: "Bizkaia"  }
};

function obtenerNombreProvincia(clave) {
    const idioma = i18n.currentLanguage;
    const claveMayus = clave.toUpperCase();
    // Buscar coincidencia exacta o parcial
    for (const k in nombreProvincias) {
        if (claveMayus === k || claveMayus.includes(k.split("/")[0]) || k.includes(claveMayus.split("/")[0])) {
            return nombreProvincias[k][idioma] || nombreProvincias[k]["es"];
        }
    }
    return capitalizarTexto(clave);
}

// Actualiza los textos del combo provincia al cambiar idioma
function actualizarNombreProvincias() {
    const select = document.getElementById("provincia");
    for (let i = 0; i < select.options.length; i++) {
        const opt = select.options[i];
        const clave = opt.getAttribute("data-provincia");
        if (clave) {
            opt.text = obtenerNombreProvincia(clave);
        }
    }
}

// Actualiza todos los textos del slider y municipios al cambiar idioma
function actualizarUIIdioma() {
    const idioma = i18n.currentLanguage;
    actualizarNombreProvincias();

    // Título del control
    const titulo = document.getElementById("dc-title-text");
    if (titulo) titulo.innerHTML = `<i class="bi bi-broadcast-pin"></i> ${idioma === "eu" ? "Nire kokalekutik erradioa" : "Radio desde mi posición"}`;

    // Badge (Todos / Denak)
    const badge = document.getElementById("dc-value");
    if (badge && distanciaMaxima === 0) badge.textContent = idioma === "eu" ? "Denak" : "Todos";

    // Etiquetas extremos slider
    const lblMin = document.getElementById("dc-label-min");
    const lblMax = document.getElementById("dc-label-max");
    if (lblMin) lblMin.textContent = idioma === "eu" ? "Mugarik gabe" : "Sin límite";
    if (lblMax) lblMax.textContent = "150 km (máx.)";

    // Texto de estado de geolocalización
    const statusText = document.getElementById("geo-status-text");
    if (statusText && geoCoordsTexto.lat !== null) {
        statusText.textContent = textoUbicacionObtenida();
    }

    // Etiqueta municipios si está visible
    const muniLabel = document.querySelector("#dc-municipios .dc-muni-label");
    if (muniLabel) muniLabel.textContent = idioma === "eu" ? "Zentrodun udalerriak:" : "Municipios con centros:";

    // Redibujar marcadores en el mapa con los iconos correctos (siempre ES, pero por si cambia en el futuro)
    const provincia = document.getElementById("provincia").value;
    const tipoCentro = document.getElementById("tipocentro").value;
    if (provincia || tipoCentro || distanciaMaxima > 0) {
        actualizarMapa();
    }
}

// Guardamos la lista anterior para detectar municipios nuevos
var municipiosAnteriores = new Set();

function mostrarMunicipiosEnRango(centrosAMostrar) {
    const el = document.getElementById("dc-municipios");
    if (!el) return;

    if (distanciaMaxima === 0 || centrosAMostrar.length === 0) {
        el.classList.remove("visible");
        el.innerHTML = "";
        el.style.height = "";
        municipiosAnteriores = new Set();
        return;
    }

    // Obtener municipios únicos, capitalizados y ordenados
    const municipiosSet = new Set();
    centrosAMostrar.forEach(c => {
        if (c.DMUNIC) municipiosSet.add(capitalizarTexto(c.DMUNIC));
    });
    const lista = Array.from(municipiosSet).sort();

    // Construir HTML: en negrita los que no estaban antes
    const label = i18n.currentLanguage === "eu" ? "Zentrodun udalerriak:" : "Municipios con centros:";
    const itemsHTML = lista.map(m => {
        const esNuevo = !municipiosAnteriores.has(m);
        return esNuevo
            ? `<strong title="${i18n.currentLanguage === "eu" ? "Berria" : "Nuevo"}">${m}</strong>`
            : m;
    }).join(", ");

    el.innerHTML = `<span class="dc-muni-label">${label}</span><span id="dc-muni-lista">${itemsHTML}</span>`;
    el.classList.add("visible");

    // Altura proporcional al número de municipios (sin scroll fijo):
    // cada línea ~16px, más 20px de cabecera, máximo 120px
    const lineaEstimada = 16;
    const cabecera = 20;
    const charsPerLine = 38; // aprox caracteres por línea en el ancho del control
    const totalChars = lista.join(", ").length;
    const lineasEstimadas = Math.ceil(totalChars / charsPerLine);
    const alturaCalculada = cabecera + lineasEstimadas * lineaEstimada;
    const alturaMax = 120;
    const alturaMin = cabecera + lineaEstimada;

    const alturaFinal = Math.min(alturaMax, Math.max(alturaMin, alturaCalculada));
    el.style.height = alturaFinal + "px";
    el.style.maxHeight = alturaMax + "px";
    el.style.overflow = alturaCalculada > alturaMax ? "auto" : "visible";

    // Actualizar lista anterior para la próxima llamada
    municipiosAnteriores = new Set(lista);
}

function actualizarMunicipios() {
    iniciado=true;
    let municipio = document.getElementById("municipio");
    if (municipio.disabled) {
        municipio.removeAttribute("disabled")
    }

    let seleccionado = document.getElementById("provincia").value;

    let x = document.getElementById("municipio");
    x.innerHTML = "";
    let option = document.createElement("option");
    option.setAttribute("value", "");
    option.text = i18n.t("selectMunicipality");
    x.add(option);
    
    let municipiosOrdenados = provincias[seleccionado].slice().sort();
    
    for (const municipio of municipiosOrdenados) {
        option = document.createElement("option");
        option.text = capitalizarTexto(municipio);
        option.setAttribute("value", municipio);
        x.add(option);
    }

    if(seleccionado.length === 0 ){
        if (pines && mimapa) {
            mimapa.removeLayer(pines);
        }
        municipio.lastindex = 0;
        return;
    }
    actualizarMapa()
}

function actualizarCiclos() {
    let familiaSeleccionada = document.getElementById("familia").value;

    if (document.getElementById("ciclo").disabled) {
        document.getElementById("ciclo").removeAttribute("disabled")
    }

    let x = document.getElementById("ciclo");
    x.innerHTML = "";
    let option = document.createElement("option");
    option.setAttribute("value", "");

    if (parseInt(familiaSeleccionada) !== 0) {
        option.text = i18n.t("selectCycle");
        x.add(option);

        ciclos.forEach(ciclo => {
            if (familiaSeleccionada === ciclo.fam) {
                option = document.createElement("option");
                option.text = i18n.translateCycleName(ciclo.nom);
                option.setAttribute("value", ciclo.codcicl);
                x.add(option);
            }
        });
    } else {
        let domCiclo = document.getElementById("ciclo");
        let option = document.createElement("option");
        option.text = i18n.t("selectCycle");
        domCiclo.add(option);
        domCiclo.disabled;
    }
    
    actualizarMapa();
    ponerCiclos(familiaSeleccionada);
}

function ponerCiclos(familia) {
    let arrayCentros = [];
    let numcentros = 0;
    ciclos.forEach(ciclo => {
        if (ciclo.fam === familia) {
            ciclo.centros.forEach(centro => {
                centros.forEach(micentro => {
                    if (micentro.CCEN == centro) {
                        if (!arrayCentros.includes(centro)) {
                            arrayCentros.push(centro);
                        }
                    }
                })
            });
            numcentros += ciclo.centros.length;
        }
    });

    let pinesCentros = [];
    arrayCentros.forEach(micentro => {
        centros.forEach(centro => {
            if (micentro === centro.CCEN) {
                pinesCentros.push(centro);
            }
        });
    });
    
    let provincia = document.getElementById("provincia").value;
    let municipio = document.getElementById("municipio").value;
    let tipoCentro = document.getElementById("tipocentro").value;
    let ciclo = document.getElementById("ciclo").value;
    let aInsertar = new Array();
    
    pinesCentros.forEach(centro => {
        var insertar = true;
        if (provincia != "" && provincia != centro.DTERRC.toUpperCase()) {
            insertar = false
        }
        if (municipio != "" && centro.DMUNIC != municipio) {
            insertar = false
        }
        if (tipoCentro != "" && centro.DGENRC != tipoCentro) {
            insertar = false
        }
        if (ciclo != "" && loscentros && !(loscentros.includes(centro.CCEN))) {
            insertar = false
        }
        if (insertar && !centroEnRango(centro)) {
            insertar = false;
        }
        if (insertar) {
            aInsertar.push(centro)
        }
    });

    if (pines && mimapa) {
        mimapa.removeLayer(pines);
    }
    
    if(aInsertar.length>0){
        aniadirMarkers(aInsertar);
    }
}

function actualizarMapa(origenSlider = false) {
    $(document.getElementById("popup")).popover("dispose");

    features = [];
    
    if (pines && mimapa) {
        mimapa.removeLayer(pines);
    }

    let aInsertar = new Array();

    provincia = document.getElementById("provincia").value;
    municipio = document.getElementById("municipio").value;
    tipoCentro = document.getElementById("tipocentro").value;
    familia = document.getElementById("familia").value;
    ciclo = document.getElementById("ciclo").value;

    if(provincia.length === 0 && tipoCentro.length === 0 && distanciaMaxima === 0){
        return;
    }

    for (const ciclodeciclos of ciclos) {
        if (ciclodeciclos.codcicl == ciclo) {
            loscentros = ciclodeciclos.centros
        }
    }

    centros.forEach(centro => {
        var insertar = true;
        if (provincia != "" && provincia != centro.DTERRC.toUpperCase()) {
            insertar = false
        }
        if (municipio != "" && centro.DMUNIC != municipio) {
            insertar = false
        }
        if (tipoCentro != "" && centro.DGENRC != tipoCentro) {
            insertar = false
        }
        if(parseInt(familia) !== 0){
            if (ciclo != "" && loscentros && !(loscentros.includes(centro.CCEN))) {
                insertar = false
            }
            else if (ciclo === "") {
                let centroPerteneceAFamilia = false;
                ciclos.forEach(ciclo => {
                    if (ciclo.fam === familia && ciclo.centros.includes(centro.CCEN)) {
                        centroPerteneceAFamilia = true;
                    }
                });
                if (!centroPerteneceAFamilia) {
                    insertar = false;
                }
            }
        }
        if (insertar && !centroEnRango(centro)) {
            insertar = false;
        }
        if (insertar) {
            aInsertar.push(centro)
        }
    });
    aniadirMarkers(aInsertar, origenSlider);
}

function resetearVista() {
    // Resetear todos los combos al estado inicial
    document.getElementById("provincia").value = "";
    document.getElementById("municipio").value = "";
    document.getElementById("municipio").disabled = true;
    document.getElementById("tipocentro").value = "";
    document.getElementById("familia").value = "0";
    document.getElementById("ciclo").value = "";
    document.getElementById("ciclo").disabled = true;

    // Resetear slider de distancia
    document.getElementById("rango-distancia").value = 0;
    distanciaMaxima = 0;
    municipiosAnteriores = new Set();
    const badge = document.getElementById("dc-value");
    if (badge) badge.textContent = i18n.currentLanguage === "eu" ? "Denak" : "Todos";

    // Ocultar lista de municipios
    mostrarMunicipiosEnRango([]);

    // Quitar marcadores del mapa
    if (pines && mimapa) {
        mimapa.removeLayer(pines);
        pines = null;
    }
    features = [];

    // Volver al zoom y centro iniciales (coordenadas fijas, nunca sobreescritas)
    mimapa.getView().animate({
        center: ol.proj.fromLonLat([MAP_INIT_LNG, MAP_INIT_LAT]),
        zoom: MAP_INIT_ZOOM,
        duration: 600
    });

    iniciado = false;
}

function aniadirMarkers(centros, origenSlider = false) {
    if (centros.length === 0) {
        if (origenSlider) {
            // Guardar el valor intentado ANTES de revertir
            const distanciaIntentada = distanciaMaxima;
            const textoTodos = i18n.currentLanguage === "eu" ? "Denak" : "Todos";
            const msgTitle = i18n.currentLanguage === "eu"
                ? "Zentrorik ez erradio honetan"
                : "Sin centros en este radio";
            const msgText = i18n.currentLanguage === "eu"
                ? `Ez dago aukeratutako irizpideekin bat datorren zentrorik ${distanciaIntentada} km-ko distantzian.`
                : `No hay centros en un radio de ${distanciaIntentada} km con los filtros actuales.`;
            Swal.fire({
                icon: "info",
                title: msgTitle,
                text: msgText,
                confirmButtonText: i18n.t("accept"),
                confirmButtonColor: "#3085d6"
            }).then(() => {
                // Revertir slider al valor anterior
                distanciaMaxima = distanciaAnterior;
                const slider = document.getElementById("rango-distancia");
                if (slider) slider.value = distanciaAnterior;
                const badge = document.getElementById("dc-value");
                if (badge) badge.textContent = distanciaAnterior === 0 ? textoTodos : distanciaAnterior + " km";
                // Redibujar con el valor anterior
                actualizarMapa(false);
            });
        } else {
            // Viene de otros filtros: resetear vista completa
            Swal.fire({
                icon: "info",
                title: i18n.t("noCentersFound"),
                text: i18n.t("noCentersMessage"),
                confirmButtonText: i18n.t("accept"),
                confirmButtonColor: "#3085d6"
            }).then(() => {
                resetearVista();
            });
        }
        if (pines && mimapa) {
            mimapa.removeLayer(pines);
        }
        mostrarMunicipiosEnRango([]);
        return;
    }

    for (i = 0; i < centros.length; i++) {
        let utm = "+proj=utm +zone=30";
        let wgs84 = "+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs";
        let convertido = proj4(utm, wgs84, [centros[i].COOR_X, centros[i].COOR_Y]);
        let lat = convertido[0];
        let long = convertido[1];

        var iconFeature;
        var contenidoPopup = i18n.getPopupContent(centros[i]);

        // Añadir fila de distancia al popup si hay geolocalización activa
        if (userPosition) {
            const distKm = calcularDistanciaKm(
                userPosition.coords.latitude,
                userPosition.coords.longitude,
                long, lat
            ).toFixed(1);
            const labelDist = i18n.currentLanguage === "eu"
                ? "Distantzia"
                : "Distancia";
            const filaDistancia = `<p class="popup-distance">${labelDist}: <span>${distKm} km</span></p>`;
            // Insertamos justo antes del </div> de cierre del bodyContent
            contenidoPopup = contenidoPopup.replace('</div>', filaDistancia + '</div>');
        }

        iconFeature = new ol.Feature({
            geometry: new ol.geom.Point(ol.proj.transform([lat, long], "EPSG:4326", "EPSG:3857")),
            name: "" + centros[i].NOM,
            contenido: contenidoPopup
        });

        // Escala: euskera un 15% menor (iconos EU son más anchos en texto largo)
        var icono = obtenerIcono(centros[i].DGENRC);
        var scale = i18n.currentLanguage === "eu" ? 0.15 * 0.85 : 0.15;

        var iconStyle = new ol.style.Style({
            image: new ol.style.Icon(({
                anchor: [0.5, 1],
                scale: scale,
                src: icono
            }))
        });

        iconFeature.setStyle(iconStyle);
        features.push(iconFeature);
    }
    
    var vectorSource = new ol.source.Vector({
        features: features
    });

    pines = new ol.layer.Vector({
        source: vectorSource
    });
    mimapa.addLayer(pines);
    
    if (centros.length > 0) {
        var extent = vectorSource.getExtent();
        var padding = [50, 50, 50, 50];
        
        if (centros.length === 1) {
            mimapa.getView().fit(extent, {
                padding: padding,
                maxZoom: 18,
                duration: 500
            });
        } else {
            mimapa.getView().fit(extent, {
                padding: padding,
                duration: 500
            });
        }
    }
    mostrarMunicipiosEnRango(centros);
}

function initialize_map() {
    mimapa = new ol.Map({
        target: document.getElementById("map"),
        layers: [
            new ol.layer.Tile({
                source: new ol.source.OSM({
                    url: "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png"
                })
            })
        ],
        view: new ol.View({
            center: ol.proj.fromLonLat([mapLng, mapLat]),
            zoom: mapDefaultZoom
        })
    });

    var element = document.getElementById("popup");
    var popup = new ol.Overlay({
        element: element,
        positioning: "bottom-center",
        stopEvent: false,
        offset: [0, -50]
    });
    mimapa.addOverlay(popup);

    mimapa.on("click", function (evt) {
        var feature = mimapa.forEachFeatureAtPixel(evt.pixel,
            function (feature) {
                return feature;
            });

        if (feature) {
            $(element).popover("dispose");
            var coordinates = feature.getGeometry().getCoordinates();
            popup.setPosition(coordinates);
            $(element).popover({
                placement: "top",
                html: true,
                animation: false,
                content: feature.get("contenido")
            });
            $(element).popover("show");
        } else {
            $(element).popover("dispose");
        }
    });

    mimapa.on("pointermove", function (e) {
        if (e.dragging) {
            $(element).popover("dispose");
            return;
        }
        var pixel = mimapa.getEventPixel(e.originalEvent);
        var hit = mimapa.hasFeatureAtPixel(pixel);
        mimapa.getTarget().style.cursor = hit ? "pointer" : "";
    });

    mimapa.on("moveend", function (e) {
        var currZoom = mimapa.getView().getZoom();
        sessionStorage.setItem("zoom", currZoom);
        // Nota: no sobreescribimos mapLat/mapLng para preservar las coords iniciales del reset
    });
}
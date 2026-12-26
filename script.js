/* ============================
   FIREBASE CONFIG (DEBE IR ARRIBA)
============================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
  getFirestore, collection, collectionGroup, addDoc, serverTimestamp, getDocs, query, where,
  getDoc, setDoc, updateDoc, doc, deleteDoc, writeBatch, limit, runTransaction,
  getDocFromServer, getDocsFromServer
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCDUyJYE7z2rdAZy2BAHdcz7sEArYo1_hs",
  authDomain: "premiosjosemari-bc894-f81dd.firebaseapp.com",
  projectId: "premiosjosemari-bc894-f81dd",
  storageBucket: "premiosjosemari-bc894-f81dd.firebasestorage.app",
  messagingSenderId: "534966440503",
  appId: "1:534966440503:web:c87c8abe35303ab15f25b2",
  measurementId: "G-NM0CZT7R2T"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

/* ============================
   COLLAGE LOGIN
============================ */
(function () {
  const IMAGES = [
    "fotos/login/FotoA.jpeg","fotos/login/FotoB.jpeg","fotos/login/FotoC.jpeg",
    "fotos/login/FotoD.jpeg","fotos/login/FotoE.jpeg","fotos/login/FotoF.jpeg",
    "fotos/login/FotoG.jpeg","fotos/login/FotoH.jpeg","fotos/login/FotoI.jpeg",
    "fotos/login/fotoJ.jpeg","fotos/login/fotoK.jpeg","fotos/login/FotoL.jpeg"
  ];

  const cont = document.getElementById('loginCollage');
  if (!cont) return;

  // Barajar las fotos
  for (let i = IMAGES.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [IMAGES[i], IMAGES[j]] = [IMAGES[j], IMAGES[i]];
  }

  // Crear figuras
  IMAGES.forEach(src => {
    const fig = document.createElement('figure');
    fig.className = 'tile';
    const rot = (Math.random() * 6 - 3).toFixed(1);
    fig.style.setProperty('--r', rot + 'deg');

    const crop = document.createElement('div');
    crop.className = 'crop';

    const img = new Image();
    img.src = src;
    img.alt = '';

    crop.appendChild(img);
    fig.appendChild(crop);
    cont.appendChild(fig);
  });
})();

/* ============================
   LOGIN + USUARIOS PERMITIDOS
============================ */
// Usuario → Email + Avatar
const loginMap = {
  "Asier":   { email: "asier@premios.com",   avatar: "fotos/asieras.jpeg" },
  "Rulas":   { email: "rulas@premios.com",   avatar: "fotos/rulillas.jpeg" },
  "Fervico": { email: "fervico@premios.com", avatar: "fotos/fervico.jpeg" },
  "Maria":   { email: "maria@premios.com",   avatar: "fotos/maria.jpeg" },
  "Manu":    { email: "manu@premios.com",    avatar: "fotos/manu.jpeg" },
  "Iker":    { email: "iker@premios.com",    avatar: "fotos/iker.jpeg" },
  "Dani":    { email: "dani@premios.com",    avatar: "fotos/dani.jpeg" },
  "Ivanp":   { email: "ivanp@premios.com",   avatar: "fotos/ivanp.jpeg" },
  "Poru":    { email: "poru@premios.com",    avatar: "fotos/Poru.jpeg" },
  "Dario":   { email: "dario@premios.com",   avatar: "fotos/dario.jpeg" },
  "Ines":    { email: "ines@premios.com",    avatar: "fotos/ines.jpeg" },
  "Labrada": { email: "labrada@premios.com", avatar: "fotos/labrada.jpeg" },
  "Lucia":   { email: "lucia@premios.com",   avatar: "fotos/Lucia.jpeg" },
  "Marco":   { email: "marco@premios.com",   avatar: "fotos/marco.jpeg" },
  "Gamepro": { email: "gamepro@premios.com", avatar: "fotos/gamepro.jpeg" },
  "Mario":   { email: "mario@premios.com",   avatar: "fotos/mario.jpeg" }
};

/* ============================
   PINTAR PERFIL EN CABECERA
============================ */
function mostrarPerfil(nombre) {
  const info = loginMap[nombre] || {};
  document.getElementById("nombreUsuario").textContent = nombre;
  document.getElementById("avatarUsuario").src = info.avatar || "fotos/default-user.png";
  document.getElementById("perfilUsuario").style.display = "flex";
}

/* ============================
   LOGIN (BOTÓN)
============================ */
document.getElementById("btnLogin")?.addEventListener("click", async (e) => {
  e.preventDefault();

  const nombre = document.getElementById("loginUser")?.value.trim();
  const pass   = document.getElementById("loginPass")?.value.trim();
  const error  = document.getElementById("loginError");

  const info = loginMap[nombre];

  // Si no existe ese usuario en el mapa → error
  if (!info) {
    if (error) error.style.display = "block";
    return;
  }

  try {
    // 🔐 Login REAL contra Firebase Auth
// 🔐 Login REAL contra Firebase Auth
await signInWithEmailAndPassword(auth, info.email, pass);

// Si ha ido bien, guardamos nombre “bonito”
localStorage.setItem("usuarioLogueado", nombre);


    mostrarPerfil(nombre);
    controlarAccesoResultados();
    controlarSeccionesCerradas();

    document.getElementById("login").style.display = "none";
    document.getElementById("appContent").style.display = "block";

    mostrarSeccion("inicio");

    if (window.actualizarEstadoBotonNominaciones) {
      await window.actualizarEstadoBotonNominaciones();
    }
    if (window.actualizarEstadoBotonVotacion) {
      await window.actualizarEstadoBotonVotacion();
    }

    if (error) error.style.display = "none";
  } catch (err) {
    console.error(err);
    if (error) error.style.display = "block";
  }
});


/* ============================
   CONTROL DE ACCESO 
============================ */
function controlarAccesoResultados() {
  const btn = document.getElementById("btnResultados");
  if (!btn) return;

  const firebaseUser = auth.currentUser;

  const esAdminReal =
    firebaseUser &&
    [
      "rulas@premios.com",
      "lucia@premios.com"
    ].includes(firebaseUser.email);

  btn.style.display = esAdminReal ? "" : "none";
}


/* =====================================
   MODO PREPARACIÓN — JOSEMARI III
===================================== */

// Cambiar a true cuando se abran las secciones.
const CATEGORIAS_ABIERTAS = true;
const NOMINACIONES_ABIERTAS = false;
const VOTACIONES_ABIERTAS = true;

// Nombres exactos del login.
const ORGANIZADORES = ["Rulas", "Lucia"];

function esOrganizador() {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) return false;

  return [
    "rulas@premios.com",
    "lucia@premios.com"
  ].includes(firebaseUser.email);
}

function controlarSeccionesCerradas() {
  const organizador = esOrganizador();

  const accesos = {
    categorias: CATEGORIAS_ABIERTAS,
    "votacion-nominados": NOMINACIONES_ABIERTAS,
    votacion: VOTACIONES_ABIERTAS,
    "tu-votacion": VOTACIONES_ABIERTAS
  };

  // Ocultar del menú las secciones cerradas.
  document.querySelectorAll(
    "nav.top .nav-actions button"
  ).forEach(boton => {

    const onclick = boton.getAttribute("onclick") || "";

    for (const [seccion, abierta] of Object.entries(accesos)) {

      if (onclick.includes(`'${seccion}'`)) {
        boton.hidden = !organizador && !abierta;

        // hidden puede ser anulado por otros estilos.
        boton.style.display =
          !organizador && !abierta ? "none" : "";
      }
    }
  });
}

function puedeVerSeccion(seccion) {
  if (esOrganizador()) return true;

  if (seccion === "resultados") {
  return false;
}

  if (seccion === "categorias") {
    return CATEGORIAS_ABIERTAS;
  }

  if (seccion === "votacion-nominados") {
    return NOMINACIONES_ABIERTAS;
  }

  if ([
    "votacion",
    "tu-votacion"
  ].includes(seccion)) {
    return VOTACIONES_ABIERTAS;
  }

  return true;
}

/* ============================
   UTILIDADES LOGOUT
============================ */
function closeAllModalsAndMedia() {
  const modals = [
    document.getElementById("modalParticipante"),
    document.getElementById("modalCategoria"),
    document.getElementById("videoLightbox")
  ];
  modals.forEach(m => { if (m) m.style.display = "none"; });

  const v = document.getElementById("lightboxVideo");
  if (v) {
    try { v.pause(); } catch {}
    v.removeAttribute("src");
    v.removeAttribute("poster");
    v.load?.();
  }

  document.body.style.overflow = "";
}

function stopAllInlineVideos(scope = document) {
  scope.querySelectorAll("video").forEach(vid => {
    try { vid.pause(); } catch {}
    const src = vid.getAttribute("src");
    if (src) {
      vid.removeAttribute("src");
      vid.load?.();
    }
  });
}

function hideAllSectionsExceptLogin() {
  document.querySelectorAll(".seccion").forEach(s => s.style.display = "none");

  const login = document.getElementById("login");
  login.style.display = "block";

  document.getElementById("loginUser").value = "";
  document.getElementById("loginPass").value = "";
  document.getElementById("loginError").style.display = "none";
}

function resetUrlAndScroll() {
  if (history.pushState) {
    const clean = location.pathname;
    history.pushState(null, "", clean);
  }
  window.scrollTo({ top: 0, behavior: "auto" });
  document.activeElement?.blur?.();
}

/* ============================
   LOGOUT
============================ */
async function logout() {

  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error cerrando sesión:", error);
  }

  localStorage.removeItem("usuarioLogueado");

  document.getElementById("perfilUsuario").style.display = "none";

  closeAllModalsAndMedia();
  stopAllInlineVideos();

  document.getElementById("appContent").style.display = "none";

  hideAllSectionsExceptLogin();

  resetUrlAndScroll();
}

document.getElementById("perfilUsuario")?.addEventListener("click", () => {
  if (confirm("¿Cerrar sesión?")) logout();
});

/* ============================
   NAVEGACIÓN ENTRE SECCIONES
============================ */
function mostrarSeccion(seccion) {


  if (!puedeVerSeccion(seccion)) {
  mostrarSeccion("inicio");
  return;
}

  const necesitaLogin = !["login","inicio","participantes","categorias"].includes(seccion);
  const user = localStorage.getItem("usuarioLogueado");

  if (necesitaLogin && !user) seccion = "login";

  // mostrar/ocultar cascada imágenes laterales
  const leftHero  = document.querySelector(".hero-marquee.izquierda");
  const rightHero = document.querySelector(".hero-marquee.derecha");

  if (leftHero && rightHero) {
    if (seccion === "inicio") {
      leftHero.style.display = "block";
      rightHero.style.display = "block";
    } else {
      leftHero.style.display = "none";
      rightHero.style.display = "none";
    }
  }

  document.querySelectorAll(".seccion").forEach(s => s.style.display = "none");
  document.getElementById(seccion).style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (seccion === "login") {
    document.getElementById("loginError").style.display = "none";
    document.getElementById("loginUser").value = "";
    document.getElementById("loginPass").value = "";
  }

  if (seccion === "resultados") cargarResultados?.();
}

/* ============================
   SESIÓN RECORDADA
============================ */
onAuthStateChanged(auth, async (firebaseUser) => {

  if (firebaseUser) {

    const nombre = Object.keys(loginMap).find(
      nombre => loginMap[nombre].email === firebaseUser.email
    );

    if (!nombre) {
      await signOut(auth);
      localStorage.removeItem("usuarioLogueado");
      return;
    }

    localStorage.setItem("usuarioLogueado", nombre);

    mostrarPerfil(nombre);
    controlarAccesoResultados();
    controlarSeccionesCerradas();

    document.getElementById("login").style.display = "none";
    document.getElementById("appContent").style.display = "block";

    mostrarSeccion("inicio");

  } else {

    localStorage.removeItem("usuarioLogueado");

    document.getElementById("login").style.display = "block";
    document.getElementById("appContent").style.display = "none";
  }

});


/* ============================
   VIDEO LIGHTBOX — CIERRE HARD
============================ */
window.closeVideoLightboxHard = function () {
  const modal = document.getElementById("videoLightbox");
  const video = document.getElementById("lightboxVideo");
  if (!modal || !video) return;

  try { video.pause(); } catch {}

  video.removeAttribute("src");
  video.removeAttribute("poster");
  video.load?.();

  modal.hidden = true;
  document.body.style.overflow = "";
};

/* ============================
   VIDEO LIGHTBOX — LISTENERS
============================ */
(() => {
  const modal = document.getElementById("videoLightbox");
  if (!modal || modal.dataset.bound) return; 
  modal.dataset.bound = "1";

  const video = document.getElementById("lightboxVideo");

  function closeVideoLightbox() {
    try { video.pause(); } catch {}
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load?.();
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  // Cerrar al hacer clic fuera
  modal.addEventListener("click", (e) => {
    if (e.target.id === "videoLightbox") closeVideoLightbox();
  });

  // Evitar cierre al clicar dentro del modal
  modal.querySelector(".video-modal__inner")?.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  // Botón X
  modal.querySelector(".video-modal__close")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeVideoLightbox();
  });

  // Tecla ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeVideoLightbox();
  });
})();


/* ============================================
   INICIO — FOTOS HORIZONTALES ARRIBA Y ABAJO
============================================ */
(function () {

  const TOTAL_FOTOS = 85;

  /* Si alguna foto tiene una extensión distinta,
     la ponemos aquí.
     Todas por defecto serán .jpeg */
  const EXTENSIONES_ESPECIALES = {
    21: ".jpg"
  };

  function obtenerRutaFoto(numero) {
    const extension =
      EXTENSIONES_ESPECIALES[numero] || ".jpeg";

    return `fotos/login/foto${numero}${extension}`;
  }

  /* Lista completa de fotos: foto1 ... foto85 */
  const TODAS_LAS_FOTOS = Array.from(
    { length: TOTAL_FOTOS },
    (_, i) => obtenerRutaFoto(i + 1)
  );

  /* Mezcla aleatoria */
  function mezclar(fotos) {
    const copia = [...fotos];

    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia;
  }

  /* Reparte las fotos mezcladas entre arriba y abajo
     para que queden salteadas */
  function repartirFotos(fotos) {
    const mezcladas = mezclar(fotos);

    const arriba = [];
    const abajo = [];

    mezcladas.forEach((foto, indice) => {
      if (indice % 2 === 0) {
        arriba.push(foto);
      } else {
        abajo.push(foto);
      }
    });

    return { arriba, abajo };
  }

  /* Construye una fila de fotografías */
  function crearGrupo(fotos) {
    const grupo = document.createElement("div");
    grupo.className = "hero-photo-group";

    fotos.forEach(src => {
      const marco = document.createElement("div");
      marco.className = "hero-polaroid";

      const imagen = document.createElement("img");
      imagen.src = src;
      imagen.alt = "";
      imagen.loading = "lazy";
      imagen.decoding = "async";
      marco.appendChild(imagen);
      grupo.appendChild(marco);
    });

    return grupo;
  }

  /* Rellena una cinta con dos grupos idénticos
     para conseguir un desplazamiento infinito */
  function crearCinta(selector, fotos) {
    const escenario = document.querySelector(
      selector + " .hero-stage"
    );

    if (!escenario) return;

    escenario.replaceChildren();

    const primerGrupo = crearGrupo(fotos);
    const segundoGrupo = crearGrupo(fotos);

    segundoGrupo.setAttribute("aria-hidden", "true");

    escenario.appendChild(primerGrupo);
    escenario.appendChild(segundoGrupo);
  }

  function iniciarCintas() {

    // Elegimos 36 fotos aleatorias de las 85 disponibles
    const fotosElegidas =
      mezclar(TODAS_LAS_FOTOS).slice(0, 36);

    const { arriba, abajo } =
      repartirFotos(fotosElegidas);

    crearCinta(".hero-strip-top", arriba);
    crearCinta(".hero-strip-bottom", abajo);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      iniciarCintas
    );
  } else {
    iniciarCintas();
  }

})();


// IDs seguros para Firestore
function safeIdPart(str) {
  return encodeURIComponent(String(str).replaceAll('/', '_'));
}


/* ============================================
   CICLO GENERAL DE VOTACIONES
============================================ */
const CONFIG_DOC = doc(db, "config", "estado");

async function getCicloActual() {
  const snap = await getDoc(CONFIG_DOC);
  if (!snap.exists()) {
    await setDoc(CONFIG_DOC, { ciclo: 1 });
    return 1;
  }
  const data = snap.data();
  return typeof data.ciclo === "number" ? data.ciclo : 1;
}

async function aumentarCiclo() {
  const ciclo = await getCicloActual();
  try {
    await updateDoc(CONFIG_DOC, { ciclo: ciclo + 1 });
  } catch {
    await setDoc(CONFIG_DOC, { ciclo: ciclo + 1 });
  }
  return ciclo + 1;
}


/* ============================================
   CAMBIO DE SECCIÓN
============================================ */
window.mostrarSeccion = async function (seccion) {

  // Bloqueo de secciones cerradas
  if (!puedeVerSeccion(seccion)) {
    seccion = "inicio";
  }

  // Bloqueo por login
  const necesitaLogin = !["login","inicio","participantes","categorias"]
    .includes(seccion);

  const user = localStorage.getItem("usuarioLogueado");

  if (necesitaLogin && !user) {
    seccion = "login";
  }


  // Ocultar todas y mostrar la seleccionada
  document.querySelectorAll(".seccion").forEach(sec => sec.style.display = "none");
  const destino = document.getElementById(seccion);
  if (destino) destino.style.display = "block";

  // Scroll top
  window.scrollTo({ top: 0, behavior: "smooth" });

  // NOMINACIONES POR LOTES
    if (seccion === "votacion-nominados") {

      await sincronizarLoteActivo();

      renderNominadosPorLotes();

    if (window.actualizarEstadoBotonNominaciones)
      await window.actualizarEstadoBotonNominaciones();

    if (typeof enhanceCategoryHeaders === "function")
      enhanceCategoryHeaders();
  }

  // RESULTADOS
  if (seccion === "resultados" && typeof cargarResultados === "function") {
    cargarResultados();
  }

  // TU VOTACIÓN
  if (seccion === "tu-votacion" && typeof cargarTuVotacion === "function") {
    cargarTuVotacion();
  }

  // VOTACIÓN FINAL
if (seccion === "votacion") {

  await sincronizarLoteVotacionActivo();

  pintarVotacion();

}

  // Estilos especiales para la pestaña "votacion"
  if (seccion === "votacion") {
    document.body.classList.add("tab-votacion");
  } else {
    document.body.classList.remove("tab-votacion");
  }

  // Botón de votar
  if (seccion === "votacion" && window.actualizarEstadoBotonVotacion) {
    await window.actualizarEstadoBotonVotacion();
  }
};
/* ============================================
   TU VOTACIÓN — CARGA DE VOTOS Y NOMINACIONES
============================================ */

async function cargarTuVotacion() {
  const user = localStorage.getItem("usuarioLogueado");
  const sec       = document.getElementById("tu-votacion");
  const boxSimple = document.getElementById("tuVotacion-simple");
  const boxNom    = document.getElementById("tuVotacion-nominaciones");
  const emptyBox  = document.getElementById("tuVotacion-empty");
  const subtitle  = document.getElementById("tuVotacion-subtitle");

  if (!sec || !boxSimple || !boxNom || !emptyBox) return;

  // Si no hay login → manda a login
  if (!user) {
    subtitle.textContent  = "";
    boxSimple.innerHTML   = "";
    boxNom.innerHTML      = "";
    emptyBox.style.display = "block";
    emptyBox.textContent   = "Debes iniciar sesión para ver tu votación.";
    mostrarSeccion("login");
    return;
  }

  // Estado inicial
  boxSimple.innerHTML  = "<p>Cargando…</p>";
  boxNom.innerHTML      = "<p>Cargando…</p>";
  emptyBox.style.display = "none";
  subtitle.textContent = `Usuario: ${user}`;

  try {
   /* ============================================
   1) VOTACIÓN FINAL — JOSEMARI III 2026
============================================= */

const firebaseUserVotacion = auth.currentUser;

if (!firebaseUserVotacion) {

  boxSimple.innerHTML =
    "<p>No hay votos registrados aún.</p>";

} else {

  const uid = firebaseUserVotacion.uid;
  const votosFinales = {};

  for (let lote = 1; lote <= 3; lote++) {

    const referencia = doc(
      db,
      "votaciones_finales_2026",
      uid,
      "lotes",
      `lote_${lote}`
    );

    const snap = await getDoc(referencia);

    if (!snap.exists()) continue;

    const data = snap.data() || {};
    const votos = data.votos || {};

    Object.entries(votos).forEach(([categoria, voto]) => {
      votosFinales[categoria] = voto;
    });
  }

  if (Object.keys(votosFinales).length === 0) {

    boxSimple.innerHTML =
      "<p>No hay votos registrados aún.</p>";

  } else {

    const bloque = document.createElement("div");
bloque.className = "mis-votos-final";

const titulo = document.createElement("h3");
titulo.textContent = "🗳️ Votación Final";
bloque.appendChild(titulo);

Object.entries(votosFinales)
  .sort(([a], [b]) => a.localeCompare(b, "es"))
  .forEach(([categoria, voto]) => {

    const tarjeta = document.createElement("div");
    tarjeta.className = "mi-voto-card";

    tarjeta.innerHTML = `
      <div class="mi-voto-categoria">${categoria}</div>
      <div class="mi-voto-eleccion">${voto}</div>
    `;

    bloque.appendChild(tarjeta);
  });

boxSimple.innerHTML = "";
boxSimple.appendChild(bloque);
  }
}



    /* ============================================
   2) NOMINACIONES — JOSEMARI III 2026
============================================= */

const firebaseUser = auth.currentUser;

if (!firebaseUser) {
  boxNom.innerHTML = "<p>No has enviado nominaciones aún.</p>";
} else {

  const uid = firebaseUser.uid;
  const porCat = {};

  // Leer individualmente los 6 lotes del usuario.
  // Así funciona con las reglas actuales de Firestore.
  for (let lote = 1; lote <= 6; lote++) {

    const referencia = doc(
      db,
      "nominaciones_2026",
      uid,
      "lotes",
      `lote_${lote}`
    );

    const snap = await getDoc(referencia);

    if (!snap.exists()) continue;

    const data = snap.data() || {};
    const votos = data.votos || {};

    Object.entries(votos).forEach(([categoria, nominados]) => {
      porCat[categoria] = Array.isArray(nominados)
        ? nominados
        : [];
    });
  }

  if (Object.keys(porCat).length === 0) {

    boxNom.innerHTML =
      "<p>No has enviado nominaciones aún.</p>";

  } else {

    const frag = document.createDocumentFragment();

    Object.entries(porCat)
      .sort(([a], [b]) => a.localeCompare(b, "es"))
      .forEach(([categoria, nominados]) => {

        const wrap = document.createElement("div");

        const h4 = document.createElement("h4");
        h4.textContent = categoria;

        const ul = document.createElement("ul");

        (nominados.length
          ? nominados
          : ["(sin nombres)"]
        ).forEach(n => {

          const li = document.createElement("li");
          li.textContent = n;
          ul.appendChild(li);

        });

        wrap.appendChild(h4);
        wrap.appendChild(ul);
        frag.appendChild(wrap);
      });

    boxNom.innerHTML = "";
    const tituloNominaciones = document.createElement("h3");
tituloNominaciones.textContent = "🏅 Mis nominaciones";
tituloNominaciones.style.marginTop = "28px";
tituloNominaciones.style.marginBottom = "16px";

boxNom.appendChild(tituloNominaciones);
    boxNom.appendChild(frag);
  }
}


    /* ============================================
       3) ¿Está todo vacío?
    ============================================= */
    const vacioSimple = boxSimple.textContent.includes("No hay votos");
    const vacioNom    = boxNom.textContent.includes("No has enviado nominaciones");

    emptyBox.style.display = (vacioSimple && vacioNom) ? "block" : "none";

  } catch (e) {
    console.error("Error cargando 'Tu votación':", e);
    boxSimple.innerHTML = "<p>Error cargando tus votos.</p>";
    boxNom.innerHTML    = "<p>Error cargando tus nominaciones.</p>";
  }
}
/* ============================================
   REFRESCAR "TU VOTACIÓN"
============================================ */

const btnRefresh = document.getElementById("tuVotacion-refresh");
if (btnRefresh && !btnRefresh.dataset.bound) {
  btnRefresh.dataset.bound = "1";
  btnRefresh.addEventListener("click", cargarTuVotacion);
}

// Exponer función al window
window.cargarTuVotacion = cargarTuVotacion;


/* ============================================
   CABECERAS CON IMAGEN PARA CADA CATEGORÍA
============================================ */

const DEFAULT_PLACA = "fotos/placa-default.png";

const categoryImages = {

  // DÍA 1
  "Mejor jugador de pádel del año": "fotos/mejorpadelista.png",
  "Peor Playus del año": "fotos/peorplayus.png",
  "Correa del Año": "fotos/correa.png",
  "Viajero del año": "fotos/viajero.png",
  "Llorón del año": "fotos/lloron.png",

  // DÍA 2
  "Absolute Cinema del Año": "fotos/absolutecinema.png",
  "Fiestero del año": "fotos/fiestero.png",
  "Borrachera del año": "fotos/borrachera.png",
  "Picado del año": "fotos/picado.png",
  "Princeso del año": "fotos/princeso.png",

  // DÍA 3
  "Huella Digital": "fotos/huella.png",
  "Mensaje del año": "fotos/mensaje.png",
  "Sticker del año": "fotos/sticker.png",
  "Outfit del año": "fotos/outfit.png",
  "Objeto del año": "fotos/objeto.png",

  // DÍA 4
  "Mejor personaje fuera de CT del año": "fotos/personaje.png",
  "Enemigo del año": "fotos/enemigo.png",
  "Palabra/Frase del año": "fotos/palabra.png",
  "Mote del año": "fotos/mote.png",
  "Broma del año": "fotos/broma.png",

  // DÍA 5
  "Fail del año": "fotos/fail.png",
  "Autistada del año": "fotos/autistada.png",
  "Fiesta del año": "fotos/fiesta.png",
  "Foto del año": "fotos/foto.png",
  "Video del año": "fotos/video.png",

  // DÍA 6
  "Peor momento del año": "fotos/peormomento.png",
  "Revelación del año": "fotos/revelacion.png",
  "Mejor momento del año": "fotos/mejormomento.png",
  "Decepción del año": "fotos/decepcion.png",
  "MVP del año": "fotos/mvp.png"

};


/* ============================================
   FUNCIÓN PARA INSERTAR CABECERAS CON IMAGEN
============================================ */

function enhanceCategoryHeaders() {
  const wrap = document.getElementById("nominadosWrapper");
  if (!wrap) return;

  // Permite re-ejecutarlo cada vez que se cambia lote
  delete wrap.dataset.headersEnhanced;
  if (wrap.dataset.headersEnhanced === "1") return;

  wrap.querySelectorAll(":scope > h2").forEach(h2 => {
    const titulo = h2.textContent.trim();

    // Si ya está transformado, no repetir
    if (h2.closest(".cat-header")) return;

    const imgSrc = categoryImages[titulo] || DEFAULT_PLACA;

    const p = (h2.nextElementSibling && h2.nextElementSibling.tagName === "P")
      ? h2.nextElementSibling
      : null;

    const header = document.createElement("div");
    header.className = "cat-header";

    const img = document.createElement("img");
    img.className = "cat-badge";
    img.src = imgSrc;
    img.alt = titulo;

    const wrapTitle = document.createElement("div");
    wrapTitle.className = "title-group";
    wrapTitle.appendChild(h2.cloneNode(true));
    if (p) wrapTitle.appendChild(p.cloneNode(true));

    header.appendChild(img);
    header.appendChild(wrapTitle);

    // Insertar cabecera completa antes del viejo h2
    h2.parentNode.insertBefore(header, h2);

    if (p) p.remove();
    h2.remove();
  });

  wrap.dataset.headersEnhanced = "1";
}
/* ============================================
   VOTACIÓN FINAL — 3 LOTES x 10 CATEGORÍAS
   (igual que las nominaciones)
============================================ */

/**
 * Aquí defines los FINALISTAS de cada categoría.
 * Por ahora las dejo vacías para que tú pongas los 4 nominados finales
 * de cada una (nombre + foto).
 *
 * Ejemplo de una categoría:
 *
 * "Viajero/a del año": [
 *   { nombre: "Finalista 1", foto: "fotos/finalistas/viajero1.jpeg" },
 *   { nombre: "Finalista 2", foto: "fotos/finalistas/viajero2.jpeg" },
 *   { nombre: "Finalista 3", foto: "fotos/finalistas/viajero3.jpeg" },
 *   { nombre: "Finalista 4", foto: "fotos/finalistas/viajero4.jpeg" }
 * ],
 */

const CATEGORIAS_VOTACION = {

  "Mejor jugador de pádel del año": [
  { nombre: "Gamepro", foto: "fotos/gamepro.jpeg" },
  { nombre: "Lab El Viejo", foto: "fotos/labrada.jpeg" },
  { nombre: "Toñaco", foto: "fotos/marco.jpeg" },
  { nombre: "Ivanpechotes", foto: "fotos/ivanp.jpeg" }
],

"Peor Playus del año": [
  { nombre: "Almansa", foto: "fotos/ines.jpeg" },
  { nombre: "Asieras", foto: "fotos/asieras.jpeg" },
  { nombre: "Gamepro", foto: "fotos/gamepro.jpeg" },
  { nombre: "Lusilu", foto: "fotos/Lucia.jpeg" }
],

"Correa del Año": [
  { nombre: "Hugo y el Popeyes", foto: "fotos/correa/hugo.png" },
  { nombre: "Labrada y el TFG", foto: "fotos/correa/labrada.png" },
  { nombre: "Dani y el Ejército", foto: "fotos/correa/dani.png" },
  { nombre: "Ines y caminos", foto: "fotos/correa/ines.png" }
],

"Viajero del año": [
  { nombre: "Asieras", foto: "fotos/asieras.jpeg" },
  { nombre: "Poru", foto: "fotos/Poru.jpeg" },
  { nombre: "Lab el Viejo", foto: "fotos/labrada.jpeg" },
  { nombre: "Darawayas", foto: "fotos/dario.jpeg" }
],

"Llorón del año": [
  { nombre: "Poru", foto: "fotos/Poru.jpeg" },
  { nombre: "Toñaco", foto: "fotos/marco.jpeg" },
  { nombre: "El Enano", foto: "fotos/fervico.jpeg" },
  { nombre: "Kastor", foto: "fotos/mario.jpeg" }
],

"Absolute Cinema del Año": [
  { nombre: "Absolute Quegas", foto: "fotos/absolute cinema/poru.jpeg" },
  { nombre: "Absolute Battles", foto: "fotos/absolute cinema/batallas.jpeg" },
  { nombre: "Absolute Asier", foto: "fotos/absolute cinema/asier.jpeg" },
  { nombre: "Absolute My Bad", foto: "fotos/absolute cinema/ivanpe.jpeg" }
],

"Fiestero del año": [
  { nombre: "Asieras", foto: "fotos/asieras.jpeg" },
  { nombre: "Ikardo", foto: "fotos/iker.jpeg" },
  { nombre: "Gamepro", foto: "fotos/gamepro.jpeg" },
  { nombre: "Rulillas", foto: "fotos/rulillas.jpeg" }
],

"Borrachera del año": [
  { nombre: "No Mas Tequila, Por Favor (Labrada)", foto: "fotos/borrachera/labrada.jpeg" },
  { nombre: "Abrazado al Retrete (Gamepro)", foto: "fotos/borrachera/hugo.jpeg" },
  { nombre: "La palmera Ropax (Poru)", foto: "fotos/borrachera/poru.jpeg" },
  { nombre: "Sin pantalones (Ivanpe)", foto: "fotos/borrachera/ivanpe.jpeg" }
],

"Picado del año": [
  { nombre: "El Enano", foto: "fotos/fervico.jpeg" },
  { nombre: "Kastor", foto: "fotos/mario.jpeg" },
  { nombre: "Manolo", foto: "fotos/manu.jpeg" },
  { nombre: "Ivanpechotes", foto: "fotos/ivanp.jpeg" }
],

"Princeso del año": [
  { nombre: "Rulillas", foto: "fotos/rulillas.jpeg" },
  { nombre: "Lab el Viejo", foto: "fotos/labrada.jpeg" },
  { nombre: "Toñaco", foto: "fotos/marco.jpeg" },
  { nombre: "El Enano", foto: "fotos/fervico.jpeg" }
],

    // LOTE FINAL 2
"Huella Digital": [
  { nombre: "Que es lo que tienes yo no se", video: "fotos/huella digital/marioylab2.mp4", poster: "fotos/huella digital/marioylab2.jpeg" },
  { nombre: "Fer bollycao", foto: "fotos/huella digital/fer.jpeg" },
  { nombre: "Disney +", foto: "fotos/huella digital/marioylab1.jpeg" },
  { nombre: "DJ Rulas", foto: "fotos/huella digital/rulas.jpeg" }
],

"Mensaje del año": [
  { nombre: "Corto pero intenso (Lucia)", foto: "fotos/mensaje/lucia.jpeg" },
  { nombre: "TecladoPro (Dario)", foto: "fotos/mensaje/darioyhugo.jpeg" },
  { nombre: "Desayuno o merienda (Gamepro)", foto: "fotos/mensaje/hugo.jpeg" },
  { nombre: "FactouPro (Ines y Gamepro)", foto: "fotos/mensaje/hugo2.jpeg" }
],

"Sticker del año": [
  { nombre: "No Mas Tequila Por Favor", foto: "fotos/sticker/labrada.jpeg" },
  { nombre: "Poru Israelita", foto: "fotos/sticker/poru.jpeg" },
  { nombre: "Zipi Zape", foto: "fotos/sticker/hugo.jpeg" },
  { nombre: "Fer free compresas", foto: "fotos/sticker/fer.jpeg" }
],

"Outfit del año": [
  { nombre: "Los Popeyeros", foto: "fotos/outfit/popeyes.jpeg" },
  { nombre: "Ivanpe Electricista", foto: "fotos/outfit/ivanpe.jpeg" },
  { nombre: "El Abuelo Paco", foto: "fotos/outfit/poru.jpeg" },
  { nombre: "Los Renos", foto: "fotos/outfit/daniylabrada.jpeg" }
],

"Objeto del año": [
  { nombre: "Mesa de Mezclas de DJ Sistema", foto: "fotos/objeto/mesa.jpeg" },
  { nombre: "Mechero de Gamepro", foto: "fotos/objeto/mechero.jpeg" },
  { nombre: "Balon de Canarias", foto: "fotos/objeto/balon.jpeg" },
  { nombre: "Manolo-Pinto (Alienigena)", foto: "fotos/objeto/manolo.jpeg" }
],

"Mejor personaje fuera de CT del año": [
  { nombre: "Luisli", foto: "fotos/perosnajes/luisli.jpeg" },
  { nombre: "Diego", foto: "fotos/perosnajes/diego.jpeg" },
  { nombre: "Angel Madrid (Simba)", foto: "fotos/perosnajes/angel.jpeg" },
  { nombre: "Carmen López", foto: "fotos/perosnajes/carmen.jpeg" }
],

"Enemigo del año": [
  { nombre: "DJ Sistema", foto: "fotos/perosnajes/djsistema.jpeg" },
  { nombre: "Yoryo", foto: "fotos/perosnajes/yoryo.jpeg" },
  { nombre: "Roman", foto: "fotos/perosnajes/roman.jpeg" },
  { nombre: "Adriyus", foto: "fotos/perosnajes/adriyus.jpeg" }
],

"Palabra/Frase del año": [
  { nombre: "Raskyperro", foto: "fotos/palabra/raskiperro.png" },
  { nombre: "Mai Bat", foto: "fotos/palabra/mai.png" },
  { nombre: "No me godas", foto: "fotos/palabra/godas.png" },
  { nombre: "Imposible, Imposible", foto: "fotos/palabra/imposible.png" }
],

"Mote del año": [
  { nombre: "CachondoPro y PolloPro", foto: "fotos/mote/hugo.png" },
  { nombre: "Simba", foto: "fotos/mote/simba.jpg" },
  { nombre: "Sushi", foto: "fotos/mote/sushi.jpg" },
  { nombre: "Mojadin", foto: "fotos/mote/mojadin.png" }
],

"Broma del año": [
  { nombre: "Compra Entradas Alvama Ice (Ropas)", foto: "fotos/broma/alvama.jpg" },
  { nombre: "Bajada pantalones Canarias", foto: "fotos/broma/pantalon.jpg" },
  { nombre: "Tatoo Poru", foto: "fotos/broma/tatu.jpeg" },
  { nombre: "Yinkana Camisetas Fer", foto: "fotos/broma/yinkana.jpeg" }
],

  // LOTE FINAL 3
"Fail del año": [
  { nombre: "Guayadeque", foto: "fotos/fail/restaurante.jpg" },
  { nombre: "Pantalones rotos de Ivanpe", foto: "fotos/fail/pantalones.png" },
  { nombre: "CharcoPro en los karts", foto: "fotos/fail/charco.jpeg" },
  { nombre: "Concurso de Burguers Fallido", foto: "fotos/fail/burguer.jpeg" }
],

"Autistada del año": [
  { nombre: "Tik Tok Quevedo", video: "fotos/autistada/quevedo.mp4", poster: "fotos/autistada/quevedo.jpeg" },
  { nombre: "Regalos Fervi, Lab, Ivanp y Marioda", foto: "fotos/autistada/regalos.png" },
  { nombre: "Marco en Canarias", foto: "fotos/autistada/canarias.png" },
  { nombre: "Tribu mierdoso de conductores", foto: "fotos/autistada/tribu.png" }
],

"Fiesta del año": [
  { nombre: "Proyecto Y", foto: "fotos/fiesta/proyecto.jpeg" },
  { nombre: "Arena Negra", foto: "fotos/fiesta/arena.jpeg" },
  { nombre: "Carnavales", foto: "fotos/fiesta/carnaval.jpeg" },
  { nombre: "Nochevieja", foto: "fotos/fiesta/nochevieja.jpeg" }
],

"Foto del año": [
  { nombre: "Qloo Durmiente", foto: "fotos/fotos/marco.jpeg" },
  { nombre: "Columnas", foto: "fotos/fotos/columna.jpeg" },
  { nombre: "Las lagrimas de Iker", foto: "fotos/fotos/iker.jpeg" },
  { nombre: "Pinguinos culeros", foto: "fotos/fotos/pinguinos.jpeg" }
],

"Video del año": [
  { nombre: "Nazis borrachos", video: "videos/nazi.mp4", poster: "videos/posters/nazi.jpeg" },
  { nombre: "Vuelta Lesiva Canarias", video: "videos/cochecanarias.mp4", poster: "videos/posters/vuelta.jpeg" },
  { nombre: "Instagram/Realidad", video: "videos/quijote.mp4", poster: "videos/posters/quijote.jpeg" },
  { nombre: "Pay to Lose", video: "videos/pay.mp4", poster: "videos/posters/pay.jpeg" }
],

"Peor momento del año": [
  { nombre: "DJ Sistema estafador", foto: "fotos/p_momento/djsistema.png" },
  { nombre: "Coche Volcado en Canarias", foto: "fotos/p_momento/coche.jpeg" },
  { nombre: "Coche Vuelta Canarias", foto: "fotos/p_momento/vuelta.jpeg" },
  { nombre: "Lucia y el cristal que se clavo en Pandorga", foto: "fotos/p_momento/herida.png" }
],

"Revelación del año": [
  { nombre: "Lusilu", foto: "fotos/Lucia.jpeg" },
  { nombre: "Poru", foto: "fotos/Poru.jpeg" },
  { nombre: "Ikardo", foto: "fotos/iker.jpeg" },
  { nombre: "Gamepro", foto: "fotos/gamepro.jpeg" }
],

"Mejor momento del año": [
  { nombre: "Mundial España", foto: "fotos/m_momento/españa.jpeg" },
  { nombre: "Lanzamiento de Hielos en Canarias", foto: "fotos/m_momento/hielos.jpeg" },
  { nombre: "Carrera Dunas", foto: "fotos/m_momento/dunas.jpeg" },
  { nombre: "Casa de María Previa Carnaval", foto: "fotos/m_momento/abuelas.jpeg" }
],

"Decepción del año": [
  { nombre: "El Enano", foto: "fotos/fervico.jpeg" },
  { nombre: "Toñaco", foto: "fotos/marco.jpeg" },
  { nombre: "Lab El Viejo", foto: "fotos/labrada.jpeg" },
  { nombre: "DaniGG", foto: "fotos/dani.jpeg" }
],

"MVP del año": [
  { nombre: "Gamepro", foto: "fotos/gamepro.jpeg" },
  { nombre: "Poru", foto: "fotos/Poru.jpeg" },
  { nombre: "Asieras", foto: "fotos/asieras.jpeg" },
  { nombre: "Rulillas", foto: "fotos/rulillas.jpeg" },
  { nombre: "Lusilu", foto: "fotos/Lucia.jpeg" },
  { nombre: "Darawayas", foto: "fotos/dario.jpeg" }
]
  
};


/* ============================
   LOTES PARA LA VOTACIÓN FINAL
   (mismas 3x10 categorías que las nominaciones)
============================ */

const LOTE_VOTACION_1 = [
  "Mejor jugador de pádel del año",
  "Peor Playus del año",
  "Correa del Año",
  "Viajero del año",
  "Llorón del año",
  "Absolute Cinema del Año",
  "Fiestero del año",
  "Borrachera del año",
  "Picado del año",
  "Princeso del año"
];

const LOTE_VOTACION_2 = [
  "Huella Digital",
  "Mensaje del año",
  "Sticker del año",
  "Outfit del año",
  "Objeto del año",
  "Mejor personaje fuera de CT del año",
  "Enemigo del año",
  "Palabra/Frase del año",
  "Mote del año",
  "Broma del año"
];

const LOTE_VOTACION_3 = [
  "Fail del año",
  "Autistada del año",
  "Fiesta del año",
  "Foto del año",
  "Video del año",
  "Peor momento del año",
  "Revelación del año",
  "Mejor momento del año",
  "Decepción del año",
  "MVP del año"
];

const LOTES_VOTACION = [LOTE_VOTACION_1, LOTE_VOTACION_2, LOTE_VOTACION_3];

// 👇 Lote activo de la VOTACIÓN FINAL (1, 2 o 3)
// Cambias este número cuando quieras pasar de lote.
let LOTE_VOTACION_ACTIVO = null;
async function sincronizarLoteVotacionActivo() {


  const snap = await getDocs(
    collection(db, "lotes_votacion_final_2026")
  );

  const lotesAbiertos = [];

  snap.forEach(docSnap => {

    const data = docSnap.data();

    const match =
      docSnap.id.match(/^lote_([1-3])$/);

    if (
      data.abierto === true &&
      match
    ) {
      lotesAbiertos.push(
        Number(match[1])
      );
    }

  });

  if (lotesAbiertos.length === 1) {

    LOTE_VOTACION_ACTIVO = lotesAbiertos[0];

  } else {

    LOTE_VOTACION_ACTIVO = null;

    if (lotesAbiertos.length > 1) {
      console.error(
        "ERROR: hay varios lotes de votación final abiertos:",
        lotesAbiertos
      );
    }

  }

  return LOTE_VOTACION_ACTIVO;
}

// Devuelve el lote actual de la votación final
function getLoteVotacionActual() {
  return LOTE_VOTACION_ACTIVO;
}

/* ============================================
   GENERADOR DE TARJETAS DE VOTACIÓN (POR LOTE)
============================================ */

const votacionWrapper = document.getElementById("votacionWrapper");
const votosSeleccionados = {}; // {categoria: nombre}

function pintarVotacion() {
  if (!votacionWrapper) return;

  // Limpiar selección anterior
  for (const cat in votosSeleccionados) {
    delete votosSeleccionados[cat];
  }

  votacionWrapper.innerHTML = "";

  const loteActual = getLoteVotacionActual();
  if (loteActual === null) {

  votacionWrapper.innerHTML = "";

  const aviso = document.createElement("div");
  aviso.className = "lote-separador";
  aviso.textContent = "🔒 No hay ningún lote de votación final abierto ahora mismo.";

  votacionWrapper.appendChild(aviso);

  return;
}
  const indice = loteActual - 1;
  const categoriasDelLote = LOTES_VOTACION[indice] || [];

  categoriasDelLote.forEach((categoria) => {
    const nominados = CATEGORIAS_VOTACION[categoria];

    // Si esta categoría aún no tiene finalistas definidos, la saltamos
    if (!Array.isArray(nominados) || nominados.length === 0) return;

    // ===== CABECERA CON FOTO (igual estilo que nominaciones) =====
    const header = document.createElement("div");
    header.className = "cat-header";

    const img = document.createElement("img");
    img.className = "cat-badge";
    img.src = categoryImages[categoria] || DEFAULT_PLACA;
    img.alt = categoria;

    const titleWrap = document.createElement("div");
titleWrap.className = "title-group";

const h2 = document.createElement("h2");
h2.textContent = categoria;

const p = document.createElement("p");
p.innerHTML = `Selecciona exactamente <strong>1</strong> finalista.`;

titleWrap.appendChild(h2);
titleWrap.appendChild(p);

header.appendChild(img);
header.appendChild(titleWrap);

    // ===== GRID DE NOMINADOS =====
    const grid = document.createElement("div");
    grid.className = "grid-nominados";

    nominados.forEach((nom) => {
      const card = document.createElement("div");
      card.className = "nominado";
      card.dataset.nombre = nom.nombre;
      card.dataset.categoria = categoria;

      // --- Media (foto o vídeo) ---
      let mediaHTML = "";

      if (nom.video) {
        mediaHTML = `
          <video
            src="${nom.video}"
            poster="${nom.poster || ""}"
            muted
            playsinline
            preload="metadata"
          ></video>
        `;
      } else {
        mediaHTML = `
          <img src="${nom.foto}" alt="${nom.nombre}">
        `;
      }

      card.innerHTML = `
        ${mediaHTML}
        <span>${nom.nombre}</span>
      `;

      // Botón lupa para vídeos
      if (nom.video) {
        const btn = document.createElement("div");
        btn.className = "btn-expand";
        btn.setAttribute("role","button");
        btn.title = "Ver en grande";

        btn.innerHTML = `
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
            <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85zm-5.242 1.656a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/>
          </svg>
        `;

        btn.addEventListener("click", (e) => {
          e.stopPropagation();

          openVideoLightbox({
            src: nom.video,
            poster: nom.poster,
            startAt: 0,
            autoPlay: true
          });
        });

        card.appendChild(btn);
      }
      // 🔍 Botón lupa para IMÁGENES de "Mensaje del año" (votación final)
// 🔍 Botón lupa para IMÁGENES de "Mensaje del año" y "Foto del año" (votación final)
if (!nom.video && (categoria === "Mensaje del año" || categoria === "Foto del año") && nom.foto) {
        const btnZoom = document.createElement("div");
        btnZoom.className = "btn-zoom";
        btnZoom.setAttribute("role", "button");
        btnZoom.setAttribute("aria-label", "Ver imagen en grande");
        btnZoom.title = "Ver imagen en grande";

        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "18");
        svg.setAttribute("height", "18");
        svg.setAttribute("fill", "currentColor");
        svg.setAttribute("viewBox", "0 0 16 16");

        const path = document.createElementNS(svgNS, "path");
        path.setAttribute(
          "d",
          "M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85zm-5.242 1.656a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"
        );

        svg.appendChild(path);
        btnZoom.appendChild(svg);

        btnZoom.addEventListener("click", (e) => {
          e.stopPropagation();
          openImageLightbox(nom.foto, nom.nombre);
        });

        card.appendChild(btnZoom);
      }

      // Activar controles de vídeo
      wireLightboxForVideos(card);

      // SOLO 1 voto por categoría
      card.addEventListener("click", () => {
        const ya = card.classList.contains("selected");

        // Desmarcar todos los de esa categoría
        grid.querySelectorAll(".nominado")
            .forEach(c => c.classList.remove("selected"));

        if (ya) {
          delete votosSeleccionados[categoria];
        } else {
          card.classList.add("selected");
          votosSeleccionados[categoria] = nom.nombre;
        }
      });

      grid.appendChild(card);
    });

    // Añadir al wrapper en orden: cabecera + grid
    votacionWrapper.appendChild(header);
    votacionWrapper.appendChild(grid);
  });

  // Aviso "Próximamente lote X", igual que en nominaciones
  if (indice < LOTES_VOTACION.length - 1) {
    const sep = document.createElement("div");
    sep.className = "lote-separador";
    sep.textContent = `🔒 Próximamente: Lote ${loteActual + 1}`;
    votacionWrapper.appendChild(sep);
  }
}


// Pintamos al cargar
pintarVotacion();


/* ============================================
   ENVÍO A FIRESTORE (POR LOTE)
============================================ */

document.getElementById("enviarVotacion")?.addEventListener("click", async () => {

  const firebaseUser = auth.currentUser;

  if (!firebaseUser) {
    alert("Debes iniciar sesión para votar.");
    mostrarSeccion("login");
    return;
  }

  const usuario = Object.keys(loginMap).find(
    nombre => loginMap[nombre].email === firebaseUser.email
  );

  if (!usuario) {
    alert("La cuenta autenticada no es válida.");
    return;
  }

  const uid = firebaseUser.uid;

  const loteActual = getLoteVotacionActual();
  const loteId = `lote_${loteActual}`;

  const categoriasDelLote =
    LOTES_VOTACION[loteActual - 1] || [];

  const categoriasActivas = categoriasDelLote.filter(
    categoria =>
      Array.isArray(CATEGORIAS_VOTACION[categoria]) &&
      CATEGORIAS_VOTACION[categoria].length > 0
  );

  if (categoriasActivas.length === 0) {
    alert("Este lote todavía no tiene finalistas configurados.");
    return;
  }

  for (const categoria of categoriasActivas) {
    if (!votosSeleccionados[categoria]) {
      alert(`Te falta votar en: ${categoria}`);
      return;
    }
  }

  const votos = {};

  categoriasActivas.forEach(categoria => {
    votos[categoria] = votosSeleccionados[categoria];
  });

  const referencia = doc(
    db,
    "votaciones_finales_2026",
    uid,
    "lotes",
    loteId
  );

  try {

    const existente = await getDoc(referencia);

    if (existente.exists()) {
      alert(`Ya has enviado tu votación del Lote ${loteActual}.`);
      return;
    }

    await setDoc(referencia, {
      edicion: 2026,
      loteId,
      usuario,
      votos,
      enviadoEn: serverTimestamp()
    });

    alert(
      `✅ Tus votos del Lote ${loteActual} se han registrado correctamente.`
    );

    document
      .querySelectorAll("#votacionWrapper .nominado")
      .forEach(card => card.classList.remove("selected"));

    Object.keys(votosSeleccionados)
      .forEach(categoria => delete votosSeleccionados[categoria]);

    if (window.actualizarEstadoBotonVotacion) {
      await window.actualizarEstadoBotonVotacion();
    }

  } catch (err) {

    console.error("Error guardando votación final:", err);

    if (err?.code === "permission-denied") {
      alert(
        "No se ha podido guardar la votación. Puede que ya hayas enviado este lote."
      );
    } else {
      alert("❌ Error al guardar los votos.");
    }
  }

});


const CATEGORIAS_TODOS = [
  "Viajero del año",
  "Llorón del año",
  "Fiestero del año",
  "Picado del año",
  "Princeso del año",
  "Revelación del año",
  "Decepción del año",
  "MVP del año"
  
];

/* =======================================================
   NOMINADOS ESPECIALES 2026
   Aquí iremos metiendo las categorías que NO usen
   automáticamente a todos los participantes.
======================================================= */

const NOMINADOS_ESPECIALES = {

  "Mejor jugador de pádel del año": [
    { nombre: "Asieras",       foto: "fotos/asieras.jpeg" },
    { nombre: "Darawayas",     foto: "fotos/dario.jpeg" },
    { nombre: "Ivanpechotes",  foto: "fotos/ivanp.jpeg" },
    { nombre: "Lusilu",        foto: "fotos/Lucia.jpeg" },
    { nombre: "Toñaco",        foto: "fotos/marco.jpeg" },
    { nombre: "Manolo",        foto: "fotos/manu.jpeg" },
    { nombre: "Kastor",        foto: "fotos/mario.jpeg" },
    { nombre: "Gamepro",       foto: "fotos/gamepro.jpeg" },
    { nombre: "El Enano",      foto: "fotos/fervico.jpeg" },
    { nombre: "Poru",          foto: "fotos/Poru.jpeg" },
    { nombre: "Ikardo",        foto: "fotos/iker.jpeg" },
    { nombre: "Lab El Viejo",  foto: "fotos/labrada.jpeg" }
  ],

  "Peor Playus del año": [
    { nombre: "Asieras",      foto: "fotos/asieras.jpeg" },
    { nombre: "Rulillas",     foto: "fotos/rulillas.jpeg" },
    { nombre: "Darawayas",    foto: "fotos/dario.jpeg" },
    { nombre: "Lusilu",       foto: "fotos/Lucia.jpeg" },
    { nombre: "Almansa",      foto: "fotos/ines.jpeg" },
    { nombre: "Toñaco",       foto: "fotos/marco.jpeg" },
    { nombre: "Manolo",       foto: "fotos/manu.jpeg" },
    { nombre: "Kastor",       foto: "fotos/mario.jpeg" },
    { nombre: "Gamepro",      foto: "fotos/gamepro.jpeg" },
    { nombre: "El Enano",     foto: "fotos/fervico.jpeg" },
    { nombre: "Poru",         foto: "fotos/Poru.jpeg" },
    { nombre: "Lab El Viejo", foto: "fotos/labrada.jpeg" }
  ],

  "Correa del Año": [
    { nombre: "Hugo y el Popeyes", foto: "fotos/correa/hugo.png" },
    { nombre: "Dani y el Ejército", foto: "fotos/correa/dani.png" },
    { nombre: "Labrada y el TFG", foto: "fotos/correa/labrada.png" },
    { nombre: "Marco y los/as enfermeros/as", foto: "fotos/correa/marco.png" },
    { nombre: "Fer y Spiderman", foto: "fotos/correa/fer.png" },
    { nombre: "Ines y caminos", foto: "fotos/correa/ines.png" },
    { nombre: "Rulas y la Semana Santa", foto: "fotos/correa/rulas.png" },
    { nombre: "Manu y los estudios", foto: "fotos/correa/manu.png" },
    { nombre: "Dario y los quesitos", foto: "fotos/correa/dario.png" },
    { nombre: "Poru y el token de Fortnite", foto: "fotos/correa/poru.png" },
    { nombre: "Lucia y el GYM", foto: "fotos/correa/lucia.png" },
    { nombre: "Ivanpe y el Barsa", foto: "fotos/correa/ivanpe.png" },
    { nombre: "Maria y las de su uni", foto: "fotos/correa/maria.png" },
    { nombre: "Asier y Tomelloso", foto: "fotos/correa/asier.png" },
    { nombre: "Iker y hablar con tias en una fiesta", foto: "fotos/correa/iker.png" },
    { nombre: "Mario y el deporte", foto: "fotos/correa/mario.png" }
  ],

  "Absolute Cinema del Año": [
    { nombre: "Absolute Battles", foto: "fotos/absolute cinema/batallas.jpeg" },
    { nombre: "Absolute Carloja", foto: "fotos/absolute cinema/carloja.jpeg" },
    { nombre: "Absolute Poyoco", foto: "fotos/absolute cinema/marco.jpeg" },
    { nombre: "Absolute Senil", foto: "fotos/absolute cinema/labrada.jpeg" },
    { nombre: "Absolute Rulas", foto: "fotos/absolute cinema/rulas.jpeg" },
    { nombre: "Absolute Asier", foto: "fotos/absolute cinema/asier.jpeg" },
    { nombre: "Absolute My Bad", foto: "fotos/absolute cinema/ivanpe.jpeg" },
    { nombre: "Absolute Quegas", foto: "fotos/absolute cinema/poru.jpeg" },
    { nombre: "Absolute Iceman", foto: "fotos/absolute cinema/iceman.jpeg" },
    { nombre: "Absolute Dali", foto: "fotos/absolute cinema/dali.jpeg" }
  ],

  "Borrachera del año": [
    { nombre: "Abrazado al Retrete (Gamepro)", foto: "fotos/borrachera/hugo.jpeg" },
    { nombre: "No Mas Tequila, Por Favor (Labrada)", foto: "fotos/borrachera/labrada.jpeg" },
    { nombre: "La palmera Ropax (Poru)", foto: "fotos/borrachera/poru.jpeg" },
    { nombre: "El Acosador Canario (Marco)", foto: "fotos/borrachera/marco.jpeg" },
    { nombre: "Yo nunca gomito (Dario)", foto: "fotos/borrachera/dario.jpeg" },
    { nombre: "Sin pantalones (Ivanpe)", foto: "fotos/borrachera/ivanpe.jpeg" },
    { nombre: "Da igual cuando lo leas (Asier)", foto: "fotos/borrachera/asier.jpeg" },
    { nombre: "Ronda de chupitos (Maria)", foto: "fotos/borrachera/maria.jpeg" },
    { nombre: "Vomito detras de la casa (Fervico)", foto: "fotos/borrachera/fer.jpeg" },
    { nombre: "Siempre voy borracho (Iker)", foto: "fotos/borrachera/iker.jpeg" }
  ],

  "Huella Digital": [
    { nombre: "Dani moderno", foto: "fotos/huella digital/dani.jpeg" },
    { nombre: "Fer bollycao", foto: "fotos/huella digital/fer.jpeg" },
    { nombre: "DJ Rulas", foto: "fotos/huella digital/rulas.jpeg" },
    { nombre: "Vecchia Signora", foto: "fotos/huella digital/marco.jpeg" },
    { nombre: "Premios 2k16", foto: "fotos/huella digital/asieryrulas.jpeg" },
    { nombre: "Feliz Navidad", foto: "fotos/huella digital/mario.jpeg" },
    { nombre: "Hugo antes del Sexo", foto: "fotos/huella digital/hugo.jpeg" },
    { nombre: "Padre Nuestro Que Estas en los Cielos", foto: "fotos/huella digital/manu.jpeg" },
    { nombre: "Darius", foto: "fotos/huella digital/dario.png" },
    { nombre: "SR4", foto: "fotos/huella digital/SR4.png" },
    { nombre: "Asier Abascal", foto: "fotos/huella digital/asier.jpeg" },
    { nombre: "Disney +", foto: "fotos/huella digital/marioylab1.jpeg" },
    { nombre: "Que es lo que tienes yo no se", video: "fotos/huella digital/marioylab2.mp4", poster: "fotos/huella digital/marioylab2.jpeg"},
    { nombre: "Ivanp Navideño", foto: "fotos/huella digital/ivanpe.jpeg" },

  ],

  "Mensaje del año": [
    { nombre: "Conversación de abuelas (Poru y Asier)", foto: "fotos/mensaje/asieryporu.jpeg" },
    { nombre: "Fernando charcutero (Dani)", foto: "fotos/mensaje/dani.jpeg" },
    { nombre: "Mr. Quejas (Poru)", foto: "fotos/mensaje/poru.jpeg"  },
    { nombre: "Desayuno o merienda (Gamepro)", foto: "fotos/mensaje/hugo.jpeg" },
    { nombre: "Corto pero intenso (Lucia)", foto: "fotos/mensaje/lucia.jpeg"  },
    { nombre: "TecladoPro (Dario y Gamepro)", foto: "fotos/mensaje/darioyhugo.jpeg" },
    { nombre: "Vinicius Jr. (Asier)", foto: "fotos/mensaje/asier.jpeg" },
    { nombre: "Labrada vs. Socios.Brand (Labrada)", foto: "fotos/mensaje/labrada.jpeg" },
    { nombre: "Gordas y Panchas (Manu)", foto: "fotos/mensaje/manu.jpeg" },
    { nombre: "FactouPro (Gamepro)", foto: "fotos/mensaje/hugo2.jpeg" }
  ],

  "Sticker del año": [
    { nombre: "Poru Israelita", foto: "fotos/sticker/poru.jpeg" },
    { nombre: "Dario Glasses", foto: "fotos/sticker/dario.jpeg" },
    { nombre: "Roman", foto: "fotos/sticker/roman.jpeg" },
    { nombre: "Zipi Zape", foto: "fotos/sticker/hugo.jpeg" },
    { nombre: "Fer free compresas", foto: "fotos/sticker/fer.jpeg" },
    { nombre: "67 tun tun tun tun sahur", foto: "fotos/sticker/tuntun.jpeg" },
    { nombre: "Pereira Franquista", foto: "fotos/sticker/pereira.jpeg" },
    { nombre: "No Mas Tequila Por Favor", foto: "fotos/sticker/labrada.jpeg" },
    { nombre: "Rulilas empalmado", foto: "fotos/sticker/rulas.jpeg" }
  ],

  "Outfit del año": [
    { nombre: "Ivanpe Electricista", foto: "fotos/outfit/ivanpe.jpeg" },
    { nombre: "Los Popeyeros", foto: "fotos/outfit/popeyes.jpeg" },
    { nombre: "El Abuelo Paco", foto: "fotos/outfit/poru.jpeg" },
    { nombre: "Dani Militar", foto: "fotos/outfit/dani.jpeg" },
    { nombre: "Hugo tirantes de policía", foto: "fotos/outfit/hugo.jpeg" },
    { nombre: "Fer encamisado", foto: "fotos/outfit/fer.jpeg" },
    { nombre: "Mexicanos Lindos", foto: "fotos/outfit/mexico.jpeg" },
    { nombre: "Cornudas", foto: "fotos/outfit/pibas.jpeg" },
    { nombre: "El Pesao Argentino", foto: "fotos/outfit/iker.jpeg" },
    { nombre: "Los Renos", foto: "fotos/outfit/daniylabrada.jpeg" }
  ],

  "Objeto del año": [
    { nombre: "Manolo-Pinto (Alienigena)", foto: "fotos/objeto/manolo.jpeg" },
    { nombre: "Mechero de Gamepro", foto: "fotos/objeto/mechero.jpeg" },
    { nombre: "Bandera Italiana de Asier", foto: "fotos/objeto/italia.jpeg" },
    { nombre: "Copa del Mundo Fake", foto: "fotos/objeto/mundial.jpeg" },
    { nombre: "Mesa de Mezclas de DJ Sistema", foto: "fotos/objeto/mesa.jpeg" },
    { nombre: "Balon de Canarias", foto: "fotos/objeto/balon.jpeg" },
    { nombre: "Cartel de bebidas Proyecto Y", foto: "fotos/objeto/cartel.jpeg" },
    { nombre: "Tiburón de Asier", foto: "fotos/objeto/tiburon.jpeg" },
    { nombre: "Tequila Proyecto Y", foto: "fotos/objeto/tequila.jpeg" },
    { nombre: "Cubo de Rubik de Fer (Robado por ...)", foto: "fotos/objeto/rubik.png" },
    { nombre: "Cartel Obra Robado", foto: "fotos/objeto/señal.jpg" },
    { nombre: "Pipas Piperos", foto: "fotos/objeto/pipas.jpeg" }

  ],

  "Mejor personaje fuera de CT del año": [
    { nombre: "Diego", foto: "fotos/perosnajes/diego.jpeg" },
    { nombre: "Fermoriv", foto: "fotos/perosnajes/fermoriv.jpeg" },
    { nombre: "Iceman", foto: "fotos/perosnajes/iceman.jpeg" },
    { nombre: "Luisli", foto: "fotos/perosnajes/luisli.jpeg" },
    { nombre: "Artupa", foto: "fotos/perosnajes/artupa.jpeg" },
    { nombre: "Angel Madrid (Simba)", foto: "fotos/perosnajes/angel.jpeg" },
    { nombre: "Carcapri", foto: "fotos/perosnajes/carcapri.jpeg" },
    { nombre: "Carmen López", foto: "fotos/perosnajes/carmen.jpeg" },
    { nombre: "Lucas Golderos", foto: "fotos/perosnajes/lucas.jpeg" },
    { nombre: "Unai", foto: "fotos/perosnajes/unai.jpeg" },
  ],

  "Enemigo del año": [
    { nombre: "DJ Sistema", foto: "fotos/perosnajes/djsistema.jpeg"  },
    { nombre: "Roman", foto: "fotos/perosnajes/roman.jpeg" },
    { nombre: "Yoryo", foto: "fotos/perosnajes/yoryo.jpeg" },
    { nombre: "Adriyus", foto: "fotos/perosnajes/adriyus.jpeg" },
    { nombre: "Celia Quintero", foto: "fotos/perosnajes/celia.jpeg" },
    { nombre: "Roberms", foto: "fotos/perosnajes/roberms.jpeg" },
    { nombre: "VictorZu", foto: "fotos/perosnajes/victorzu.jpeg" }
  ],

  "Palabra/Frase del año": [
    { nombre: "Raskyperro", foto: "fotos/palabra/raskiperro.png" },
    { nombre: "Imposible, Imposible", foto: "fotos/palabra/imposible.png" },
    { nombre: "Mai Bat", foto: "fotos/palabra/mai.png" },
    { nombre: "A ellos", foto: "fotos/palabra/ellos.png" },
    { nombre: "Payo", foto: "fotos/palabra/payo.png" },
    { nombre: "Mari Carmen", foto: "fotos/palabra/maricarmen.png" },
    { nombre: "Charos", foto: "fotos/palabra/charos.png" },
    { nombre: "Mis hijos", foto: "fotos/palabra/hijos.png" },
    { nombre: "Diciembre en Cholas", foto: "fotos/palabra/diciembre.png" },
    { nombre: "No me godas", foto: "fotos/palabra/godas.png" }
  ],

  "Mote del año": [
    { nombre: "CachondoPro y PolloPro", foto: "fotos/mote/hugo.png" },
    { nombre: "Topocho", foto: "fotos/mote/topocho.png" },
    { nombre: "Mojadin", foto: "fotos/mote/mojadin.png" },
    { nombre: "Simba", foto: "fotos/mote/simba.jpg" },
    { nombre: "Manototo", foto: "fotos/mote/mano.jpg" },
    { nombre: "Mr. Grey", foto: "fotos/mote/grey.png" },
    { nombre: "Alva", foto: "fotos/mote/alva.png" },
    { nombre: "Peruano", foto: "fotos/mote/peruano.png" },
    { nombre: "Kustir", foto: "fotos/mote/kustir.png" },
    { nombre: "DH4", foto: "fotos/mote/huijsen.png" },
    { nombre: "Sushi", foto: "fotos/mote/sushi.jpg" }
  ],

  "Broma del año": [
    { nombre: "Yinkana Camisetas Fer", foto: "fotos/broma/yinkana.jpeg" },
    { nombre: "Cono a Javichu Vol. 3", foto: "fotos/broma/cono.jpeg" },
    { nombre: "Compra Entradas Alvama Ice (Ropas)", foto: "fotos/broma/alvama.jpg" },
    { nombre: "Tatoo Poru", foto: "fotos/broma/tatu.jpeg" },
    { nombre: "Robada del cubo de Rubik de Fer", foto: "fotos/broma/fermoriv.png" },
    { nombre: "Bajada pantalones Canarias", foto: "fotos/broma/pantalon.jpg" },
    { nombre: "Carcapri al Campus Link con Rulas rayao", foto: "fotos/broma/carlosss.jpeg" }
  ],

  "Fail del año": [
    { nombre: "Choque Coche Asier-Ivanpe", foto: "fotos/fail/choque.jpeg" },
    { nombre: "Pantalones rotos de Ivanpe", foto: "fotos/fail/pantalones.png" },
    { nombre: "El intento de Casa Rural", foto: "fotos/fail/casa.png" },
    { nombre: "Concurso de Burguers Fallido", foto: "fotos/fail/burguer.jpeg" },
    { nombre: "Apuesta histórica (puta Paraguay)", foto: "fotos/fail/paraguay.jpeg" },
    { nombre: "Guayadeque", foto: "fotos/fail/restaurante.jpg" },
    { nombre: "CharcoPro en los karts", foto: "fotos/fail/charco.jpeg" }
  ],

  "Autistada del año": [
    { nombre: "Regalos Fervi, Lab, Ivanp y Marioda", foto: "fotos/autistada/regalos.png" },
    { nombre: "Tribu mierdoso de conductores", foto: "fotos/autistada/tribu.png" },
    { nombre: "Rulas miedo a avión 2.0", foto: "fotos/autistada/rulas.png" },
    { nombre: "DJ dario en Campo de Asier", foto: "fotos/autistada/dariodj.png" },
    { nombre: "Asier viendo una peli en arena negra", foto: "fotos/autistada/asierpeli.png" },
    { nombre: "Tik Tok Quevedo", video: "fotos/autistada/quevedo.mp4", poster: "fotos/autistada/quevedo.jpeg" },
    { nombre: "Marco en Canarias", foto: "fotos/autistada/canarias.png" },
    { nombre: "Asier y Dario con el gato", foto: "fotos/autistada/reyleon.png" },
    { nombre: "Pellejos de Labruda", foto: "fotos/autistada/pellejos.png" }
  ],

  "Fiesta del año": [
    { nombre: "Nochevieja", foto: "fotos/fiesta/nochevieja.jpeg" },
    { nombre: "Carnavales", foto: "fotos/fiesta/carnaval.jpeg" },
    { nombre: "Feria de Abril", foto: "fotos/fiesta/abril.jpeg"  },
    { nombre: "Campus Link", foto: "fotos/fiesta/campus.jpeg"  },
    { nombre: "Proyecto Y", foto: "fotos/fiesta/proyecto.jpeg"  },
    { nombre: "Zurra", foto: "fotos/fiesta/zurra.jpeg"  },
    { nombre: "Pandorga", foto: "fotos/fiesta/pandorga.jpeg"  },
    { nombre: "Arena Negra", foto: "fotos/fiesta/arena.jpeg"  },
    { nombre: "Ferias (foto feik)", foto: "fotos/fiesta/ferias.jpeg"  },
    { nombre: "Piedrabuena (foto feik)", foto: "fotos/fiesta/piedrabuena.jpeg"  },
    { nombre: "Halloween", foto: "fotos/fiesta/halloween.jpeg" }
  ],

  "Foto del año": [
    { nombre: "IA", foto: "fotos/fotos/IA.jpeg" },
    { nombre: "Qloo Durmiente", foto: "fotos/fotos/marco.jpeg" },
    { nombre: "Asier Drogado", foto: "fotos/fotos/asier.jpeg" },
    { nombre: "Primer baño del dia", foto: "fotos/fotos/baño.jpeg" },
    { nombre: "Rulas Pig", foto: "fotos/fotos/pig.jpeg" },
    { nombre: "Alien comiendose a Dario", foto: "fotos/fotos/alien.jpeg" },
    { nombre: "Las lagrimas de Iker", foto: "fotos/fotos/iker.jpeg" },
    { nombre: "Columnas", foto: "fotos/fotos/columna.jpeg" },
    { nombre: "VergaYDura", foto: "fotos/fotos/vergaydura.jpeg" },
    { nombre: "Pinguinos culeros", foto: "fotos/fotos/pinguinos.jpeg" },
    { nombre: "Kastor borracho", foto: "fotos/fotos/kastorborracho.jpeg" }
  ],

  "Video del año": [
    { nombre: "Vuelta Lesiva Canarias", video: "videos/cochecanarias.mp4", poster: "videos/posters/vuelta.jpeg" },
    { nombre: "A! Asier felicidades! Me encanta!", video: "videos/jackie.mp4", poster: "videos/posters/jackie.jpeg" },
    { nombre: "FilosofoPro", video: "videos/mujeres.mp4", poster: "videos/posters/filosofo.jpeg" },
    { nombre: "Asier vs Pancha", video: "videos/pancha.mp4", poster: "videos/posters/pancha.jpeg" },
    { nombre: "Minion culiando a Fer", video: "videos/minion.mp4", poster: "videos/posters/minion.jpeg" },
    { nombre: "Instagram/Realidad", video: "videos/quijote.mp4", poster: "videos/posters/quijote.jpeg" },
    { nombre: "Iker cantando a Artupa", video: "videos/ikercantando.mp4", poster: "videos/posters/cantar.jpeg" },
    { nombre: "Nazis borrachos", video: "videos/nazi.mp4", poster: "videos/posters/nazi.jpeg" },
    { nombre: "Reto del Huevo (nadie mas lo hizo)", video: "videos/huevo.mp4", poster: "videos/posters/huevo.jpeg" },
    { nombre: "Pay to Lose", video: "videos/pay.mp4", poster: "videos/posters/pay.jpeg" },
    { nombre: "Un cafecito Riquito Riquito", video: "videos/cafecito.mp4", poster: "videos/posters/cafecito.jpeg" }
  ],

  "Peor momento del año": [
    { nombre: "Coche Volcado en Canarias", foto: "fotos/p_momento/coche.jpeg" },
    { nombre: "Coche Vuelta Canarias", foto: "fotos/p_momento/vuelta.jpeg" },
    { nombre: "DJ Sistema estafador", foto: "fotos/p_momento/djsistema.png" },
    { nombre: "Los Porros de Gonsi en la Cervezada", foto: "fotos/p_momento/porro.png" },
    { nombre: "Pelea Zurra con Josemi", foto: "fotos/p_momento/josemi.png" },
    { nombre: "Lucia y el cristal que se clavo en Pandorga", foto: "fotos/p_momento/herida.png" }
  ],

  "Mejor momento del año": [
    { nombre: "Mundial España", foto: "fotos/m_momento/españa.jpeg" },
    { nombre: "Conga Proyecto Y", foto: "fotos/m_momento/conga.jpeg" },
    { nombre: "Casa de María Previa Carnaval", foto: "fotos/m_momento/abuelas.jpeg" },
    { nombre: "Asier escondido en los arbustos pillando a Fer", foto: "fotos/m_momento/asier.png" },
    { nombre: "Super cuota de Winamax", foto: "fotos/m_momento/winamax.jpg" },
    { nombre: "Lanzamiento de Hielos en Canarias", foto: "fotos/m_momento/hielos.jpeg" },
    { nombre: "Labrada destronando a Socios.Brand", foto: "fotos/m_momento/labrada.jpeg" },
    { nombre: "Carrera Dunas", foto: "fotos/m_momento/dunas.jpeg" },
    { nombre: "Karts Corral", foto: "fotos/m_momento/karts.jpeg" }
  ],


  

};

/* ============================================
   MÁXIMO DE SELECCIÓN POR CATEGORÍA
============================================ */

const MAX_SELECCION_POR_CATEGORIA = {
  // Ejemplos:
  // "Personaje del año": 1,
  // "Trío del año": 3,
};


/* ============================================
   NOMINACIONES POR USUARIO (ESTRUCTURA)
============================================ */

const nominacionesPorCategoria = {};


/* ============================================
   CREAR TARJETAS DE UNA CATEGORÍA
============================================ */

function crearApartadoNominaciones(idLista, categoriaNombre) {
  const contenedor = document.getElementById(idLista);
  nominacionesPorCategoria[categoriaNombre] = [];

  const override = NOMINADOS_ESPECIALES[categoriaNombre];
  let lista = [];

  // 1) Categorías con nominados elegidos manualmente
if (Array.isArray(override) && override.length > 0) {

  lista = override.map(o => ({
    nombre: o.nombre,
    foto:   o.foto ?? null,
    video:  o.video ?? null,
    poster: o.poster ?? null
  }));

}

// 2) Solo estas categorías permiten a TODOS los participantes
else if (CATEGORIAS_TODOS.includes(categoriaNombre)) {

  const EXCLUIDOS = [
    "Rober",
    "Robertuki",
    "Fermoriv"
  ];

  document
    .querySelectorAll("#participantes .participante")
    .forEach(part => {

      const nombre =
        part.querySelector("h3").innerText.trim();

      if (EXCLUIDOS.includes(nombre)) {
        return;
      }

      const foto =
        part.querySelector("img").src;

      lista.push({ nombre, foto });
    });

}

// 3) El resto necesita nominados especiales
else {

  contenedor.innerHTML = `
    <p class="nominados-pendientes">
      🔒 Nominados pendientes de configurar.
    </p>
  `;

  return;
}

  /* === 3) Pintar tarjetas === */
  lista.forEach(item => {
    const { nombre, foto, video, poster } = item;

    const div = document.createElement("div");
    div.classList.add("nominado");
    div.dataset.nombre = nombre;

    const media = video
      ? `<video ${poster ? `poster="${poster}"` : ""} src="${video}" muted playsinline></video>`
      : `<img src="${foto || "fotos/default-user.png"}" alt="${nombre}">`;

    div.innerHTML = `${media}<span>${nombre}</span>`;
    contenedor.appendChild(div);

    /* Botón lupa SOLO para “Mensaje del año” */
// 🔍 Botón lupa para IMÁGENES de "Mensaje del año" y "Foto del año" (votación final)
if (
  !video &&
  (
    categoriaNombre === "Mensaje del año" ||
    categoriaNombre === "Foto del año" ||
    categoriaNombre === "Absolute Cinema del Año" ||
    categoriaNombre === "Huella Digital" ||
    categoriaNombre === "Sticker del año"
  ) &&
  foto
) {
  const btn = document.createElement("div");
  btn.className = "btn-zoom";
  btn.setAttribute("role", "button");
  btn.setAttribute("aria-label", "Ver imagen en grande");
  btn.title = "Ver imagen en grande";

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("viewBox", "0 0 16 16");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute(
    "d",
    "M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85zm-5.242 1.656a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"
  );

  svg.appendChild(path);
  btn.appendChild(svg);

  btn.addEventListener("click", e => {
    e.stopPropagation();
    openImageLightbox(foto, nombre);
  });

  div.appendChild(btn);

  }
});

  /* 4) Activar vídeos dentro de esas tarjetas */
  wireLightboxForVideos(contenedor);

  /* 5) Selección con máximo */
  const maxSeleccion = MAX_SELECCION_POR_CATEGORIA[categoriaNombre] ?? 3;

  contenedor.querySelectorAll(".nominado").forEach(item => {
    item.addEventListener("click", () => {
      const nombre = item.dataset.nombre;

      if (item.classList.contains("selected")) {
        item.classList.remove("selected");
        nominacionesPorCategoria[categoriaNombre] =
          nominacionesPorCategoria[categoriaNombre].filter(x => x !== nombre);
      } else {
        if (nominacionesPorCategoria[categoriaNombre].length >= maxSeleccion) {
          alert(`Solo puedes seleccionar ${maxSeleccion} nominados en esta categoría.`);
          return;
        }
        item.classList.add("selected");
        nominacionesPorCategoria[categoriaNombre].push(nombre);
      }
    });
  });


}



/* ============================================
   LIGHTBOX DE VÍDEO (ABRIR)
============================================ */

function openVideoLightbox(arg1, title = "") {
  const modal = document.getElementById("videoLightbox");
  const video = document.getElementById("lightboxVideo");
  if (!modal || !video) return;

  let src, poster, startAt = 0, autoPlay = false;

  if (typeof arg1 === "object" && arg1) {
    src      = arg1.src;
    poster   = arg1.poster || null;
    startAt  = Number(arg1.startAt || 0);
    autoPlay = !!arg1.autoPlay;
    title    = arg1.title || title || "";
  } else {
    src = arg1;
  }

  if (!src) return;

  try { video.pause(); } catch {}

  video.removeAttribute("src");
  if (poster) video.setAttribute("poster", poster);
  else video.removeAttribute("poster");

  video.src = src;
  video.load();

  document.body.appendChild(modal);
  modal.style.removeProperty("display");
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  if (title) video.setAttribute("aria-label", title);

  if (startAt > 0) {
    const onMeta = () => {
      video.currentTime = Math.min(startAt, video.duration || startAt);
      if (autoPlay) video.play().catch(() => {});
      video.removeEventListener("loadedmetadata", onMeta);
    };
    video.addEventListener("loadedmetadata", onMeta);
  } else if (autoPlay) {
    video.play().catch(() => {});
  }
}



/* ============================================
   LIGHTBOX DE VÍDEO (CERRAR)
============================================ */

function closeVideoLightbox() {
  const modal = document.getElementById("videoLightbox");
  const video = document.getElementById("lightboxVideo");
  if (!modal || !video) return;

  try { video.pause(); } catch {}

  video.removeAttribute("src");
  video.removeAttribute("poster");
  video.load();

  modal.hidden = true;
  document.body.style.overflow = "";
}



/* ============================================
   LISTENERS DEL LIGHTBOX (X / ESC / CLIC FUERA)
============================================ */

(() => {
  const modal = document.getElementById("videoLightbox");
  if (!modal || modal.dataset.bound) return;
  modal.dataset.bound = "1";

  modal.addEventListener("click", e => {
    if (e.target.id === "videoLightbox") closeVideoLightbox();
  });

  modal.querySelector(".video-modal__inner")
    ?.addEventListener("click", e => e.stopPropagation());

  modal.querySelector(".video-modal__close")
    ?.addEventListener("click", closeVideoLightbox);

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !modal.hidden) closeVideoLightbox();
  });
})();
/* =======================================================
   LIGHTBOX GLOBAL — DELEGACIÓN PARA data-video-src
======================================================= */

document.addEventListener("click", (e) => {
  const trigger = e.target.closest("[data-video-src]");
  if (!trigger) return;

  e.preventDefault();

  const src   = trigger.getAttribute("data-video-src");
  const title = trigger.getAttribute("aria-label") || trigger.getAttribute("title") || "";

  if (src) openVideoLightbox(src, title);
});


/* =======================================================
   ACTIVADOR DE LIGHTBOX PARA VIDEOS EN TARJETAS
======================================================= */

function wireLightboxForVideos(scope = document) {
  // 1) Configuración de vídeos pequeños
  scope.querySelectorAll(".grid-nominados .nominado video").forEach((v) => {
    v.controls = true;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.setAttribute("preload", "metadata");

    v.addEventListener("play", () => {
      v.muted = false;
    });
  });

  // 2) Añadir botón “Expandir vídeo”
  scope.querySelectorAll(".grid-nominados .nominado").forEach((card) => {
    const v = card.querySelector("video");
    if (!v) return;
    if (card.querySelector(".btn-expand")) return;

    const btn = document.createElement("div");
    btn.className = "btn-expand";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.title = "Ver en grande";
    btn.setAttribute("aria-label", "Ver en grande");

    // ICONO lupa
    const svgNS = "http://www.w3.org/2000/svg";
    const svg   = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("viewBox", "0 0 16 16");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute(
      "d",
      "M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85zm-5.242 1.656a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"
    );

    svg.appendChild(path);
    btn.appendChild(svg);

    // Abrir lightbox de vídeo
    btn.addEventListener("click", (e) => {
      e.stopPropagation();

      const wasPlaying = !v.paused && !v.ended;
      const t       = v.currentTime || 0;
      const src     = v.currentSrc || v.src;
      const poster  = v.getAttribute("poster");

      try { v.pause(); } catch {}

      openVideoLightbox({
        src,
        poster,
        startAt: t,
        autoPlay: true,
        sourceEl: v,
        wasPlaying
      });
    });

    card.appendChild(btn);
  });
}


/* =======================================================
   LIGHTBOX DE IMAGEN (Abrir + Cerrar)
======================================================= */

function openImageLightbox(src, alt = "") {
  const modal = document.getElementById("imageLightbox");
  const img   = document.getElementById("lightboxImage");
  if (!modal || !img) return;

  img.src = src;
  img.alt = alt;

  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeImageLightbox() {
  const modal = document.getElementById("imageLightbox");
  const img   = document.getElementById("lightboxImage");
  if (!modal || !img) return;

  img.removeAttribute("src");
  modal.hidden = true;
  document.body.style.overflow = "";
}


/* =======================================================
   LISTENERS: cerrar por fondo, X, ESC
======================================================= */

(() => {
  const modal = document.getElementById("imageLightbox");
  if (!modal) return;

  modal.addEventListener("click", (e) => {
    if (e.target.id === "imageLightbox") closeImageLightbox();
  });

  const btn = modal.querySelector(".image-modal__close");
  if (btn) btn.addEventListener("click", closeImageLightbox);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeImageLightbox();
  });
})();

/* ============================================================
   NOMINACIONES 2026 — 6 DÍAS x 5 CATEGORÍAS
============================================================ */

const LOTE_1 = [
  "Mejor jugador de pádel del año",
  "Peor Playus del año",
  "Correa del Año",
  "Viajero del año",
  "Llorón del año"
];

const LOTE_2 = [
  "Absolute Cinema del Año",
  "Fiestero del año",
  "Borrachera del año",
  "Picado del año",
  "Princeso del año"
];

const LOTE_3 = [
  "Huella Digital",
  "Mensaje del año",
  "Sticker del año",
  "Outfit del año",
  "Objeto del año"
];

const LOTE_4 = [
  "Mejor personaje fuera de CT del año",
  "Enemigo del año",
  "Palabra/Frase del año",
  "Mote del año",
  "Broma del año"
];

const LOTE_5 = [
  "Fail del año",
  "Autistada del año",
  "Fiesta del año",
  "Foto del año",
  "Video del año"
];

const LOTE_6 = [
  "Peor momento del año",
  "Revelación del año",
  "Mejor momento del año",
  "Decepción del año",
  "MVP del año"
];

const LOTES = [
  LOTE_1,
  LOTE_2,
  LOTE_3,
  LOTE_4,
  LOTE_5,
  LOTE_6
];

// ============================================
// DÍA ACTIVO DE NOMINACIONES
// Cambiar manualmente del 1 al 6
// ============================================

let LOTE_ACTIVO = null;

async function sincronizarLoteActivo() {



  const snap = await getDocs(
    collection(db, "lotes_nominaciones_2026")
  );

  const lotesAbiertos = [];

  snap.forEach(docSnap => {

    const data = docSnap.data();

    const match =
      docSnap.id.match(/^lote_([1-6])$/);

    if (
      data.abierto === true &&
      match
    ) {
      lotesAbiertos.push(
        Number(match[1])
      );
    }

  });

  // Exactamente un lote abierto
  if (lotesAbiertos.length === 1) {

    LOTE_ACTIVO = lotesAbiertos[0];

  } else {

    LOTE_ACTIVO = null;

    if (lotesAbiertos.length > 1) {
      console.error(
        "ERROR: hay varios lotes de nominaciones abiertos:",
        lotesAbiertos
      );
    }
  }

  return LOTE_ACTIVO;
}

window.getLoteActual = function () {
  return LOTE_ACTIVO;
};

function getLoteFromQuery() {
  return null; // 👈 SIEMPRE devuelve null, da igual ?lote=1, 2, 27…
}

/* ============================================================
   Crear bloque de categoría dinámico
============================================================ */
function addCategoriaBlock(titulo, indice) {
  const wrap = document.getElementById("nominadosWrapper");
  if (!wrap) return;

  const h2 = document.createElement("h2");
  h2.textContent = titulo;

  const max = MAX_SELECCION_POR_CATEGORIA[titulo] ?? 3;
  const p = document.createElement("p");
  p.innerHTML = `Selecciona exactamente <strong>${max}</strong> candidatos.`;

  const grid = document.createElement("div");
  grid.id = `lista-nominados-dyn-${indice}`;
  grid.className = "grid-nominados";

  wrap.appendChild(h2);
  wrap.appendChild(p);
  wrap.appendChild(grid);

  crearApartadoNominaciones(grid.id, titulo);
}

/* ============================================================
   Limpiar contenido dinámico del wrapper
============================================================ */
function limpiarNominadosDinamicos() {
  const wrap = document.getElementById("nominadosWrapper");
  if (wrap) wrap.innerHTML = "";
}

/* ============================================================
   Insertar mensaje “Próximamente lote X”
============================================================ */
function insertarSeparador(texto) {
  const wrap = document.getElementById("nominadosWrapper");
  if (!wrap) return;

  const sep = document.createElement("div");
  sep.className = "lote-separador";
  sep.textContent = texto;

  wrap.appendChild(sep);
}

/* ============================================================
   Renderizar categorías del lote activo
============================================================ */
function renderNominadosPorLotes() {
  const activo = getLoteFromQuery() ?? LOTE_ACTIVO;

  if (activo === null) {
    limpiarNominadosDinamicos();
    insertarSeparador("🔒 No hay ningún lote de nominaciones abierto ahora mismo.");
    return;
  }

  limpiarNominadosDinamicos();

  const lote = LOTES[activo - 1] || [];
  lote.forEach((titulo, i) => addCategoriaBlock(titulo, i));

  if (activo < LOTES.length) {
    insertarSeparador(`🔒 Próximamente: Lote ${activo + 1}`);
  }

  if (typeof enhanceCategoryHeaders === "function") {
    enhanceCategoryHeaders();
  }

  if (window.actualizarEstadoBotonNominaciones) {
    window.actualizarEstadoBotonNominaciones();
  }
}

/* ============================================================
   Comprobar si ya envió nominaciones en este ciclo y lote
============================================================ */
async function yaHaEnviadoNominaciones(lote = window.getLoteActual()) {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) return false;

  const uid = firebaseUser.uid;
  const loteId = `lote_${lote}`;

  const referencia = doc(
    db,
    "nominaciones_2026",
    uid,
    "lotes",
    loteId
  );

  const snap = await getDoc(referencia);

  return snap.exists();
}


/* ============================================================
   BOTÓN “ENVIAR TODAS LAS NOMINACIONES”
============================================================ */

const btnEnviarTodas = document.getElementById("enviarTodasNominaciones");

if (btnEnviarTodas && !btnEnviarTodas.dataset.bound) {
  btnEnviarTodas.dataset.bound = "1";
  btnEnviarTodas.addEventListener("click", onEnviarTodasNominaciones);
}

let enviandoNominaciones = false;

/* ============================================================
   Enviar nominaciones a Firestore
============================================================ */
async function onEnviarTodasNominaciones(e) {
  e.preventDefault();

  if (enviandoNominaciones) return;
  enviandoNominaciones = true;

  const btn = document.getElementById("enviarTodasNominaciones");

  if (btn) {
    btn.disabled = true;
    btn.innerText = "Enviando…";
  }

  try {

const firebaseUser = auth.currentUser;

if (!firebaseUser) {
  alert("Debes iniciar sesión para enviar nominaciones.");
  mostrarSeccion("login");
  return;
}

const usuario = Object.keys(loginMap).find(
  nombre => loginMap[nombre].email === firebaseUser.email
);

if (!usuario) {
  alert("La cuenta autenticada no es válida.");
  return;
}

    const uid = firebaseUser.uid;
    const lote = window.getLoteActual();

    if (lote === null) {
      alert("No hay ningún lote de nominaciones abierto ahora mismo.");
      return;
    }

    const loteId = `lote_${lote}`;

    const categoriasDelLote = LOTES[lote - 1] || [];

    if (categoriasDelLote.length === 0) {
      alert("Este lote no contiene categorías.");
      return;
    }

    // Comprobar exactamente 3 nominados
    // en cada categoría del lote activo.
    for (const categoria of categoriasDelLote) {

      const seleccion =
        nominacionesPorCategoria[categoria] || [];

      if (seleccion.length !== 3) {
        alert(
          `Debes seleccionar exactamente 3 nominados en la categoría: ${categoria}`
        );
        return;
      }
    }

    // Un único mapa con todos los votos del lote.
    const votos = {};

    categoriasDelLote.forEach(categoria => {
      votos[categoria] = [
        ...nominacionesPorCategoria[categoria]
      ];
    });

    // Un único documento por usuario + lote.
    const referencia = doc(
      db,
      "nominaciones_2026",
      uid,
      "lotes",
      loteId
    );

    await setDoc(referencia, {
      edicion: 2026,
      loteId,
      usuario,
      votos,
      enviadoEn: serverTimestamp()
    });

    alert(
      `¡Tus nominaciones del Lote ${lote} han sido registradas!`
    );

    document
      .querySelectorAll(".nominado")
      .forEach(n => n.classList.remove("selected"));

    categoriasDelLote.forEach(categoria => {
      nominacionesPorCategoria[categoria] = [];
    });

  } catch (err) {

    console.error("Error guardando nominaciones:", err);

    if (err?.code === "permission-denied") {
      alert(
        "No se pueden modificar estas nominaciones. Puede que ya hayas enviado este lote."
      );
    } else {
      alert("Hubo un error al guardar tus nominaciones.");
    }

  } finally {

    enviandoNominaciones = false;

    const lote = window.getLoteActual();
    const btn =
      document.getElementById("enviarTodasNominaciones");

      if (lote === null) {
        if (btn) {
          btn.disabled = true;
          btn.innerText = "No hay nominaciones abiertas";
        }
        return;
      }

    if (btn) {

      try {

        const enviado =
          await yaHaEnviadoNominaciones(lote);

        btn.disabled = enviado;

        btn.innerText = enviado
          ? `Ya has enviado tus nominaciones del Lote ${lote}`
          : `Enviar todas las nominaciones (Lote ${lote})`;

      } catch {

        btn.disabled = false;
        btn.innerText =
          "Enviar todas las nominaciones";

      }
    }
  }
}
/* ============================================================
   ESTADO DEL BOTÓN – NOMINACIONES
============================================================ */
async function actualizarEstadoBotonNominaciones() {
  const usuario = localStorage.getItem('usuarioLogueado');
  const btn = document.getElementById('enviarTodasNominaciones');
  if (!btn) return;

  const lote = window.getLoteActual();

  if (lote === null) {
    btn.disabled = true;
    btn.innerText = "No hay nominaciones abiertas";
    return;
  }

  if (!usuario) {
    btn.disabled = true;
    btn.innerText = "Inicia sesión para nominar";
    return;
  }

  const enviado = await yaHaEnviadoNominaciones(lote);
  btn.disabled = enviado;
  btn.innerText = enviado
    ? `Ya has enviado tus nominaciones del Lote ${lote}`
    : `Enviar todas las nominaciones (Lote ${lote})`;
}
window.actualizarEstadoBotonNominaciones = actualizarEstadoBotonNominaciones;


/* ============================================================
   ¿YA HA VOTADO EN ESTE CICLO?
============================================================ */
async function yaHaVotadoEnLoteFinal() {

  const firebaseUser = auth.currentUser;

  if (!firebaseUser) return false;

  const uid = firebaseUser.uid;
  const loteActual = getLoteVotacionActual();
  const loteId = `lote_${loteActual}`;

  const referencia = doc(
    db,
    "votaciones_finales_2026",
    uid,
    "lotes",
    loteId
  );

  const snap = await getDoc(referencia);

  return snap.exists();
}



/* ============================================================
   ESTADO BOTÓN – VOTACIÓN
============================================================ */
async function actualizarEstadoBotonVotacion() {
  const btn = document.getElementById('enviarVotacion');
  if (!btn) return;

  const usuario = localStorage.getItem('usuarioLogueado');
  if (!usuario) {
    btn.disabled = true;
    btn.textContent = "Inicia sesión para votar";
    return;
  }

  const enviado = await yaHaVotadoEnLoteFinal();
  btn.disabled = enviado;
  btn.textContent = enviado
    ? "Ya has enviado tu votación"
    : "Enviar votación";
}
window.actualizarEstadoBotonVotacion = actualizarEstadoBotonVotacion;



/* ============================================================
   RESULTADOS – ADMIN
============================================================ */
let _cargandoResultados = false;

async function cargarResultados() {
  const contenedor = document.getElementById('tabla-resultados');
  if (!contenedor) return;          // 👈 añadido
  if (_cargandoResultados) return;
  _cargandoResultados = true

  try {
    contenedor.innerHTML = "<p>Cargando resultados...</p>";

    const ciclo = await getCicloActual();

    const snapVotos = await getDocs(
  collectionGroup(db, "lotes")
);

   // ============================================
// NOMINACIONES 2026
// ============================================

const snapNom = await getDocs(
  collectionGroup(db, "lotes")
);

contenedor.innerHTML = "";
const frag = document.createDocumentFragment();

const bloqueNom = document.createElement("section");

bloqueNom.innerHTML = `
  <h3>🏅 Nominaciones Josemari III</h3>
  <p style="opacity:.8">
    Cuenta cuántas veces ha sido nominado cada candidato.
  </p>
`;

if (snapNom.empty) {

  bloqueNom.insertAdjacentHTML(
    "beforeend",
    "<p>No hay nominaciones aún.</p>"
  );

} else {

  const conteo = {};
  const nominadores = {};
  const participacionPorLote = {};

  snapNom.forEach(docSnap => {

  if (!docSnap.ref.path.startsWith("nominaciones_2026/")) {
    return;
  }

  const data = docSnap.data() || {};

  // Solo documentos del sistema 2026
  if (data.edicion !== 2026) return;

    const usuario = data.usuario || "Desconocido";
    const votos = data.votos || {};

    const loteId = data.loteId || "lote_desconocido";

    participacionPorLote[loteId] ||= new Set();
    participacionPorLote[loteId].add(usuario);

    Object.entries(votos).forEach(
      ([categoria, nominados]) => {

        if (!Array.isArray(nominados)) return;

        conteo[categoria] ||= {};
        nominadores[categoria] ||= {};

        nominados.forEach(nominado => {

          conteo[categoria][nominado] =
            (conteo[categoria][nominado] || 0) + 1;

          (
            nominadores[categoria][nominado] ||= new Set()
          ).add(usuario);

        });
      }
    );
  });

  const todosLosUsuarios = Object.keys(loginMap);

LOTES.forEach((categoriasDelLote, indiceLote) => {

  const categoriasConResultados = categoriasDelLote.filter(
    categoria => conteo[categoria]
  );

  // Si este lote todavía no tiene resultados, no lo mostramos.
  if (categoriasConResultados.length === 0) return;

  const tituloLote = document.createElement("h3");
  tituloLote.textContent = `❄️ Lote ${indiceLote + 1}`;
  tituloLote.className = "resultado-titulo-lote";

  bloqueNom.appendChild(tituloLote);

  const loteId = `lote_${indiceLote + 1}`;

const hanParticipado =
  participacionPorLote[loteId] || new Set();

const faltan = todosLosUsuarios.filter(
  usuario => !hanParticipado.has(usuario)
);

const resumen = document.createElement("div");
resumen.className = "resultado-resumen-lote";

resumen.innerHTML = `
  <p>
    <strong>Participación:</strong>
    ${hanParticipado.size}/${todosLosUsuarios.length}
  </p>

  <p>
    <strong>Han enviado:</strong>
    ${
      hanParticipado.size
        ? Array.from(hanParticipado).join(", ")
        : "Nadie todavía"
    }
  </p>

  <p>
    <strong>Faltan:</strong>
    ${
      faltan.length
        ? faltan.join(", ")
        : "Nadie ✅"
    }
  </p>
`;

bloqueNom.appendChild(resumen);

  categoriasConResultados.forEach(categoria => {

    const mapa = conteo[categoria];

    const div = document.createElement("div");
    div.className = "resultado-categoria";

    const h4 = document.createElement("h4");
    h4.textContent = categoria;

    const ul = document.createElement("ul");

    const maxVotos = Math.max(
      ...Object.values(mapa),
      1
    );

    const ranking = Object.entries(mapa)
  .sort((a, b) => b[1] - a[1]);

    const votosCuarto =
      ranking.length >= 4
        ? ranking[3][1]
        : null;

    ranking.forEach(([nominado, total], indice) => {

        const li = document.createElement("li");

        const esTop4 =
          indice < 4 ||
          (votosCuarto !== null && total === votosCuarto);

        const hayEmpateEnCorte =
          votosCuarto !== null &&
          ranking.filter(([, votos]) => votos === votosCuarto).length > 1;

        li.className =
          esTop4
            ? "resultado-candidato resultado-top4"
            : "resultado-candidato";

        const quienes = Array.from(
          nominadores[categoria][nominado]
        ).join(", ");

        const porcentaje =
          Math.round((total / maxVotos) * 100);

        li.innerHTML = `
          <div class="resultado-linea">

            <span class="resultado-nombre">
              ${esTop4 ? "🏆 " : ""}
              ${nominado}
              ${
                esTop4
                  ? `<span class="resultado-finalista">
                  ${hayEmpateEnCorte && total === votosCuarto
                    ? "EMPATE TOP 4"
                    : "TOP 4"}
              </span>`
              : ""
            }
            </span>

            <strong>${total}</strong>

          </div>

          <div class="resultado-barra">
            <div
              class="resultado-barra-relleno"
              style="width:${porcentaje}%"
            ></div>
          </div>

          <div class="resultado-detalle">
            Nominado por: ${quienes}
          </div>
        `;

        ul.appendChild(li);
      });

    div.appendChild(h4);
    div.appendChild(ul);

    bloqueNom.appendChild(div);
  });

});

}


    /* =======================
   BLOQUE — VOTACIÓN FINAL
======================= */

const bloqueVot = document.createElement("section");
bloqueVot.className = "resultados-final";

bloqueVot.innerHTML = `
  <div class="resultados-final-header">
    <h3>🗳️ Votación Final</h3>
    <p>Resultados provisionales de la votación final.</p>
  </div>
`;

const votosPorCat = {};
const votantes = new Set();

const votantesPorLote = {
  lote_1: new Set(),
  lote_2: new Set(),
  lote_3: new Set()
};

snapVotos.forEach(docSnap => {

  if (!docSnap.ref.path.startsWith("votaciones_finales_2026/")) {
    return;
  }

  const data = docSnap.data() || {};

  if (data.edicion !== 2026) return;

  const usuario = data.usuario || "Desconocido";
  const votos = data.votos || {};
  const loteId = data.loteId;

if (votantesPorLote[loteId]) {
  votantesPorLote[loteId].add(usuario);
}

  votantes.add(usuario);

  Object.entries(votos).forEach(([categoria, voto]) => {

    votosPorCat[categoria] ||= [];

    votosPorCat[categoria].push({
      voto,
      user: usuario
    });

  });

});

if (Object.keys(votosPorCat).length === 0) {

  bloqueVot.insertAdjacentHTML(
    "beforeend",
    `<p class="resultados-vacio">No hay votos todavía.</p>`
  );

} else {

  LOTES_VOTACION.forEach((categoriasDelLote, indiceLote) => {

  const numeroLote = indiceLote + 1;
  const loteId = `lote_${numeroLote}`;

  const categoriasConVotos = categoriasDelLote.filter(
    categoria => votosPorCat[categoria]
  );

  if (categoriasConVotos.length === 0) return;

  const tituloLote = document.createElement("h3");
  tituloLote.className = "resultado-titulo-lote";
  tituloLote.textContent = `❄️ Lote ${numeroLote}`;

  bloqueVot.appendChild(tituloLote);

  const todosLosUsuarios = Object.keys(loginMap);

  const hanVotado =
    votantesPorLote[loteId] || new Set();

  const faltan = todosLosUsuarios.filter(
    usuario => !hanVotado.has(usuario)
  );

  const resumen = document.createElement("div");
  resumen.className = "resultado-resumen-lote";

  resumen.innerHTML = `
    <p>
      <strong>Participación:</strong>
      ${hanVotado.size}/${todosLosUsuarios.length}
    </p>

    <p>
      <strong>Han votado:</strong>
      ${
        hanVotado.size
          ? Array.from(hanVotado).join(", ")
          : "Nadie todavía"
      }
    </p>

    <p>
      <strong>Faltan:</strong>
      ${
        faltan.length
          ? faltan.join(", ")
          : "Nadie ✅"
      }
    </p>
  `;

  bloqueVot.appendChild(resumen);

  categoriasConVotos.forEach(cat => {

    const lista = votosPorCat[cat];

    const tarjeta = document.createElement("div");
    tarjeta.className = "resultado-final-categoria";

    const titulo = document.createElement("h4");
    titulo.textContent = cat;

    tarjeta.appendChild(titulo);

    const cuenta = {};
    const detalle = {};

    lista.forEach(({ voto, user }) => {

      cuenta[voto] = (cuenta[voto] || 0) + 1;
      (detalle[voto] ||= new Set()).add(user);

    });

    const ranking = Object.entries(cuenta)
      .sort((a, b) => b[1] - a[1]);

    const totalVotosCategoria = lista.length;

    ranking.forEach(([opcion, n], indice) => {

      const fila = document.createElement("div");
      fila.className =
        "resultado-final-opcion resultado-candidato";

      const votosLider = ranking[0]?.[1] ?? 0;
      const esLider = n === votosLider;

      if (esLider) {
        fila.classList.add(
        "resultado-final-lider",
        "resultado-top4"
      );
      }
      

      const porcentaje =
        Math.round((n / totalVotosCategoria) * 100);

      fila.innerHTML = `
        <div class="resultado-final-linea">

          <span class="resultado-final-nombre">
            ${esLider ? "🏆 " : ""}
            ${opcion}
            ${esLider
  ? `<span class="resultado-final-badge">
      ${ranking.filter(([, votos]) => votos === votosLider).length > 1
        ? "EMPATE LÍDER"
        : "LÍDER"}
     </span>`
  : ''
}
          </span>

          <strong>${n} voto${n !== 1 ? "s" : ""}</strong>

        </div>

        <div class="resultado-final-barra">
          <div
            class="resultado-final-barra-fill"
            style="width:${porcentaje}%"
          ></div>
        </div>

        <div class="resultado-final-detalle">
          Votado por: ${Array.from(detalle[opcion]).join(", ")}
        </div>
      `;

      tarjeta.appendChild(fila);

    });

    bloqueVot.appendChild(tarjeta);

  });

});

 }

    frag.appendChild(bloqueVot);
    frag.appendChild(bloqueNom);

    contenedor.replaceChildren(frag);

  } catch (error) {
    console.error("Error cargando resultados:", error);
    contenedor.innerHTML = "<p>Error al cargar resultados.</p>";
  } finally {
    _cargandoResultados = false;
  }
}

window.cargarResultados = cargarResultados;


/* ============================================================
   BORRADO MASIVO
============================================================ */
async function borrarColeccion(nombreColeccion) {
  try {
    let borrados = 0;
    
    while (true) {
      const q = query(collection(db, nombreColeccion), limit(400));
      const snap = await getDocs(q);
      if (snap.empty) break;

      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();

      borrados += snap.size;
      await new Promise(r => setTimeout(r, 50));
    }

    alert(`Se han borrado ${borrados} documentos de "${nombreColeccion}".`);
    if (typeof cargarResultados === 'function') cargarResultados();

  } catch (error) {
    console.error(`Error borrando ${nombreColeccion}:`, error);
    alert(`Error al borrar "${nombreColeccion}".`);
  }
}

async function borrarVotacionesFinales2026() {
  try {
    let borrados = 0;

    const snap = await getDocs(
      collectionGroup(db, "lotes")
    );

    for (const docSnap of snap.docs) {

      if (
        !docSnap.ref.path.startsWith(
          "votaciones_finales_2026/"
        )
      ) {
        continue;
      }

      const data = docSnap.data() || {};

      if (data.edicion !== 2026) {
        continue;
      }

      await deleteDoc(docSnap.ref);
      borrados++;
    }

    alert(
      `Se han borrado ${borrados} documentos de votación final 2026.`
    );

    if (typeof cargarResultados === "function") {
      cargarResultados();
    }

  } catch (error) {

    console.error(
      "Error borrando votaciones finales 2026:",
      error
    );

    alert(
      "Error al borrar las votaciones finales 2026."
    );
  }
}

async function borrarNominaciones2026() {

  try {

    let borrados = 0;

    while (true) {

      const q = query(
        collectionGroup(db, "lotes"),
        where("edicion", "==", 2026),
        limit(400)
      );

      const snap = await getDocs(q);

      if (snap.empty) break;

      const batch = writeBatch(db);

      snap.docs.forEach(d => {
        batch.delete(d.ref);
      });

      await batch.commit();

      borrados += snap.size;
    }

    alert(
      `Se han borrado ${borrados} documentos de nominaciones 2026.`
    );

    if (typeof cargarResultados === "function") {
      cargarResultados();
    }

  } catch (error) {

    console.error(
      "Error borrando nominaciones 2026:",
      error
    );

    alert(
      "Error al borrar las nominaciones 2026."
    );
  }
}


/* Helpers botón de carga */
function setBtnLoading(btn, txt) {
  if (!btn) return;
  btn.dataset.prev = btn.innerText;
  btn.disabled = true;
  btn.innerText = txt;
}

function unsetBtnLoading(btn) {
  if (!btn) return;
  btn.disabled = false;
  btn.innerText = btn.dataset.prev || btn.innerText;
  delete btn.dataset.prev;
}
// Listeners de los 3 botones del panel de resultados
const btnBorrarVotos = document.getElementById('borrarVotos');
const btnBorrarNomin = document.getElementById('borrarNominaciones');
const btnReset       = document.getElementById('restaurarVotaciones');

if (btnBorrarVotos && !btnBorrarVotos.dataset.bound) {
  btnBorrarVotos.dataset.bound = "1";
  btnBorrarVotos.addEventListener('click', async () => {
    if (!confirm("Vas a BORRAR definitivamente TODOS los votos de la votación final. ¿Continuar?")) return;
    setBtnLoading(btnBorrarVotos, 'Borrando…');
    await borrarVotacionesFinales2026();

    unsetBtnLoading(btnBorrarVotos);
    if (typeof cargarResultados === 'function') cargarResultados();
  });
}

if (btnBorrarNomin && !btnBorrarNomin.dataset.bound) {
  btnBorrarNomin.dataset.bound = "1";
  btnBorrarNomin.addEventListener('click', async () => {
    if (!confirm("Vas a BORRAR definitivamente TODAS las nominaciones. ¿Continuar?")) return;
    setBtnLoading(btnBorrarNomin, 'Borrando…');
    await borrarNominaciones2026();
    unsetBtnLoading(btnBorrarNomin);
    if (typeof cargarResultados === 'function') cargarResultados();
  });
}

if (btnReset && !btnReset.dataset.bound) {
  btnReset.dataset.bound = "1";
  btnReset.addEventListener('click', async () => {
    if (!confirm("Iniciar una NUEVA ronda de votaciones. Los registros anteriores se conservarán. ¿Continuar?")) return;
    try {
      const nuevoCiclo = await aumentarCiclo();
      alert(`¡Listo! Se ha iniciado el ciclo ${nuevoCiclo}. Todos pueden volver a votar.`);
      if (typeof cargarResultados === 'function') cargarResultados();
      if (window.actualizarEstadoBotonNominaciones) await window.actualizarEstadoBotonNominaciones();
      if (window.actualizarEstadoBotonVotacion) await window.actualizarEstadoBotonVotacion();
    } catch (e) {
      console.error(e);
      alert("No se pudo iniciar la nueva ronda.");
    }
  });
}


// ===============================
// Modal de categorías
// ===============================
const modalCategoria = document.getElementById("modalCategoria");
const modalImgCat = document.getElementById("modalImagenCategoria");
const modalDescCat = document.getElementById("modalDescripcionCategoria");
const modalTituloCat = document.getElementById("modalTituloCategoria");
const cerrarCat = modalCategoria.querySelector(".cerrar");

document.querySelectorAll(".categoria").forEach(cat => {
  cat.addEventListener("click", () => {
    const titulo = cat.querySelector("h3").textContent.trim();

    modalImgCat.src = cat.querySelector("img").src;
    modalImgCat.alt = titulo;

    modalTituloCat.textContent = titulo;
    modalDescCat.textContent = cat.dataset.descripcion;
    modalCategoria.style.display = "block";
  });
});

cerrarCat.addEventListener("click", () => {
  modalCategoria.style.display = "none";
});

window.addEventListener("click", (e) => {
  if (e.target === modalCategoria) {
    modalCategoria.style.display = "none";
  }
});
// ===============================
// DESCRIPCIONES DE PARTICIPANTES
// ===============================
const descripciones = {
  "Asieras": "",
  "Rulillas": "",
  "Darawayas": "",
  "Ivanpechotes": "",
  "DaniGG": "",
  "Lusilu": "",
  "Almansa": "",
  "Robertuki": "",
  "Toñaco": "",
  "Manolo": "",
  "Kastor": "",
  "Maria": "",
  "Gamepro": "",
  "El Enano": "",
  "Poru": "",
  "Ikardo": "",
  "Fermoriv": "",
  "Lab el Viejo": ""
};



/* ==========================================
   PALMARÉS HISTÓRICO — JOSEMARI I Y II
========================================== */

/*
  Formato de cada premio:
  ["Categoría", año, "nombre-del-archivo", "detalle opcional"]

  Los archivos se buscan en:
  fotos/Palmares/2024/
  fotos/Palmares/2025/
*/

const palmaresJosemari = {

  "Asieras": [
    ["Fiestero del Año", 2024, "fiestero2024"],
    ["Mote del Año", 2024, "mote2024", "Chichotas"],
    ["Dúo del Año", 2024, "duo2024"],
    ["Pareja del Año", 2024, "pareja2024"],
    ["MVP del Año", 2024, "mvp2024"],

    ["Palabra/Frase del Año", 2025, "palabra", "Vamos No Me Jodas"],
    ["Fiesta del Año", 2025, "fiesta", "Proyecto X"],
    ["Fail del Año", 2025, "fail", "Tele por la Ventana"],
    ["MVP del Año", 2025, "mvp"]
  ],

  "Rulillas": [
    ["Cuñao del Año", 2024, "cuñao2024"],
    ["Palabra/Frase del Año", 2024, "palabrafrase2024", "A veeeeeer"],
    ["Dúo del Año", 2024, "duo2024"],

    ["Picado del Año", 2025, "picado2025"],
    ["Soltero del Año", 2025, "soltero"],
    ["Palabra/Frase del Año", 2025, "palabra", "Vamos No Me Jodas"],
    ["Fiesta del Año", 2025, "fiesta", "Proyecto X"]
  ],

  "Darawayas": [
    ["Más Atractivo del Año", 2024, "atractivo2024"],
    ["Fail del Año", 2024, "fail2024", "Azulejo Roto"],

    ["Broma del Año", 2025, "broma", "Grabaciones Cagada"]
  ],

  "Ivanpechotes": [
    ["Ludópata del Año", 2024, "ludopata2024"],
    ["Más Gracioso del Año", 2024, "gracioso2024"],

    ["Meme del Año", 2025, "meme", "Fer en las Tetorras de Clara"],
    ["Baile del Año", 2025, "Baile", "Ivanpe x Mozos"],
    ["Palabra/Frase del Año", 2025, "palabra", "Vamos No Me Jodas"]
  ],

  "DaniGG": [
    ["Salido del Año", 2024, "salido2024"],
    ["Borracho del Año", 2024, "borracho2024"],

    ["Fiesta del Año", 2025, "fiesta", "Proyecto X"],
    ["Broma del Año", 2025, "broma", "Lanzamiento de Objetos a Piscina"]
  ],

  "Lusilu": [
    ["Viajero del Año", 2024, "viajero2024"],
    ["Piba del Año", 2024, "piba2024"],

    ["Trío/Cuarteto del Año", 2025, "trio"],
    ["Papi/Mami del Año", 2025, "papi"]
  ],

  "Almansa": [
    ["Piba del Año", 2024, "piba2024"],

    ["Trío/Cuarteto del Año", 2025, "trio"],
    ["Viajero del Año", 2025, "viajero"]
  ],

  "Toñaco": [
    ["Rayado del Año", 2024, "rayado2024"],
    ["Mote del Año", 2024, "mote2024", "Pocoyo"],

    ["Picado del Año", 2025, "picado2025"],
    ["Fiesta del Año", 2025, "fiesta", "Proyecto X"],
    ["Foto del Año", 2025, "foto", "Porno X"]
  ],

  "Manolo": [
    ["Autistada del Año", 2024, "autistada2024", "Un Verano Sin Manu"],
    ["Decepción del Año", 2024, "decepcion2024"],

    ["Correón del Año", 2025, "correon"]
  ],

  "Kastor": [
    ["Mejor Imitador de Rulas", 2024, "imitador2024"],

    ["Vídeo del Año", 2025, "video", "Castor alimentando a Castor"],
    ["Broma del Año", 2025, "broma", "Grabaciones Cagada"]
  ],

  "Maria": [
    ["Piba del Año", 2024, "piba2024"],

    ["Trío/Cuarteto del Año", 2025, "trio"],
    ["Borracho del Año", 2025, "borracho"],
    ["MVP del Año", 2025, "mvp"]
  ],

  "Gamepro": [
    ["Ligón del Año", 2024, "ligon2024"],
    ["Revelación del Año", 2024, "revelacion2024"],

    ["Foto del Año", 2025, "foto", "Porno X"]
  ],

  "El Enano": [
    ["Soltero del Año", 2024, "soltero2024"],

    ["El Que Mejor Viste del Año", 2025, "mejorviste"]
  ],

  "Poru": [
    ["Chef del Año", 2024, "chef2024"],
    ["Mote del Año", 2024, "mote2024", "Puro, Ropu, Forgotten"],

    ["Braihot del Año", 2025, "braihot"],
    ["Llorón del Año", 2025, "lloron"],
    ["Mote del Año", 2025, "mote", "Cafetera"],
    ["Revelación del Año", 2025, "revelacion"]
  ],

  "Ikardo": [
    ["Mejor Personaje Fuera de JYP", 2024, "personaje2024"],

    ["Guarrete del Año", 2025, "guarrete"],
    ["Fiestero del Año", 2025, "fiestero"],
    ["Fiesta del Año", 2025, "fiesta", "Proyecto X"]
  ],

  "Lab el Viejo": [
    ["Viajero del Año", 2024, "viajero2024"],
    ["Salido del Año", 2024, "salido2024"],
    ["Foto del Año", 2024, "foto2024",
      "Labrada recogiendo la mesa en Boombastic"],

    ["Mensaje del Año", 2025, "mensaje",
      "Haberlo Preguntado Mañana"],
    ["Foto del Año", 2025, "foto", "Beso de Judas"]
  ]

};


/* ==========================================
   ABRIR EL MODAL CON EL PALMARÉS
========================================== */

const modal = document.getElementById("modalParticipante");
const modalImg = document.getElementById("modalImagen");
const modalNombre = document.getElementById("modalNombre");
const modalPalmares = document.getElementById("modalPalmares");
const modalDescripcion = document.getElementById("modalDescripcion");
const spanCerrar = modal.querySelector(".cerrar");


/* Buscar automáticamente la extensión real */

function buscarImagenPremio(img, año, archivo) {

  const extensiones = [".png", ".jpg", ".jpeg", ".webp"];

  const carpeta = `fotos/Palmares/${año}/`;

  let intento = 0;

  function probarSiguiente() {

    if (intento >= extensiones.length) {
      // No se encontró la diapositiva
      img.style.display = "none";
      return;
    }

    img.src = carpeta + archivo + extensiones[intento];

    intento++;
  }

  img.onerror = probarSiguiente;

  probarSiguiente();
}


/* Crear el HTML de un premio */

function crearTarjetaPremio(premio) {

  const [categoria, año, archivo, detalle] = premio;

  const tarjeta = document.createElement("div");
  tarjeta.className = "premio-item";

  const miniatura = document.createElement("img");

  miniatura.alt = `Diapositiva de ${categoria} (${año})`;
  miniatura.loading = "lazy";

  buscarImagenPremio(miniatura, año, archivo);

  const texto = document.createElement("p");

  const detalleTexto = detalle ? ` (${detalle})` : "";

  texto.textContent =
    `Ganador de ${categoria}${detalleTexto} (${año})`;

  tarjeta.append(miniatura, texto);

  return tarjeta;
}


/* Rellenar la ventana al pulsar una fotografía */

document.querySelectorAll("#participantes .participante").forEach(part => {

  part.addEventListener("click", () => {

    const img = part.querySelector("img");
    const nombre = part.querySelector("h3").textContent.trim();

    // Fotografía original
    modalImg.src = img.src;
    modalImg.alt = nombre;

    // Nombre en la parte derecha
    modalNombre.textContent = nombre;

    // Eliminar premios del participante anterior
    modalPalmares.replaceChildren();

    // Buscar el palmarés correspondiente
    const premios = palmaresJosemari[nombre] || [];

    if (premios.length === 0) {

      const mensaje = document.createElement("p");

      mensaje.textContent =
        "Todavía no tiene premios en su palmarés.";

      modalPalmares.appendChild(mensaje);

    } else {

      // Los premios más antiguos aparecen primero
      premios.forEach(premio => {

        const tarjeta = crearTarjetaPremio(premio);

        modalPalmares.appendChild(tarjeta);

      });
    }

    // Ocultamos la descripción antigua
    if (modalDescripcion) {
      modalDescripcion.hidden = true;
      modalDescripcion.textContent = "";
    }

    // Abrir la ventana
    modal.style.display = "block";

    // Empezar siempre arriba
    modal.querySelector(".modal-contenido").scrollTop = 0;

  });

});


/* CERRAR LA VENTANA */

spanCerrar.onclick = () => {
  modal.style.display = "none";
};

window.addEventListener("click", evento => {
  if (evento.target === modal) {
    modal.style.display = "none";
  }
});

document.addEventListener("keydown", evento => {
  if (evento.key === "Escape" &&
      modal.style.display === "block") {

    modal.style.display = "none";
  }
});

/* ==========================================
   ABRIR Y CERRAR EL MENÚ MÓVIL
========================================== */

const btnMenuMovil = document.getElementById("btnMenuMovil");
const menuPrincipal = document.getElementById("menuPrincipal");

if (btnMenuMovil && menuPrincipal) {

  function cerrarMenuMovil() {
    menuPrincipal.classList.remove("menu-abierto");

    btnMenuMovil.textContent = "☰";
    btnMenuMovil.setAttribute("aria-expanded", "false");
    btnMenuMovil.setAttribute("aria-label", "Abrir menú");
  }

  btnMenuMovil.addEventListener("click", () => {
    const abierto = menuPrincipal.classList.toggle("menu-abierto");

    btnMenuMovil.textContent = abierto ? "✕" : "☰";
    btnMenuMovil.setAttribute("aria-expanded", String(abierto));
    btnMenuMovil.setAttribute(
      "aria-label",
      abierto ? "Cerrar menú" : "Abrir menú"
    );
  });

  // Cerrar automáticamente cuando se elige una sección
  menuPrincipal.addEventListener("click", (evento) => {
    if (evento.target.closest("button")) {
      cerrarMenuMovil();
    }
  });

  // También se puede cerrar con Escape
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      cerrarMenuMovil();
    }
  });
}


/* RESALTAR EL APARTADO ACTIVO */

const botonesNavegacion = document.querySelectorAll(
  "nav.top .nav-actions .btn"
);

botonesNavegacion.forEach((boton) => {
  boton.addEventListener("click", () => {
    botonesNavegacion.forEach((otroBoton) => {
      otroBoton.classList.remove("nav-activo");
    });

    boton.classList.add("nav-activo");
  });
});

// Inicio seleccionado al cargar la página
const botonInicio = [...botonesNavegacion].find(
  (boton) => boton.textContent.trim() === "Inicio"
);

if (botonInicio) {
  botonInicio.classList.add("nav-activo");
}




/* ==========================================
   MUSEO DEL HIELO — EXPOSICIÓN DEFINITIVA
========================================== */

/* Fotografías de los participantes */

const fotosMuseo = {
  "Asieras": "fotos/asieras.jpeg",
  "Rulillas": "fotos/rulillas.jpeg",
  "Darawayas": "fotos/dario.jpeg",
  "Ivanpechotes": "fotos/ivanp.jpeg",
  "DaniGG": "fotos/dani.jpeg",
  "Lusilu": "fotos/Lucia.jpeg",
  "Almansa": "fotos/ines.jpeg",
  "Toñaco": "fotos/marco.jpeg",
  "Manolo": "fotos/manu.jpeg",
  "Kastor": "fotos/mario.jpeg",
  "Maria": "fotos/maria.jpeg",
  "Gamepro": "fotos/gamepro.jpeg",
  "El Enano": "fotos/fervico.jpeg",
  "Poru": "fotos/Poru.jpeg",
  "Ikardo": "fotos/iker.jpeg",
  "Lab el Viejo": "fotos/labrada.jpeg",
  "Rober": "fotos/rober.jpeg",
  "Fermoriv": "fotos/Fermoriv.jpeg"
};


/* ==========================================
   GANADORES HISTÓRICOS ADICIONALES
========================================== */

const extrasMuseo = {

  2024: [
    ["Rober", "El Que Mejor Viste del Año"],
    ["Fergo", "Vídeo del Año"],
    ["Piedrabuena", "Fiesta del Año"],
    ["La Eurocopa", "Mejor Momento del Año"]
  ],

  2025: [
    ["Ana Rosa", "Objeto del Año"],
    ["Fermoriv", "Peor Momento del Año"],
    ["Pepito", "Mejor Personaje Fuera de JYP"],
    ["Carrera con tío borracho", "Mejor Momento del Año"],
    ["Fermoriv", "Foto del Año", "Beso de Judas"],
    ["Rober", "Decepción del Año"],
    ["Robo de Botellas X", "Autistada del Año"]
  ]

};


/* ==========================================
   FOTOGRAFÍAS DE CADA CATEGORÍA
========================================== */

/*
  Estos nombres corresponden a los archivos
  de fotos/Museo/2024 y fotos/Museo/2025.

  No escribimos aquí la extensión, porque
  se buscará automáticamente.
*/

const imagenesMuseo = {

  2024: {
    "Autistada del Año": "autistada",
    "Borracho del Año": "borracho",
    "Chef del Año": "chef",
    "Cuñao del Año": "cuñao",
    "Decepción del Año": "decepcion",
    "Dúo del Año": "duo",
    "Fail del Año": "fail",
    "Fiesta del Año": "fiesta",
    "Fiestero del Año": "fiestero",
    "Foto del Año": "foto",
    "Ligón del Año": "ligon",
    "Ludópata del Año": "ludopata",
    "Más Atractivo del Año": "atractivo",
    "Más Gracioso del Año": "gracioso",
    "Mejor Imitador de Rulas": "imitador",
    "Mejor Momento del Año": "momento",
    "Mejor Personaje Fuera de JYP": "personaje",
    "El Que Mejor Viste del Año": "mejorviste",
    "MVP del Año": "mvp",
    "Palabra/Frase del Año": "palabra",
    "Pareja del Año": "pareja",
    "Piba del Año": "piba",
    "Rayado del Año": "rayado",
    "Revelación del Año": "revelacion",
    "Soltero del Año": "soltero",
    "Vídeo del Año": "video"
  },

  2025: {
    "Autistada del Año": "autistada",
    "Baile del Año": "baile",
    "Braihot del Año": "brainhot",
    "Borracho del Año": "borracho",
    "Correón del Año": "correa",
    "Decepción del Año": "decepcion",
    "El Que Mejor Viste del Año": "mejorviste",
    "Fail del Año": "fail",
    "Fiesta del Año": "fiesta",
    "Fiestero del Año": "fiestero",
    "Guarrete del Año": "guarrete",
    "Llorón del Año": "lloron",
    "Mejor Momento del Año": "mejormomento",
    "Mejor Personaje Fuera de JYP": "personaje",
    "Meme del Año": "meme",
    "Mensaje del Año": "mensaje",
    "Mote del Año": "mote",
    "Objeto del Año": "objeto",
    "Papi/Mami del Año": "papimami",
    "Palabra/Frase del Año": "palabra",
    "Peor Momento del Año": "peormomento",
    "Revelación del Año": "revelacion",
    "Soltero del Año": "soltero",
    "Trío/Cuarteto del Año": "trio",
    "Viajero del Año": "viajero",
    "Vídeo del Año": "videos"
  }

};


/* ==========================================
   FOTOGRAFÍAS DE PREMIOS COMPARTIDOS
========================================== */

function elegirImagenMuseo(año, categoria, ganador, detalle) {

  if (año === 2024) {

    if (categoria === "Mote del Año") {
      if (ganador === "Asieras") return "mote1";
      if (ganador === "Toñaco") return "mote2";
      if (ganador === "Poru") return "mote3";
    }

    if (categoria === "Salido del Año") {
      return ganador === "DaniGG"
        ? "salido1"
        : "salido2";
    }

    if (categoria === "Viajero del Año") {
      return ganador === "Lab el Viejo"
        ? "viajero1"
        : "viajero2";
    }

  }

  if (año === 2025) {

    if (categoria === "Foto del Año") {
      return detalle === "Beso de Judas"
        ? "foto2"
        : "foto1";
    }

    if (categoria === "Broma del Año") {
      return detalle === "Grabaciones Cagada"
        ? "broma2"
        : "broma1";
    }

    if (categoria === "MVP del Año") {
      return ganador === "Maria"
        ? "mvp1"
        : "mvp2";
    }

    if (categoria === "Picado del Año") {
      return ganador === "Toñaco"
        ? "picado1"
        : "picado2";
    }

  }

  return imagenesMuseo[año]?.[categoria] || null;
}


/* ==========================================
   RECOPILAR TODOS LOS GANADORES
========================================== */

function obtenerGanadoresMuseo(año) {

  const resultado = [];

  // Los 16 participantes y sus premios.
  Object.entries(palmaresJosemari).forEach(
    ([nombre, premios]) => {

      premios.forEach(premio => {

        const [categoria, añoPremio, archivo, detalle] = premio;

        if (añoPremio !== año) return;

        resultado.push({
          nombre,
          categoria,
          detalle: detalle || "",
          foto: fotosMuseo[nombre] || null
        });

      });

    }
  );

  // Ganadores históricos adicionales.
  (extrasMuseo[año] || []).forEach(
    ([nombre, categoria, detalle = ""]) => {

      resultado.push({
        nombre,
        categoria,
        detalle,
        foto: fotosMuseo[nombre] || null
      });

    }
  );

  return resultado;
}


/* ==========================================
   CARGAR FOTOS Y VÍDEOS DEL MUSEO
========================================== */

function crearMedioMuseo(año, archivo, titulo) {

  const contenedor = document.createElement("div");
  contenedor.className = "mh-medio";

  if (!archivo) {
    contenedor.textContent = "🏆";
    contenedor.classList.add("mh-sin-foto");
    return contenedor;
  }

  const base = `fotos/Museo/${año}/${archivo}`;

  // Archivos que aparecen como vídeo en tus carpetas.
  const esVideo =
    (año === 2024 && archivo === "video") ||
    (año === 2025 &&
      ["baile","brainhot", "meme", "videos"].includes(archivo));

  if (esVideo) {

    const video = document.createElement("video");

    video.controls = true;
    video.preload = "none";
    video.playsInline = true;
    video.setAttribute("aria-label", titulo);

    const extensiones = [".mp4", ".webm", ".mov"];
    let intento = 0;

    video.addEventListener("error", () => {
      if (intento < extensiones.length) {
        video.src = base + extensiones[intento++];
        video.load();
      } else {
        contenedor.textContent =
          "Vídeo no disponible. Comprueba su formato.";
      }
    });

    video.src = base + extensiones[intento++];

    contenedor.appendChild(video);

    return contenedor;
  }

  // Fotografías.
  const img = document.createElement("img");

  img.alt = titulo;
  img.loading = "lazy";

  const extensiones = [".jpg", ".jpeg", ".png", ".webp"];
  let intento = 0;

  img.onerror = () => {

    if (intento < extensiones.length) {
      img.src = base + extensiones[intento++];
    } else {
      contenedor.textContent = "Fotografía no disponible";
    }

  };

  img.src = base + extensiones[intento++];

  contenedor.appendChild(img);

  // Abrir la fotografía en grande.
  img.addEventListener("click", () => {
    if (!img.naturalWidth) return;

    const visor = document.getElementById("mhVisorFoto");
    const imagenGrande = document.getElementById("mhImagenGrande");

    imagenGrande.src = img.src;
    imagenGrande.alt = titulo;

    if (!visor.open) visor.showModal();
  });

  img.title = "Pulsar para ampliar";

  return contenedor;
}


/* ==========================================
   CONSTRUIR VITRINAS POR CATEGORÍA
========================================== */

function construirSalaMuseo(año) {

  const contenedor = document.getElementById(
    `museoGanadores${año}`
  );

  if (!contenedor) return;

  contenedor.replaceChildren();

  const ganadores = obtenerGanadoresMuseo(año);

  // Agrupar por categoría.
  const grupos = new Map();

  ganadores.forEach(ganador => {

    if (!grupos.has(ganador.categoria)) {
      grupos.set(ganador.categoria, []);
    }

    grupos.get(ganador.categoria).push(ganador);

  });

  // Orden alfabético de las categorías.
  const categoriasOrdenadas = [...grupos.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "es"));

  categoriasOrdenadas.forEach(([categoria, personas]) => {

    const vitrina = document.createElement("article");
    vitrina.className = "mh-vitrina";

    const titulo = document.createElement("h4");
    titulo.textContent = "🏆 " + categoria;

    const galeria = document.createElement("div");
    galeria.className = "mh-galeria";

    /*
      Agrupamos los premios compartidos que
      tienen la misma fotografía y detalle.
    */
    const momentos = new Map();

    personas.forEach(persona => {

      const archivo = elegirImagenMuseo(
        año,
        categoria,
        persona.nombre,
        persona.detalle
      );

      const clave = `${archivo || "sin-foto"}|${persona.detalle}`;

      if (!momentos.has(clave)) {
        momentos.set(clave, {
          archivo,
          detalle: persona.detalle,
          ganadores: []
        });
      }

      momentos.get(clave).ganadores.push(persona);

    });

    momentos.forEach(momento => {

      const pieza = document.createElement("div");
      pieza.className = "mh-momento";

      const medio = crearMedioMuseo(
        año,
        momento.archivo,
        categoria
      );

      const lista = document.createElement("div");
      lista.className = "mh-nombres";

      momento.ganadores.forEach(ganador => {

        const nombre = document.createElement("span");
        nombre.className = "mh-nombre";
        nombre.textContent = ganador.nombre;

        lista.appendChild(nombre);

      });

      pieza.appendChild(medio);

      if (momento.detalle) {
        const detalle = document.createElement("p");
        detalle.className = "mh-detalle";
        detalle.textContent = momento.detalle;
        pieza.appendChild(detalle);
      }

      pieza.appendChild(lista);

      galeria.appendChild(pieza);

    });

    vitrina.append(titulo, galeria);
    contenedor.appendChild(vitrina);

  });

}


/* ==========================================
   NAVEGACIÓN DEL MUSEO
========================================== */

function mostrarVistaMuseo(año = null) {

  const vestibulo = document.getElementById("museoVestibulo");
  const sala2024 = document.getElementById("museoSala2024");
  const sala2025 = document.getElementById("museoSala2025");

  vestibulo.hidden = año !== null;
  sala2024.hidden = año !== 2024;
  sala2025.hidden = año !== 2025;

  document.getElementById("museo").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

}

document.querySelectorAll("[data-museo-abrir]")
  .forEach(boton => {

    boton.addEventListener("click", () => {
      mostrarVistaMuseo(Number(boton.dataset.museoAbrir));
    });

  });

document.querySelectorAll(".mh-volver")
  .forEach(boton => {

    boton.addEventListener("click", () => {
      mostrarVistaMuseo();
    });

  });


/* ==========================================
   VISOR DE FOTOGRAFÍAS
========================================== */

const visorMuseo = document.createElement("dialog");

visorMuseo.id = "mhVisorFoto";
visorMuseo.className = "mh-visor-foto";

visorMuseo.innerHTML = `
  <button type="button" class="mh-cerrar-foto"
          aria-label="Cerrar fotografía">✕</button>
  <img id="mhImagenGrande" alt="">
`;

document.body.appendChild(visorMuseo);

visorMuseo.querySelector(".mh-cerrar-foto")
  .addEventListener("click", () => visorMuseo.close());

visorMuseo.addEventListener("click", evento => {
  if (evento.target === visorMuseo) {
    visorMuseo.close();
  }
});


/* CONSTRUIR LAS DOS SALAS */

construirSalaMuseo(2024);
construirSalaMuseo(2025);

/* ==========================================
   CONTADOR HASTA LA GALA
========================================== */

(() => {

  const dias = document.getElementById("contadorDias");
  const horas = document.getElementById("contadorHoras");
  const minutos = document.getElementById("contadorMinutos");
  const segundos = document.getElementById("contadorSegundos");

  if (!dias || !horas || !minutos || !segundos) return;

  // Fecha oficial de la gala
  const fechaGala = new Date("2026-12-30T20:30:00");

  function actualizarContador() {

    const ahora = new Date();

    let diferencia =
      fechaGala.getTime() - ahora.getTime();

    if (diferencia <= 0) {

      dias.textContent = "00";
      horas.textContent = "00";
      minutos.textContent = "00";
      segundos.textContent = "00";

      return;
    }

    const d = Math.floor(
      diferencia / (1000 * 60 * 60 * 24)
    );

    diferencia %= (1000 * 60 * 60 * 24);

    const h = Math.floor(
      diferencia / (1000 * 60 * 60)
    );

    diferencia %= (1000 * 60 * 60);

    const m = Math.floor(
      diferencia / (1000 * 60)
    );

    diferencia %= (1000 * 60);

    const s = Math.floor(
      diferencia / 1000
    );

    dias.textContent = String(d).padStart(2, "0");
    horas.textContent = String(h).padStart(2, "0");
    minutos.textContent = String(m).padStart(2, "0");
    segundos.textContent = String(s).padStart(2, "0");
  }

  actualizarContador();

  setInterval(
    actualizarContador,
    1000
  );

})();

/* ==========================================
   SISTEMA DE EASTER EGGS
========================================== */

(() => {

  const TOTAL_EASTER_EGGS = 5;

  function obtenerClaveEasterEggs() {
    const usuario =
      localStorage.getItem("usuarioLogueado") || "invitado";

    return `easterEggsJosemari_${usuario}`;
    }

  let encontrados = JSON.parse(
    localStorage.getItem(obtenerClaveEasterEggs()) || "[]"
  );

  const contador =
    document.getElementById("easterEggCounter");


  /* ==========================================
     ACTUALIZAR PÁGINA EASTER EGGS
  ========================================== */

  function actualizarPaginaEasterEggs() {

    const datos = {

      "logo": {
        nombre: "Bienvenido al hielo",
        descripcion:
          "Has descubierto uno de los secretos de la expedición."
      },

      "cartel": {
        nombre: "El cartel se ha descongelado",
        descripcion:
          "Algo extraño escondía el cartel oficial."
      },

      "codigo-josemari": {
        nombre: "Código Josemari",
        descripcion:
          "Has activado el protocolo secreto Josemari."
      },

      "pinguinos": {
        nombre: "Expedición Polar",
        descripcion:
          "Los pingüinos escondían más de lo que parecía."
      },

      "secuencia-menu": {
        nombre: "Ruta secreta",
        descripcion:
          "Has completado la ruta oculta de los Josemari."
      }

    };


    document
      .querySelectorAll(".easter-card")
      .forEach(card => {

        const id = card.dataset.easter;

        const encontrado =
          encontrados.includes(id);

        const icono =
          card.querySelector(".easter-card-icono");

        const titulo =
          card.querySelector("h3");

        const descripcion =
          card.querySelector("p");

        const estado =
          card.querySelector(".easter-card-estado");


        if (encontrado) {

          card.classList.add("encontrado");

          icono.textContent = "🥚";
          titulo.textContent = datos[id].nombre;
          descripcion.textContent =
            datos[id].descripcion;

          estado.textContent = "1/1 ✅";

        } else {

          card.classList.remove("encontrado");

          icono.textContent = "🔒";
          titulo.textContent = "???";

          descripcion.textContent =
            "Secreto todavía sin descubrir.";

          estado.textContent = "0/1";

        }

      });


    const total =
      document.getElementById(
        "easterTotalEncontrados"
      );

    if (total) {
      total.textContent =
        `${encontrados.length}/${TOTAL_EASTER_EGGS}`;
    }


    const recompensa =
      document.getElementById(
        "easterRecompensaFinal"
      );

    if (recompensa) {

      recompensa.hidden =
        encontrados.length !==
        TOTAL_EASTER_EGGS;

    }

  }


  /* ==========================================
     ACTUALIZAR CONTADOR
  ========================================== */

  function actualizarContador() {

    if (contador) {

      contador.textContent =
        `🥚 ${encontrados.length}/${TOTAL_EASTER_EGGS} encontrados`;

    }

    actualizarPaginaEasterEggs();

  }


  /* ==========================================
     MENSAJE DE EASTER EGG
  ========================================== */

  function mostrarMensaje(texto) {

    let mensaje =
      document.querySelector(".easter-mensaje");

    if (!mensaje) {

      mensaje =
        document.createElement("div");

      mensaje.className =
        "easter-mensaje";

      document.body.appendChild(mensaje);

    }

    mensaje.textContent = texto;

    mensaje.classList.add("visible");

    setTimeout(() => {

      mensaje.classList.remove("visible");

    }, 2600);

  }


  /* ==========================================
     REGISTRAR EASTER EGG
  ========================================== */

  function encontrarEasterEgg(id, nombre) {

    if (encontrados.includes(id)) {

      mostrarMensaje(
        `🥚 Ya habías encontrado: ${nombre}`
      );

      return;

    }

    encontrados.push(id);

    localStorage.setItem(
      obtenerClaveEasterEggs(),
      JSON.stringify(encontrados)
    );

    actualizarContador();

    mostrarMensaje(
      `🥚 Easter egg encontrado: ${nombre}`
    );

  }


  /* ==========================================
     ESTADO INICIAL
  ========================================== */

  actualizarContador();


  /* ==========================================
     CONTADOR → ABRIR PÁGINA EASTER EGGS
  ========================================== */

  if (contador) {

    contador.style.cursor = "pointer";

    contador.addEventListener("click", () => {

      window.mostrarSeccion?.(
        "easter-eggs"
      );

    });

  }


  /* ==========================================
     EASTER EGG 1 — LOGO
     5 CLICS RÁPIDOS
  ========================================== */

  const logo =
    document.querySelector(
      "nav.top .logo"
    );

  if (logo) {

    let clicksLogo = 0;
    let temporizadorLogo;

    logo.style.cursor = "pointer";

    logo.addEventListener("click", () => {

      clicksLogo++;

      clearTimeout(
        temporizadorLogo
      );

      temporizadorLogo =
        setTimeout(() => {

          clicksLogo = 0;

        }, 1800);


      if (clicksLogo >= 5) {

        clicksLogo = 0;

        encontrarEasterEgg(
          "logo",
          "Bienvenido al hielo"
        );

      }

    });

  }


  /* ==========================================
     EASTER EGG 2 — CARTEL
     DOBLE CLIC
  ========================================== */

  const cartel =
    document.querySelector(
      ".inicio-poster"
    );

  if (cartel) {

    cartel.style.cursor = "pointer";

    cartel.addEventListener(
      "dblclick",
      () => {

        cartel.classList.remove(
          "easter-cartel-activo"
        );

        void cartel.offsetWidth;

        cartel.classList.add(
          "easter-cartel-activo"
        );

        encontrarEasterEgg(
          "cartel",
          "El cartel se ha descongelado"
        );

        setTimeout(() => {

          cartel.classList.remove(
            "easter-cartel-activo"
          );

        }, 800);

      }
    );

  }


  /* ==========================================
     EASTER EGG 3 — CÓDIGO JOSEMARI
  ========================================== */

  let codigoEscrito = "";

  const CODIGO_SECRETO =
    "JOSEMARI";

  document.addEventListener(
    "keydown",
    evento => {

      const etiqueta =
        evento.target.tagName;

      if (
        etiqueta === "INPUT" ||
        etiqueta === "TEXTAREA"
      ) {
        return;
      }

      codigoEscrito +=
        evento.key.toUpperCase();

      codigoEscrito =
        codigoEscrito.slice(
          -CODIGO_SECRETO.length
        );


      if (
        codigoEscrito ===
        CODIGO_SECRETO
      ) {

        encontrarEasterEgg(
          "codigo-josemari",
          "Código Josemari activado"
        );

        document.body.classList.add(
          "modo-josemari-secreto"
        );

        setTimeout(() => {

          document.body.classList.remove(
            "modo-josemari-secreto"
          );

        }, 5000);

        codigoEscrito = "";

      }

    }
  );


  /* ==========================================
   EASTER EGG 3 — ALTERNATIVA MÓVIL
   Mantener pulsado el contador 2 segundos
========================================== */

if (contador) {

  let pulsacionLarga;

  const activarModoJosemari = () => {

    encontrarEasterEgg(
      "codigo-josemari",
      "Código Josemari activado"
    );

    document.body.classList.add(
      "modo-josemari-secreto"
    );

    setTimeout(() => {
      document.body.classList.remove(
        "modo-josemari-secreto"
      );
    }, 5000);

  };

  contador.addEventListener("touchstart", (e) => {
    e.preventDefault();

    clearTimeout(pulsacionLarga);

    pulsacionLarga = setTimeout(() => {
      activarModoJosemari();
    }, 2000);

  }, { passive: false });

  contador.addEventListener("touchend", () => {
    clearTimeout(pulsacionLarga);
  });

  contador.addEventListener("touchcancel", () => {
    clearTimeout(pulsacionLarga);
  });

  contador.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });

}

  /* ==========================================
     EASTER EGG 4 — PINGÜINOS
     3 CLICS
  ========================================== */

  const pinguinos =
    document.querySelector(
      ".pinguinos-decoracion"
    );

  if (pinguinos) {

    let clicksPinguinos = 0;
    let temporizadorPinguinos;

    pinguinos.style.cursor =
      "pointer";


    pinguinos.addEventListener(
      "click",
      () => {

        clicksPinguinos++;

        clearTimeout(
          temporizadorPinguinos
        );

        temporizadorPinguinos =
          setTimeout(() => {

            clicksPinguinos = 0;

          }, 1600);


        if (
          clicksPinguinos >= 3
        ) {

          clicksPinguinos = 0;

          pinguinos.classList.remove(
            "easter-pinguinos-activo"
          );

          void pinguinos.offsetWidth;

          pinguinos.classList.add(
            "easter-pinguinos-activo"
          );

          encontrarEasterEgg(
            "pinguinos",
            "Expedición Polar"
          );

          setTimeout(() => {

            pinguinos.classList.remove(
              "easter-pinguinos-activo"
            );

          }, 900);

        }

      }
    );

  }


  /* ==========================================
     EASTER EGG 5 — SECUENCIA DEL MENÚ
  ========================================== */

  const SECUENCIA_SECRETA = [
    "Inicio",
    "Museo",
    "Participantes",
    "Casino Polar",
    "Inicio"
  ];

  let progresoSecuencia = 0;


  document.querySelectorAll(
    "nav.top .nav-actions .btn"
  ).forEach(boton => {

    boton.addEventListener(
      "click",
      () => {

        const textoBoton =
          boton.textContent.trim();

        const esperado =
          SECUENCIA_SECRETA[
            progresoSecuencia
          ];


        if (
          textoBoton === esperado
        ) {

          progresoSecuencia++;

          if (
            progresoSecuencia ===
            SECUENCIA_SECRETA.length
          ) {

            progresoSecuencia = 0;

            encontrarEasterEgg(
              "secuencia-menu",
              "Ruta secreta completada"
            );

            document.body.classList.add(
              "easter-final-activo"
            );

            setTimeout(() => {

              document.body.classList.remove(
                "easter-final-activo"
              );

            }, 5000);

          }

        } else {

          progresoSecuencia =
            textoBoton ===
            SECUENCIA_SECRETA[0]
              ? 1
              : 0;

        }

      }
    );

  });


})();

/* ==========================================
   VISOR DE NOMINADOS FINALES — JOSEMARI III
========================================== */

(() => {

  const votacion = document.getElementById("votacion");
  const menu = document.getElementById("menuPrincipal");

  if (!votacion || !menu) return;
  if (document.getElementById("nominados-finales")) return;

  const categorias = LOTES_VOTACION.flat();

  let categoriaActual = 0;

  // ESTILOS DEL VISOR

  const estilos = document.createElement("style");

  estilos.textContent = `
  /* SIMPLIFICAR MENÚ TRAS LAS VOTACIONES */

nav.top .nav-actions button[onclick="mostrarSeccion('votacion-nominados')"],
nav.top .nav-actions button[onclick="mostrarSeccion('votacion')"] {
  display: none !important;
}
    #nominados-finales {
      width: min(1100px, calc(100% - 32px));
      box-sizing: border-box;
      margin: 28px auto;
      text-align: center;
    }

    .nf-subtitulo {
      color: #b5d7e7;
      margin-bottom: 25px;
    }

    .nf-controles {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin: 25px auto;
      max-width: 650px;
    }

    #nf-selector {
      flex: 1;
      min-width: 0;
      padding: 12px;
      border-radius: 12px;
      border: 1px solid #7de3ff;
      background: #08263d;
      color: white;
      font-family: inherit;
    }

    .nf-controles button {
      margin: 0;
      min-width: 42px;
    }

    .nf-controles button:disabled {
      opacity: 0.35;
      cursor: default;
    }

    #nominados-finales .nf-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 15px;
      margin-top: 20px;
    }

    .nf-tarjeta {
      position: relative;
      background: #08263d;
      border: 1px solid rgba(125, 227, 255, 0.3);
      border-radius: 15px;
      overflow: hidden;
      min-width: 0;
    }

    .nf-media {
      display: block;
      position: relative;
      width: 100%;
      aspect-ratio: 1 / 1;
      padding: 0;
      margin: 0;
      border: none;
      overflow: hidden;
      background: #031525;
      cursor: pointer;
    }

    .nf-media img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .nf-media.nf-contain img {
      object-fit: contain;
    }

    .nf-tarjeta p {
      font-weight: bold;
      padding: 12px 8px;
      margin: 0;
      color: white;
      overflow-wrap: anywhere;
      font-size: 0.9rem;
    }

    .nf-lupa {
      position: absolute;
      right: 8px;
      bottom: 8px;
      background: rgba(0, 0, 0, 0.8);
      padding: 7px;
      border-radius: 8px;
      color: white;
    }

    /* IMÁGENES COMPLETAS SIN RECORTES */

#nominados-finales .nf-media {
  aspect-ratio: 4 / 5;
  background: #031525;
  cursor: default;
}

#nominados-finales .nf-media img {
  object-fit: contain;
  object-position: center;
}

#nominados-finales button.nf-media {
  cursor: pointer;
}

/* FLECHAS AZUL HIELO */

#nf-anterior,
#nf-siguiente {
  background: linear-gradient(135deg, #0f4f6b, #1687a7) !important;
  border: 1px solid #7de3ff !important;
  color: white !important;
  border-radius: 12px;
  width: 46px !important;
  min-width: 46px !important;
  height: 46px;
  padding: 0 !important;
  flex-shrink: 0;
}

#nf-anterior:hover:not(:disabled),
#nf-siguiente:hover:not(:disabled) {
  background: #207d9b !important;
}

#nf-anterior:disabled,
#nf-siguiente:disabled {
  opacity: 0.35;
}

/* DESPLEGABLE */

#nf-selector {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  min-height: 46px;
}

/* NAVEGACIÓN EXCLUSIVA PARA MÓVIL */

@media (max-width: 768px) {

  #nominados-finales .nf-controles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  #nf-selector {
    grid-column: 1 / -1;
    grid-row: 1;
    font-size: 16px;
  }

  #nf-anterior,
  #nf-siguiente {
    grid-row: 2;
    width: 100% !important;
    min-width: 0 !important;
  }

}

    @media (max-width: 768px) {
      #nominados-finales .nf-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      .nf-controles {
        gap: 6px;
      }
    }
  `;

  document.head.appendChild(estilos);

  // NUEVA SECCIÓN

  const seccion = document.createElement("section");

  seccion.id = "nominados-finales";
  seccion.className = "seccion";
  seccion.style.display = "none";

  seccion.innerHTML = `
    <h2>Nominados finales</h2>

    <p class="nf-subtitulo">
      Consulta todos los nominados de los Premios Josemari III.
      Las votaciones permanecen cerradas.
    </p>

    <div class="nf-controles">

      <button type="button" class="btn"
              id="nf-anterior" aria-label="Categoría anterior">
        ❮
      </button>

      <select id="nf-selector"
              aria-label="Elegir categoría"></select>

      <button type="button" class="btn"
              id="nf-siguiente" aria-label="Categoría siguiente">
        ❯
      </button>

    </div>

    <div id="nf-contenido"></div>
  `;

  votacion.after(seccion);

  // SELECTOR DE CATEGORÍAS

  const selector = document.getElementById("nf-selector");

  let indice = 0;

  LOTES_VOTACION.forEach((lote, numero) => {

    const grupo = document.createElement("optgroup");
    grupo.label = `Lote ${numero + 1}`;

    lote.forEach(categoria => {

      const opcion = document.createElement("option");

      opcion.value = indice++;
      opcion.textContent = categoria;

      grupo.appendChild(opcion);

    });

    selector.appendChild(grupo);

  });

  // MOSTRAR NOMINADOS

  function pintarNominados() {

    const categoria = categorias[categoriaActual];
    const nominados = CATEGORIAS_VOTACION[categoria] || [];

    selector.value = String(categoriaActual);

    document.getElementById("nf-anterior").disabled =
      categoriaActual === 0;

    document.getElementById("nf-siguiente").disabled =
      categoriaActual === categorias.length - 1;

    const contenido = document.getElementById("nf-contenido");

    contenido.innerHTML = "";

    const cabecera = document.createElement("div");
    cabecera.className = "cat-header";

    const placa = document.createElement("img");
    placa.className = "cat-badge";
    placa.src = categoryImages[categoria] || DEFAULT_PLACA;
    placa.alt = "";

    const titulo = document.createElement("div");
    titulo.className = "title-group";

    const h2 = document.createElement("h2");
    h2.textContent = categoria;

    const descripcion = document.createElement("p");

    descripcion.textContent =
      `${categoriaActual + 1} de ${categorias.length} · ` +
      `${nominados.length} nominados`;

    titulo.append(h2, descripcion);
    cabecera.append(placa, titulo);
    contenido.appendChild(cabecera);

    const grid = document.createElement("div");
    grid.className = "nf-grid";

    nominados.forEach(nom => {

      const tarjeta = document.createElement("article");
      tarjeta.className = "nf-tarjeta";

      const necesitaLupa =
  categoria === "Mensaje del año" ||
  categoria === "Foto del año";

const esInteractivo = Boolean(nom.video || necesitaLupa);

const media = document.createElement(
  esInteractivo ? "button" : "div"
);

media.className = "nf-media";

if (esInteractivo) {
  media.type = "button";
}

const imagen = document.createElement("img");

imagen.src = nom.video ? nom.poster : nom.foto;
imagen.alt = nom.nombre;
imagen.loading = "lazy";

media.appendChild(imagen);

if (esInteractivo) {

  const lupa = document.createElement("span");
  lupa.className = "nf-lupa";
  lupa.textContent = nom.video ? "▶" : "🔍";

  media.appendChild(lupa);

  media.setAttribute(
    "aria-label",
    (nom.video ? "Reproducir vídeo: " : "Ampliar imagen: ") +
    nom.nombre
  );

  media.addEventListener("click", () => {

    if (nom.video) {

      openVideoLightbox({
        src: nom.video,
        poster: nom.poster,
        title: nom.nombre,
        startAt: 0,
        autoPlay: true
      });

    } else {

      openImageLightbox(nom.foto, nom.nombre);

    }

  });

}

const nombre = document.createElement("p");
nombre.textContent = nom.nombre;

tarjeta.append(media, nombre);
grid.appendChild(tarjeta);

    });

    contenido.appendChild(grid);

  }

  // NAVEGACIÓN ENTRE CATEGORÍAS

  selector.addEventListener("change", () => {

    categoriaActual = Number(selector.value);
    pintarNominados();

  });

  document.getElementById("nf-anterior")
    .addEventListener("click", () => {

      if (categoriaActual > 0) {

        categoriaActual--;
        pintarNominados();

      }

    });

  document.getElementById("nf-siguiente")
    .addEventListener("click", () => {

      if (categoriaActual < categorias.length - 1) {

        categoriaActual++;
        pintarNominados();

      }

    });

  // BOTÓN EN EL MENÚ PRINCIPAL

  const botonMenu = document.createElement("button");

  botonMenu.type = "button";
  botonMenu.className = "btn";
  botonMenu.textContent = "Nominados";

  const botonVotacion = menu.querySelector(
    "button[onclick=\"mostrarSeccion('votacion')\"]"
  );

  if (botonVotacion) {

    botonVotacion.after(botonMenu);

  } else {

    menu.appendChild(botonMenu);

  }

  async function abrirNominados() {

    await window.mostrarSeccion("nominados-finales");

    if (seccion.style.display === "none") return;

    pintarNominados();

    menu.querySelectorAll(".nav-activo").forEach(boton => {

      boton.classList.remove("nav-activo");

    });

    botonMenu.classList.add("nav-activo");

  }

  botonMenu.addEventListener("click", abrirNominados);

  menu.addEventListener("click", evento => {

    const pulsado = evento.target.closest("button");

    if (pulsado && pulsado !== botonMenu) {

      botonMenu.classList.remove("nav-activo");

    }

  });

  // ACCESO DESDE LA VOTACIÓN FINAL

  const botonConsulta = document.createElement("button");

  botonConsulta.type = "button";
  botonConsulta.className = "btn";
  botonConsulta.textContent = "Ver todos los nominados";
  botonConsulta.style.margin = "15px auto";
  botonConsulta.style.display = "block";

  botonConsulta.addEventListener("click", abrirNominados);

  document.getElementById("votacionWrapper")
    .before(botonConsulta);

})();

/* ==========================================
   APUESTAS POLARES — PREMIOS JOSEMARI III
========================================== */

(() => {

  const entrada = document.getElementById("abrirApuestasPolar");
  const casino = document.getElementById("casino-polar");

  if (!entrada || !casino) return;

  const portada = casino.querySelector(".casino-polar-portada");

  const categorias = LOTES_VOTACION.flat();

  const configRef = doc(db, "casino_polar_2026", "config");

  let config = null;
  let misApuestas = {};
  let gastado = 0;
  let seleccionado = null;

  // ESTILOS DEL CASINO

  const estilos = document.createElement("style");

  estilos.textContent = `

    #apuestasPolarPanel {
      max-width: 1050px;
      margin: 0 auto;
      color: white;
    }

    #apuestasPolarPanel[hidden] {
      display: none !important;
    }

    #apuestasPolarPanel h2,
    #apuestasPolarPanel h3 {
      color: #8eeaff;
      text-align: center;
    }

    #apuestasPolarPanel .btn,
    #abrirApuestasPolar {
      background: linear-gradient(135deg, #0f4f6b, #1687a7) !important;
      color: white !important;
      border: 1px solid #7de3ff !important;
      border-radius: 12px;
      padding: 12px 20px;
    }

    #apuestasPolarPanel button:disabled {
      opacity: .4;
      cursor: not-allowed;
    }

    .ap-saldo {
      background: #08263d;
      border: 1px solid #7de3ff;
      border-radius: 18px;
      text-align: center;
      padding: 20px;
      margin: 20px 0;
    }

    .ap-saldo strong {
      display: block;
      font-size: 2rem;
      color: #8eeaff;
      margin: 10px 0;
    }

    .ap-estado {
      text-align: center;
      margin: 15px 0;
      color: #b5d7e7;
    }

    #ap-categoria,
    #ap-fichas {
      background: #08263d;
      color: white;
      border: 1px solid #7de3ff;
      border-radius: 10px;
      padding: 12px;
      font-family: inherit;
      box-sizing: border-box;
    }

    #ap-categoria {
      width: 100%;
      margin: 15px 0;
    }

    .ap-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin: 15px 0;
    }

    .ap-candidato {
      background: #08263d;
      color: white;
      border: 1px solid #34718c;
      border-radius: 14px;
      padding: 8px;
      cursor: pointer;
      min-width: 0;
      width: 100%;
    }

    .ap-candidato img {
      width: 100%;
      aspect-ratio: 4 / 5;
      object-fit: contain;
      background: #031525;
      border-radius: 10px;
    }

    .ap-candidato strong {
      display: block;
      margin-top: 8px;
      overflow-wrap: anywhere;
    }

    .ap-cuota {
      display: block;
      margin: 8px;
      color: #8eeaff;
      font-weight: bold;
    }

    .ap-candidato.ap-elegido {
      border: 2px solid #8eeaff;
      box-shadow: 0 0 12px #7de3ff;
    }

    .ap-operacion {
      padding: 18px;
      text-align: center;
      border-radius: 15px;
      background: #08263d;
      margin: 15px 0;
    }

    .ap-registro {
      background: rgba(8,38,61,.9);
      border: 1px solid #34718c;
      border-radius: 12px;
      padding: 12px;
      margin: 8px 0;
    }

    #ap-admin {
      background: #08263d;
      border: 1px solid #7de3ff;
      border-radius: 15px;
      padding: 20px;
      margin-top: 25px;
      text-align: center;
    }

    @media (max-width: 768px) {

      .ap-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      #ap-categoria,
      #ap-fichas {
        font-size: 16px;
      }

    }

  `;

  document.head.appendChild(estilos);

  // PANTALLA PRINCIPAL

  const panel = document.createElement("div");

  panel.id = "apuestasPolarPanel";
  panel.hidden = true;

  panel.innerHTML = `

    <button class="btn" id="ap-volver" type="button">
      ← Volver al casino
    </button>

    <h2>❄ APUESTAS POLARES</h2>

    <p class="ap-estado">
      Predice los ganadores de la gala.
      Las fichas son virtuales y no tienen valor monetario.
    </p>

    <details class="ap-instrucciones">

  <summary>ℹ️ Cómo jugar</summary>

  <ul>
    <li>Empiezas con 100 fichas virtuales.</li>
    <li>Puedes apostar en cualquiera de las 30 categorías.</li>
    <li>El mínimo son 5 fichas y el máximo 25 por categoría.</li>
    <li>Solo puedes apostar por un nominado de cada categoría.</li>
    <li>Una vez confirmada, la apuesta no se puede modificar.</li>
    <li>Si aciertas, recibirás las fichas apostadas multiplicadas por la cuota.</li>
    <li>Si fallas, perderás las fichas apostadas.</li>
    <li>Las fichas sobrantes se sumarán a tu puntuación final.</li>
    <li>Gana quien termine con más fichas.</li>
    <li>Las apuestas cierran el 30 de diciembre a las 20:00.</li>
  </ul>

</details>

    <div class="ap-saldo">
      FICHAS DISPONIBLES
      <strong id="ap-saldo">100</strong>
      <span id="ap-gastado">0 fichas apostadas</span>
    </div>

    <p id="ap-estado" class="ap-estado"></p>

    <div id="ap-juego">

      <select id="ap-categoria"></select>

      <div id="ap-candidatos" class="ap-grid"></div>

      <div class="ap-operacion">

        <p id="ap-seleccion">
          Selecciona un nominado
        </p>

        <label for="ap-fichas">Fichas a apostar:</label>

        <input id="ap-fichas" type="number"
               min="5" max="25" step="1" value="5">

        <p id="ap-retorno"></p>

        <button id="ap-confirmar" class="btn"
                type="button" disabled>
          Confirmar apuesta
        </button>

      </div>

    </div>

    <h3>Mis apuestas</h3>

    <div id="ap-historial"></div>

    <div id="ap-clasificacion"></div>

    <div id="ap-admin" hidden></div>

  `;

  casino.appendChild(panel);

  const $ = id => document.getElementById(id);

  const selector = $("ap-categoria");

  categorias.forEach(categoria => {

    const opcion = document.createElement("option");

    opcion.value = categoria;
    opcion.textContent = categoria;

    selector.appendChild(opcion);

  });

  function apuestasAbiertas() {

    return config?.fase === "abierto"
      && Date.now() < config.cierre.toMillis();

  }

  // CARGAR DATOS DEL PARTICIPANTE

  async function cargarApuestas() {

    const user = auth.currentUser;

    if (!user) return;

    $("ap-estado").textContent = "Cargando apuestas…";

    try {

      const configSnap = await getDocFromServer(configRef);

      const apuestaSnap = await getDocFromServer(
        doc(db, "casino_apuestas_2026", user.uid)
      );

      if (auth.currentUser?.uid !== user.uid) return;

      config = configSnap.exists()
        ? configSnap.data()
        : null;

      const datos = apuestaSnap.exists()
        ? apuestaSnap.data()
        : {};

      gastado = datos.gastado || 0;
      misApuestas = datos.apuestas || {};
      seleccionado = null;

      pintarCasino();

    } catch (error) {

      console.error(error);

      $("ap-estado").textContent =
        "No se han podido cargar las apuestas.";

    }

  }

  // ESTADO GENERAL

  function pintarCasino() {

    $("ap-saldo").textContent = 100 - gastado;

    $("ap-gastado").textContent =
      `${gastado} fichas apostadas`;

    const estado = !config
      ? "Las apuestas todavía no están disponibles."
      : config.fase === "resuelto"
        ? "Apuestas resueltas."
        : apuestasAbiertas()
          ? "🟢 Apuestas abiertas"
          : config.fase === "preparacion"
            ? "Próximamente"
            : "🔒 Apuestas cerradas";

    $("ap-estado").textContent = estado;

    $("ap-juego").hidden = !config || config.fase === "resuelto";

    if (config && config.fase !== "resuelto") {
      pintarCandidatos();
    }

    pintarHistorial();
    pintarAdmin();
    pintarClasificacion();

  }

  // CANDIDATOS DE LA CATEGORÍA

  function pintarCandidatos() {

    const categoria = selector.value;
    const nominados = CATEGORIAS_VOTACION[categoria] || [];

    const grid = $("ap-candidatos");

    grid.replaceChildren();

    const apuestaAnterior = misApuestas[categoria];

    nominados.forEach(nom => {

      const tarjeta = document.createElement("button");

      tarjeta.type = "button";
      tarjeta.className = "ap-candidato";

      const img = document.createElement("img");

      img.src = nom.video ? nom.poster : nom.foto;
      img.alt = nom.nombre;
      img.loading = "lazy";

      const nombre = document.createElement("strong");
      nombre.textContent = nom.nombre;

      const cuota = document.createElement("span");
      cuota.className = "ap-cuota";

      const multiplicador =
        config?.mercados?.[categoria]?.[nom.nombre];

      cuota.textContent = multiplicador
        ? `×${(multiplicador / 10).toFixed(2)}`
        : "—";

      tarjeta.append(img, nombre, cuota);

      if (
        seleccionado === nom.nombre ||
        apuestaAnterior?.opcion === nom.nombre
      ) {
        tarjeta.classList.add("ap-elegido");
      }

      tarjeta.disabled = !apuestasAbiertas()
        || Boolean(apuestaAnterior)
        || 100 - gastado < 5
        || !multiplicador;

      tarjeta.addEventListener("click", () => {

        seleccionado = nom.nombre;
        pintarCandidatos();

      });

      grid.appendChild(tarjeta);

    });

    actualizarOperacion();

  }

  function actualizarOperacion() {

    const categoria = selector.value;

    const anterior = misApuestas[categoria];

    const fichas = Number($("ap-fichas").value);

    const cuota =
      config?.mercados?.[categoria]?.[seleccionado] || 0;

    $("ap-seleccion").textContent = anterior
      ? `Apuesta confirmada: ${anterior.opcion}`
      : seleccionado
        ? `Tu elección: ${seleccionado}`
        : "Selecciona un nominado";

    $("ap-retorno").textContent =
      seleccionado && cuota && Number.isInteger(fichas)
      && fichas >= 5 && fichas <= 25
        ? `Retorno si aciertas: ${fichas * cuota / 10} fichas`
        : "";

    $("ap-fichas").disabled =
      !apuestasAbiertas() || Boolean(anterior);

    $("ap-confirmar").disabled =
      !apuestasAbiertas()
      || Boolean(anterior)
      || !seleccionado
      || !cuota
      || !Number.isInteger(fichas)
      || fichas < 5
      || fichas > 25
      || fichas > 100 - gastado;

  }

  // CONFIRMAR APUESTA

  $("ap-confirmar").addEventListener("click", async () => {

    const user = auth.currentUser;

    if (!user) return;

    const usuario = Object.keys(loginMap).find(
      nombre => loginMap[nombre].email === user.email
    );

    if (!usuario) return;

    const categoria = selector.value;
    const opcion = seleccionado;
    const fichas = Number($("ap-fichas").value);

    if ($("ap-confirmar").disabled) return;

    if (!confirm(
      `¿Confirmar ${fichas} fichas por ${opcion}?\n` +
      "No podrás modificar esta apuesta."
    )) return;

    $("ap-confirmar").disabled = true;

    try {

      const referencia = doc(
        db, "casino_apuestas_2026", user.uid
      );

      await runTransaction(db, async transaction => {

        const configSnap = await transaction.get(configRef);
        const snapshot = await transaction.get(referencia);

        const estado = configSnap.data();

        if (
          estado?.fase !== "abierto" ||
          Date.now() >= estado.cierre.toMillis()
        ) {
          throw new Error("Las apuestas están cerradas.");
        }

        const anterior = snapshot.exists()
          ? snapshot.data()
          : { gastado: 0, apuestas: {} };

        if (
          anterior.apuestas[categoria] ||
          anterior.gastado + fichas > 100 ||
          !Number.isInteger(fichas) ||
          fichas < 5 ||
          fichas > 25 ||
          !estado.mercados?.[categoria]?.[opcion]
        ) {
          throw new Error("Apuesta no válida.");
        }

        transaction.set(referencia, {

          usuario: usuario,

          gastado: anterior.gastado + fichas,

          ultimaCategoria: categoria,

          apuestas: {

            ...anterior.apuestas,

            [categoria]: {
              opcion: opcion,
              fichas: fichas
            }

          }

        });

      });

      await cargarApuestas();

    } catch (error) {

      console.error(error);

      alert(
        "No se ha podido confirmar la apuesta. " +
        "Comprueba el saldo y el estado de las apuestas."
      );

      await cargarApuestas();

    }

  });

  // HISTORIAL PERSONAL

  function pintarHistorial() {

    const historial = $("ap-historial");

    historial.replaceChildren();

    if (!Object.keys(misApuestas).length) {

      historial.textContent =
        "Todavía no tienes apuestas registradas.";

      return;

    }

    Object.entries(misApuestas).forEach(
      ([categoria, apuesta]) => {

        const registro = document.createElement("div");

        registro.className = "ap-registro";

        const cuota =
          config?.mercados?.[categoria]?.[apuesta.opcion] || 0;

        registro.textContent =
          `${categoria} · ${apuesta.opcion} · ` +
          `${apuesta.fichas} fichas · ×${cuota / 10}`;

        historial.appendChild(registro);

      }
    );

  }

  // PANEL DE ORGANIZADORES

  function pintarAdmin() {

    const admin = $("ap-admin");

    admin.hidden = !esOrganizador();

    admin.replaceChildren();

    if (!esOrganizador()) return;

    const titulo = document.createElement("h3");

    titulo.textContent = "Administración del casino";

    admin.appendChild(titulo);

    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "btn";

    if (!config) {

      boton.textContent = "Preparar apuestas";

      boton.addEventListener("click", async () => {

        if (!confirm("¿Preparar las 30 categorías?")) return;

        try {
            const mercados = {

  // LOTE 1

  "Mejor jugador de pádel del año": {
    "Gamepro": 20,
    "Lab El Viejo": 25,
    "Toñaco": 60,
    "Ivanpechotes": 100
  },

  "Peor Playus del año": {
    "Almansa": 30,
    "Asieras": 50,
    "Gamepro": 25,
    "Lusilu": 40
  },

  "Correa del Año": {
    "Hugo y el Popeyes": 15,
    "Labrada y el TFG": 20,
    "Dani y el Ejército": 25,
    "Ines y caminos": 70
  },

  "Viajero del año": {
    "Asieras": 50,
    "Poru": 30,
    "Lab el Viejo": 90,
    "Darawayas": 40
  },

  "Llorón del año": {
    "Poru": 15,
    "Toñaco": 30,
    "El Enano": 60,
    "Kastor": 20
  },

  "Absolute Cinema del Año": {
    "Absolute Quegas": 20,
    "Absolute Battles": 25,
    "Absolute Asier": 40,
    "Absolute My Bad": 50
  },

  "Fiestero del año": {
    "Asieras": 15,
    "Ikardo": 60,
    "Gamepro": 30,
    "Rulillas": 100
  },

  "Borrachera del año": {
    "No Mas Tequila, Por Favor (Labrada)": 35,
    "Abrazado al Retrete (Gamepro)": 20,
    "La palmera Ropax (Poru)": 30,
    "Sin pantalones (Ivanpe)": 25
  },

  "Picado del año": {
    "El Enano": 30,
    "Kastor": 45,
    "Manolo": 60,
    "Ivanpechotes": 40
  },

  "Princeso del año": {
    "Rulillas": 35,
    "Lab el Viejo": 60,
    "Toñaco": 20,
    "El Enano": 25
  },

  // LOTE 2

  "Huella Digital": {
    "Que es lo que tienes yo no se": 15,
    "Fer bollycao": 30,
    "Disney +": 20,
    "DJ Rulas": 50
  },

  "Mensaje del año": {
    "Corto pero intenso (Lucia)": 35,
    "TecladoPro (Dario)": 40,
    "Desayuno o merienda (Gamepro)": 25,
    "FactouPro (Ines y Gamepro)": 45
  },

  "Sticker del año": {
    "No Mas Tequila Por Favor": 20,
    "Poru Israelita": 45,
    "Zipi Zape": 30,
    "Fer free compresas": 35
  },

  "Outfit del año": {
    "Los Popeyeros": 30,
    "Ivanpe Electricista": 35,
    "El Abuelo Paco": 25,
    "Los Renos": 70
  },

  "Objeto del año": {
    "Mesa de Mezclas de DJ Sistema": 50,
    "Mechero de Gamepro": 30,
    "Balon de Canarias": 25,
    "Manolo-Pinto (Alienigena)": 65
  },

  "Mejor personaje fuera de CT del año": {
    "Luisli": 25,
    "Diego": 35,
    "Angel Madrid (Simba)": 20,
    "Carmen López": 60
  },

  "Enemigo del año": {
    "DJ Sistema": 15,
    "Yoryo": 30,
    "Roman": 60,
    "Adriyus": 50
  },

  "Palabra/Frase del año": {
    "Raskyperro": 35,
    "Mai Bat": 45,
    "No me godas": 20,
    "Imposible, Imposible": 25
  },

  "Mote del año": {
    "CachondoPro y PolloPro": 30,
    "Simba": 35,
    "Sushi": 60,
    "Mojadin": 100
  },

  "Broma del año": {
    "Compra Entradas Alvama Ice (Ropas)": 55,
    "Bajada pantalones Canarias": 45,
    "Tatoo Poru": 30,
    "Yinkana Camisetas Fer": 35
  },

  // LOTE 3

  "Fail del año": {
    "Guayadeque": 30,
    "Pantalones rotos de Ivanpe": 25,
    "CharcoPro en los karts": 50,
    "Concurso de Burguers Fallido": 35
  },

  "Autistada del año": {
    "Tik Tok Quevedo": 25,
    "Regalos Fervi, Lab, Ivanp y Marioda": 20,
    "Marco en Canarias": 40,
    "Tribu mierdoso de conductores": 80
  },

  "Fiesta del año": {
    "Proyecto Y": 25,
    "Arena Negra": 20,
    "Carnavales": 60,
    "Nochevieja": 80
  },

  "Foto del año": {
    "Qloo Durmiente": 30,
    "Columnas": 45,
    "Las lagrimas de Iker": 35,
    "Pinguinos culeros": 40
  },

  "Video del año": {
    "Nazis borrachos": 30,
    "Vuelta Lesiva Canarias": 35,
    "Instagram/Realidad": 40,
    "Pay to Lose": 45
  },

  "Peor momento del año": {
    "DJ Sistema estafador": 40,
    "Coche Volcado en Canarias": 25,
    "Coche Vuelta Canarias": 20,
    "Lucia y el cristal que se clavo en Pandorga": 90
  },

  "Revelación del año": {
    "Lusilu": 50,
    "Poru": 30,
    "Ikardo": 45,
    "Gamepro": 25
  },

  "Mejor momento del año": {
    "Mundial España": 15,
    "Lanzamiento de Hielos en Canarias": 45,
    "Carrera Dunas": 35,
    "Casa de María Previa Carnaval": 20
  },

  "Decepción del año": {
    "El Enano": 35,
    "Toñaco": 25,
    "Lab El Viejo": 50,
    "DaniGG": 20
  },

  "MVP del año": {
    "Gamepro": 15,
    "Poru": 30,
    "Asieras": 20,
    "Rulillas": 65,
    "Lusilu": 50,
    "Darawayas": 45
  }

};

          await setDoc(configRef, {

            fase: "preparacion",

            mercados: mercados,

            cierre: new Date("2026-12-30T20:00:00+01:00")

          });

          await cargarApuestas();

        } catch (error) {

          console.error(error);
          alert("No se ha podido preparar el casino.");

        }

      });

    } else if (config.fase === "preparacion") {

      boton.textContent = "Abrir apuestas";

      boton.addEventListener("click", () => {
        cambiarFase("abierto");
      });

    } else if (config.fase === "abierto") {

      boton.textContent = "Cerrar apuestas";

      boton.addEventListener("click", () => {
        cambiarFase("cerrado");
      });

    } else if (config.fase === "cerrado") {

  boton.textContent = "Resolver apuestas";
  boton.addEventListener("click", abrirResolucion);

} else {

  boton.textContent = "Apuestas resueltas";
  boton.disabled = true;

}

    admin.appendChild(boton);

  }

  async function cambiarFase(fase) {

    if (!confirm(`¿Cambiar estado a ${fase}?`)) return;

    try {

      await updateDoc(configRef, { fase });

      await cargarApuestas();

    } catch (error) {

      console.error(error);
      alert("No se ha podido cambiar el estado.");

    }

  }

  // RESOLUCIÓN FINAL — PENDIENTE DE INCORPORAR
  // ==========================================
// RESOLUCIÓN FINAL DE APUESTAS
// ==========================================

function abrirResolucion() {

  if (!esOrganizador() || config?.fase !== "cerrado") return;

  const admin = $("ap-admin");

  document.getElementById("ap-resolucion")?.remove();

  const editor = document.createElement("div");

  editor.id = "ap-resolucion";

  const titulo = document.createElement("h3");

  titulo.textContent = "Seleccionar ganadores";

  const aviso = document.createElement("p");

  aviso.textContent =
    "Selecciona los ganadores de cada categoría. " +
    "En caso de empate, puedes marcar varios.";

  editor.append(titulo, aviso);

  const seleccionGanadores = {};

  categorias.forEach(categoria => {

    const bloque = document.createElement("div");

    bloque.className = "ap-registro";
    bloque.style.textAlign = "left";

    const tituloCategoria = document.createElement("h4");

    tituloCategoria.textContent = categoria;

    bloque.appendChild(tituloCategoria);

    seleccionGanadores[categoria] = [];

    CATEGORIAS_VOTACION[categoria].forEach(nom => {

      const etiqueta = document.createElement("label");

      etiqueta.style.display = "flex";
      etiqueta.style.gap = "10px";
      etiqueta.style.padding = "8px 0";
      etiqueta.style.alignItems = "center";

      const check = document.createElement("input");

      check.type = "checkbox";

      check.addEventListener("change", () => {

        seleccionGanadores[categoria] = Array.from(
          bloque.querySelectorAll("input:checked")
        ).map(input => input.value);

      });

      check.value = nom.nombre;

      etiqueta.append(
        check,
        document.createTextNode(nom.nombre)
      );

      bloque.appendChild(etiqueta);

    });

    editor.appendChild(bloque);

  });

  // PREVISUALIZAR RESULTADOS

  const calcular = document.createElement("button");

  calcular.type = "button";
  calcular.className = "btn";
  calcular.textContent = "Calcular clasificación";

  const preview = document.createElement("div");

  editor.append(calcular, preview);

  editor.addEventListener("change", () => {
    preview.replaceChildren();
  });

  calcular.addEventListener("click", async () => {

    const pendientes = categorias.filter(
      categoria => !seleccionGanadores[categoria].length
    );

    if (pendientes.length) {

      alert(
        "Todavía faltan ganadores en " +
        pendientes.length + " categorías."
      );

      return;

    }

    calcular.disabled = true;

    preview.replaceChildren();

    try {

      const ganadores = JSON.parse(
        JSON.stringify(seleccionGanadores)
      );

      const clasificacion = await calcularClasificacion(
        ganadores
      );

      if (
        JSON.stringify(ganadores) !==
        JSON.stringify(seleccionGanadores)
      ) return;

      mostrarTablaClasificacion(preview, clasificacion);

      const publicar = document.createElement("button");

      publicar.type = "button";
      publicar.className = "btn";
      publicar.textContent = "Publicar clasificación definitiva";

      publicar.addEventListener("click", async () => {

        if (
          JSON.stringify(ganadores) !==
          JSON.stringify(seleccionGanadores)
        ) return;

        if (
          prompt(
            "Esta acción publicará los resultados definitivamente. " +
            "Escribe PUBLICAR para confirmar."
          ) !== "PUBLICAR"
        ) return;

        publicar.disabled = true;

        try {

          const batch = writeBatch(db);

          batch.set(
            doc(db, "casino_polar_2026", "resultados"),
            {
              ganadores: ganadores,
              clasificacion: clasificacion,
              publicadoEn: serverTimestamp()
            }
          );

          batch.update(configRef, {
            fase: "resuelto"
          });

          await batch.commit();

          await cargarApuestas();

          alert("Clasificación publicada correctamente.");

        } catch (error) {

          console.error(error);
          alert("No se han podido publicar los resultados.");

          publicar.disabled = false;

        }

      });

      preview.appendChild(publicar);

    } catch (error) {

      console.error(error);

      alert("No se ha podido calcular la clasificación.");

    } finally {

      calcular.disabled = false;

    }

  });

  admin.appendChild(editor);

}


// ==========================================
// CALCULAR PUNTUACIONES
// ==========================================

async function calcularClasificacion(ganadores) {

  const estadoSnap = await getDocFromServer(configRef);

  const estado = estadoSnap.data();

  if (!esOrganizador() || estado?.fase !== "cerrado") {
    throw new Error("Las apuestas deben estar cerradas.");
  }

  categorias.forEach(categoria => {

    if (
      !Array.isArray(ganadores[categoria]) ||
      !ganadores[categoria].length ||
      !ganadores[categoria].every(
        nombre => estado.mercados[categoria]?.[nombre]
      )
    ) {
      throw new Error("Ganadores no válidos.");
    }

  });

  const snapshot = await getDocsFromServer(
    collection(db, "casino_apuestas_2026")
  );

  const clasificacion = [];

  snapshot.forEach(documento => {

    const datos = documento.data();

    let aciertos = 0;
    let retorno = 0;

    const apuestas = Object.entries(datos.apuestas || {});

    const totalApostado = apuestas.reduce(
      (total, [, apuesta]) => total + apuesta.fichas, 0
    );

    if (totalApostado !== datos.gastado) {
      throw new Error("Saldo inconsistente.");
    }

    apuestas.forEach(([categoria, apuesta]) => {

      const cuota =
        estado.mercados[categoria]?.[apuesta.opcion];

      if (!Number.isInteger(cuota)) {
        throw new Error("Cuota no válida.");
      }

      if (ganadores[categoria].includes(apuesta.opcion)) {

        aciertos++;

        retorno += apuesta.fichas * cuota;

      }

    });

    const puntosDecimas =
      (100 - totalApostado) * 10 + retorno;

    clasificacion.push({

      usuario: datos.usuario,

      apuestas: apuestas.length,

      aciertos: aciertos,

      gastado: totalApostado,

      puntosDecimas: puntosDecimas,

      fueraConcurso: ["Rulas", "Lucia"].includes(datos.usuario)

    });

  });

  clasificacion.sort((a, b) => {

    if (a.fueraConcurso !== b.fueraConcurso) {
      return Number(a.fueraConcurso) - Number(b.fueraConcurso);
    }

    return b.puntosDecimas - a.puntosDecimas
      || a.usuario.localeCompare(b.usuario);

  });

  return clasificacion;

}


// ==========================================
// MOSTRAR CLASIFICACIÓN
// ==========================================

function mostrarTablaClasificacion(contenedor, clasificacion) {

  contenedor.replaceChildren();

  const titulo = document.createElement("h3");

  titulo.textContent = "🏆 Clasificación de Apuestas Polares";

  contenedor.appendChild(titulo);

  const participantes = clasificacion.filter(
    jugador => !jugador.fueraConcurso
  );

  if (!participantes.length) {

    const aviso = document.createElement("p");

    aviso.textContent = "No hay participantes en competición.";

    contenedor.appendChild(aviso);

  }

  clasificacion.forEach(jugador => {

    const registro = document.createElement("div");

    registro.className = "ap-registro";

    const posicion = participantes.findIndex(
      p => p.puntosDecimas === jugador.puntosDecimas
    ) + 1;

    const encabezado = document.createElement("strong");

    encabezado.textContent = jugador.fueraConcurso
      ? `${jugador.usuario} · Fuera de concurso`
      : `${posicion === 1 ? "🏆" : posicion + "."} ${jugador.usuario}`;

    const detalle = document.createElement("p");

    detalle.textContent =
      `${jugador.puntosDecimas / 10} fichas finales · ` +
      `${jugador.aciertos}/${jugador.apuestas} aciertos`;

    registro.append(encabezado, detalle);

    contenedor.appendChild(registro);

  });

}


// ==========================================
// CARGAR CLASIFICACIÓN PUBLICADA
// ==========================================

async function pintarClasificacion() {

  const contenedor = $("ap-clasificacion");

  contenedor.replaceChildren();

  if (config?.fase !== "resuelto") return;

  const uid = auth.currentUser?.uid;

  try {

    const snapshot = await getDocFromServer(
      doc(db, "casino_polar_2026", "resultados")
    );

    if (!uid || auth.currentUser?.uid !== uid) return;

    if (!snapshot.exists()) return;

    mostrarTablaClasificacion(
      contenedor,
      snapshot.data().clasificacion
    );

  } catch (error) {

    console.error(error);

    contenedor.textContent =
      "No se ha podido cargar la clasificación.";

  }

}

  // NAVEGACIÓN

  selector.addEventListener("change", () => {

    seleccionado = null;

    pintarCandidatos();

  });

  $("ap-fichas").addEventListener(
    "input", actualizarOperacion
  );

  entrada.disabled = false;

  entrada.addEventListener("click", () => {

    portada.style.display = "none";

    panel.hidden = false;

    cargarApuestas();

    window.scrollTo({ top: 0, behavior: "smooth" });

  });

  $("ap-volver").addEventListener("click", () => {

    panel.hidden = true;

    portada.style.removeProperty("display");

  });

  onAuthStateChanged(auth, () => {

    panel.hidden = true;

    portada.style.removeProperty("display");

    misApuestas = {};
    gastado = 0;
    config = null;
    seleccionado = null;

  });

})();

/* ==========================================
   MINIJUEGOS POLARES
========================================== */

(() => {

  const casino = document.getElementById("casino-polar");
  const portada = casino?.querySelector(".casino-polar-portada");

  if (!portada || document.getElementById("minijuegosPolarPanel")) return;

  const panel = document.createElement("div");

  panel.id = "minijuegosPolarPanel";
  panel.hidden = true;

  panel.innerHTML = `
    <button class="btn mg-btn" id="mg-volver" type="button">
      ← Volver al casino
    </button>

    <h2 id="mg-titulo"></h2>

    <div id="mg-contenido"></div>
  `;

  casino.appendChild(panel);

  const contenido = panel.querySelector("#mg-contenido");
  const titulo = panel.querySelector("#mg-titulo");

  let animacion = null;

  function parar() {

    if (animacion !== null) clearInterval(animacion);

    animacion = null;

  }

  function cerrar() {

    parar();

    panel.hidden = true;

    portada.style.removeProperty("display");

  }

  function mezclar(lista) {

    const copia = [...lista];

    for (let i = copia.length - 1; i > 0; i--) {

      const j = Math.floor(Math.random() * (i + 1));

      [copia[i], copia[j]] = [copia[j], copia[i]];

    }

    return copia;

  }

  /* ==========================================
   ESTADÍSTICAS Y CLASIFICACIONES POLARES
========================================== */

const estadisticasPolar = document.createElement("section");

estadisticasPolar.id = "mg-estadisticas";

estadisticasPolar.innerHTML = `
  <div class="mg-est-cabecera">
    <h3>Estadísticas del juego</h3>

    <button class="btn mg-btn" id="mg-est-actualizar" type="button">
      Actualizar
    </button>
  </div>

  <div id="mg-est-datos"></div>
`;

panel.appendChild(estadisticasPolar);

const datosEstadisticasPolar =
  estadisticasPolar.querySelector("#mg-est-datos");

let juegoActivoPolar = null;
let revisionPolar = 0;

const escaparPolar = valor =>
  String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);


function formatoPuntosPolar(juego, puntos) {

  const unidad = (n, singular, plural) =>
    n + " " + (n === 1 ? singular : plural);

  switch (juego) {

    case "rompehielos":
      return unidad(puntos / 10, "pez", "peces");

    case "mayormenor":
      return unidad(puntos, "acierto", "aciertos");

    case "golpeapinguino":
      return unidad(puntos / 10, "acierto", "aciertos");

    case "penaltis":
      return unidad(puntos / 100, "gol", "goles");

    case "salto":
      return unidad(puntos / 10, "obstáculo", "obstáculos");

    default:
      return puntos + " pts";

  }
}


function compararPolar(juego, a, b) {

  return juego === "padel"

    ? b.victorias - a.victorias
      || b.diferencia - a.diferencia

    : b.record - a.record;

}


async function cargarEstadisticasPolar(juego) {

  juegoActivoPolar = juego;

  const revision = ++revisionPolar;
  const usuario = auth.currentUser;

  datosEstadisticasPolar.textContent =
    "Cargando estadísticas…";

  if (!usuario) {
    datosEstadisticasPolar.textContent =
      "Inicia sesión para consultar tus estadísticas.";
    return;
  }

  const uid = usuario.uid;

  const vigente = () =>
    revision === revisionPolar &&
    auth.currentUser?.uid === uid &&
    !panel.hidden;

  try {

    const [personal, general] = await Promise.all([

      getDocFromServer(
        doc(
          db,
          "casino_minijuegos_historial_2026",
          uid,
          "juegos",
          juego
        )
      ),

      getDocsFromServer(
        collection(
          db,
          "casino_minijuegos_2026",
          juego,
          "jugadores"
        )
      )

    ]);

    if (!vigente()) return;

    const mi = personal.exists()
      ? personal.data()
      : {
          record: 0,
          partidas: 0,
          victorias: 0,
          derrotas: 0,
          diferencia: 0,
          historial: []
        };

    const filas = general.docs.map(d => ({
      ...d.data(),
      uid: d.id
    }));

    filas.sort((a, b) =>

      compararPolar(juego, a, b)

      || String(a.usuario).localeCompare(
        String(b.usuario),
        "es"
      )

    );

    let puesto = null;

    filas.forEach((f, i) => {

      f.puesto =
        i && compararPolar(juego, filas[i - 1], f) === 0

          ? filas[i - 1].puesto
          : i + 1;

      if (f.uid === uid) puesto = f.puesto;

    });

    const padel = juego === "padel";

    const metrica = (titulo, valor) => `
      <div class="mg-est-metrica">
        <span>${titulo}</span>
        <strong>${escaparPolar(valor)}</strong>
      </div>
    `;

    const signo = n => n > 0 ? "+" + n : String(n);

    const metricas = (

      padel

        ? metrica("Victorias", mi.victorias)
          + metrica("Derrotas", mi.derrotas)
          + metrica("Diferencia", signo(mi.diferencia))

        : metrica(
            "Récord personal",
            mi.partidas
              ? formatoPuntosPolar(juego, mi.record)
              : "—"
          )

    )

    + metrica("Partidas jugadas", mi.partidas)

    + metrica(
        "Posición",
        puesto === null
          ? "—"
          : puesto + "º de " + filas.length
      );


    const orden = filas.map(f => `

      <div class="mg-est-fila ${f.uid === uid ? "mg-est-yo" : ""}">

        <span class="mg-est-pos">
          ${["🥇", "🥈", "🥉"][f.puesto - 1] || f.puesto + "º"}
        </span>

        <strong class="mg-est-nombre">
          ${escaparPolar(f.usuario)}
          ${f.uid === uid ? "(Tú)" : ""}
        </strong>

        <span>
          ${
            padel
              ? escaparPolar(
                  f.victorias + " V · " +
                  f.derrotas + " D · " +
                  signo(f.diferencia)
                )
              : escaparPolar(
                  formatoPuntosPolar(juego, f.record)
                )
          }
        </span>

      </div>

    `).join("");


    const historial = mi.historial.map(p => {

      const fecha = p.fecha?.toDate?.();

      const etiqueta = fecha && !isNaN(fecha.getTime())

        ? fecha.toLocaleString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
          })

        : "—";

      const resultado = padel

        ? (p.puntos === 500 ? "Victoria" : "Derrota")
          + " · " + p.puntos / 100 + "–" + p.rival

        : formatoPuntosPolar(juego, p.puntos);

      return `
        <div class="mg-est-fila">

          <span>${escaparPolar(etiqueta)}</span>

          <strong>
            ${escaparPolar(resultado)}
            ${!padel && p.puntos === mi.record ? " 🏆" : ""}
          </strong>

        </div>
      `;

    }).join("");


    datosEstadisticasPolar.innerHTML = `

      <div class="mg-est-metricas">
        ${metricas}
      </div>

      <div class="mg-est-grid">

        <div class="mg-est-bloque">

          <h3>🏆 Clasificación</h3>

          ${padel
            ? '<p class="mg-info">Victorias, derrotas y diferencia de tantos.</p>'
            : ''
          }

          ${orden || '<p>Todavía no hay resultados.</p>'}

        </div>

        <div class="mg-est-bloque">

          <h3>Mis últimas partidas</h3>

          ${historial || '<p>Todavía no has completado ninguna partida.</p>'}

        </div>

      </div>

    `;

  } catch (error) {

    console.error("Error cargando estadísticas:", error);

    if (vigente()) {
      datosEstadisticasPolar.textContent =
        "No se pudieron cargar las estadísticas. Pulsa Actualizar.";
    }

  }
}


estadisticasPolar.querySelector("#mg-est-actualizar").onclick = () => {

  if (juegoActivoPolar) {
    cargarEstadisticasPolar(juegoActivoPolar);
  }

};

  /* ==========================================
   GUARDADO DE MINIJUEGOS POLARES
========================================== */

async function guardarResultadoPolar(juego, puntos, rival = 0) {

  const cuenta = auth.currentUser;

  if (!cuenta) return;

  const usuario = Object.keys(loginMap).find(
    nombre => loginMap[nombre].email === cuenta.email
  );

  if (!usuario) return;

  const uid = cuenta.uid;

  const estado = contenido.querySelector(".mg-estado");

  const refHistorial = doc(
    db,
    "casino_minijuegos_historial_2026",
    uid,
    "juegos",
    juego
  );

  const refClasificacion = doc(
    db,
    "casino_minijuegos_2026",
    juego,
    "jugadores",
    uid
  );

  const partida = {
    puntos,
    rival,
    fecha: new Date()
  };

  if (estado) {
    estado.textContent += " · Guardando...";
  }

  try {

    await runTransaction(db, async transaccion => {

      const snapshot = await transaccion.get(refHistorial);

      const anterior = snapshot.exists()
        ? snapshot.data()
        : {
            record: 0,
            partidas: 0,
            victorias: 0,
            derrotas: 0,
            diferencia: 0,
            historial: []
          };

      const esPadel = juego === "padel";

      const resumen = {
        usuario,

        record: Math.max(anterior.record, puntos),

        partidas: anterior.partidas + 1,

        victorias: esPadel
          ? anterior.victorias + (puntos === 500 ? 1 : 0)
          : 0,

        derrotas: esPadel
          ? anterior.derrotas + (puntos === 500 ? 0 : 1)
          : 0,

        diferencia: esPadel
          ? anterior.diferencia + puntos / 100 - rival
          : 0
      };

      const historial = [
        partida,
        ...anterior.historial
      ].slice(0, 10);

      transaccion.set(refHistorial, {
        ...resumen,
        historial
      });

      transaccion.set(refClasificacion, resumen);

    });

    if (
  juegoActivoPolar === juego &&
  !panel.hidden &&
  auth.currentUser?.uid === uid
) {
  cargarEstadisticasPolar(juego);
}

    if (estado && estado.isConnected) {
      estado.textContent = estado.textContent.replace(
        " · Guardando...",
        " · ✅ Resultado guardado"
      );
    }

  } catch (error) {

    console.error("Error guardando minijuego:", error);

    if (estado && estado.isConnected) {
      estado.textContent = estado.textContent.replace(
        " · Guardando...",
        " · ⚠️ No se ha podido guardar el resultado"
      );
    }

  }
}


  /* ========================================
     TRAGAPINGÜINOS
  ======================================== */

  function tragapinguinos() {

    parar();

    titulo.textContent = "🎰 Tragapingüinos";

    contenido.innerHTML = `

      <p class="mg-info">
        Tienes 10 tiradas gratuitas.
        Una pareja suma 10 puntos y tres símbolos
        iguales suman 50.
      </p>

      <div class="mg-marcador">

        <strong id="mg-puntos">0 puntos</strong>

        <span id="mg-turnos">10 tiradas restantes</span>

      </div>

      <div class="mg-reels">

        <span>🐧</span>
        <span>🏆</span>
        <span>🐟</span>

      </div>

      <p class="mg-estado" aria-live="polite">
        Pulsa girar para comenzar.
      </p>

      <div class="mg-controles">

        <button class="btn mg-btn" id="mg-girar" type="button">
          Girar
        </button>

        <button class="btn mg-btn" id="mg-reiniciar" type="button">
          Nueva partida
        </button>

      </div>

    `;

    const simbolos = ["🐧", "🏆", "🐟", "🧊", "❄️", "🍗"];

    const casillas = [
      ...contenido.querySelectorAll(".mg-reels span")
    ];

    const girar = contenido.querySelector("#mg-girar");

    const estado = contenido.querySelector(".mg-estado");

    let puntos = 0;
    let restantes = 10;

    const aleatorio = () =>
      simbolos[Math.floor(Math.random() * simbolos.length)];

    girar.addEventListener("click", () => {

      if (!restantes || animacion !== null) return;

      girar.disabled = true;

      restantes--;

      estado.textContent = "Girando…";

      let vueltas = 0;

      animacion = setInterval(() => {

        casillas.forEach(c => {
          c.textContent = aleatorio();
        });

        if (++vueltas < 12) return;

        parar();

        const distintos = new Set(
          casillas.map(c => c.textContent)
        ).size;

        const premio = distintos === 1
          ? 50 : distintos === 2 ? 10 : 0;

        puntos += premio;

        contenido.querySelector("#mg-puntos").textContent =
          puntos + " puntos";

        contenido.querySelector("#mg-turnos").textContent =
          restantes + " tiradas restantes";

        estado.textContent =
          (
            premio === 50
              ? "¡Trío! +50 puntos"
              : premio === 10
                ? "¡Pareja! +10 puntos"
                : "Sin combinación."
          )
          + (!restantes ? " Partida terminada." : "");

        girar.disabled = restantes === 0;

        if (restantes === 0) guardarResultadoPolar("tragapinguinos", puntos);

      }, 90);

    });

    contenido.querySelector("#mg-reiniciar")
      .addEventListener("click", tragapinguinos);

  }


  /* ========================================
     ROMPEHIELOS
  ======================================== */

  function rompehielos() {

    parar();

    titulo.textContent = "🧊 Rompehielos";

    contenido.innerHTML = `

      <p class="mg-info">
        Hay 20 peces y 5 trampas.
        Cada pez suma 10 puntos.
        Si encuentras una trampa, termina la partida.
      </p>

      <div class="mg-marcador">

        <strong id="mg-hielo-puntos">0 puntos</strong>

        <span id="mg-peces">0/20 peces</span>

      </div>

      <div class="mg-hielo"></div>

      <p class="mg-estado" aria-live="polite">
        Elige un bloque de hielo.
      </p>

      <button class="btn mg-btn" id="mg-hielo-reiniciar" type="button">
        Nueva partida
      </button>

    `;

    const tablero = contenido.querySelector(".mg-hielo");

    const trampas = new Set(
      mezclar(Array.from({ length: 25 }, (_, i) => i))
        .slice(0, 5)
    );

    const estado = contenido.querySelector(".mg-estado");

    const bloques = [];

    let peces = 0;
    let terminado = false;

    function terminar(mensaje) {

      terminado = true;

      estado.textContent = mensaje;
    guardarResultadoPolar("rompehielos", peces * 10);

      bloques.forEach((b, i) => {

        b.disabled = true;

        if (trampas.has(i)) {

          b.textContent = "💥";

          b.classList.add("mg-trampa");

        }

      });

    }

    for (let i = 0; i < 25; i++) {

      const b = document.createElement("button");

      b.type = "button";
      b.className = "mg-bloque";
      b.textContent = "🧊";

      b.setAttribute("aria-label", "Bloque " + (i + 1));

      b.addEventListener("click", () => {

        if (terminado || b.disabled) return;

        b.disabled = true;

        if (trampas.has(i)) {

          terminar(
            "¡Trampa! Terminaste con " +
            peces * 10 + " puntos."
          );

          return;

        }

        peces++;

        b.textContent = "🐟";

        b.classList.add("mg-pez");

        b.setAttribute("aria-label", "Pez descubierto");

        contenido.querySelector("#mg-hielo-puntos").textContent =
          peces * 10 + " puntos";

        contenido.querySelector("#mg-peces").textContent =
          peces + "/20 peces";

        estado.textContent = "¡Pez encontrado! +10 puntos.";

        if (peces === 20) {

          terminar("¡Isla conquistada! 200 puntos.");

        }

      });

      bloques.push(b);

      tablero.appendChild(b);

    }

    contenido.querySelector("#mg-hielo-reiniciar")
      .addEventListener("click", rompehielos);

  }


  /* ========================================
     MAYOR O MENOR
  ======================================== */

  function mayorMenor() {

    parar();

    titulo.textContent = "🃏 Mayor o menor";

    contenido.innerHTML = `

      <p class="mg-info">
        Adivina si la siguiente carta será mayor o menor.
        El as vale 1; J, Q y K valen 11, 12 y 13.
        Un empate no rompe la racha.
      </p>

      <div class="mg-marcador">

        <strong id="mg-racha">Racha: 0</strong>

        <span id="mg-cartas-restantes"></span>

      </div>

      <div class="mg-carta">

        <span id="mg-valor"></span>

        <span id="mg-palo"></span>

      </div>

      <p class="mg-estado" aria-live="polite">
        ¿Cuál será la siguiente carta?
      </p>

      <div class="mg-controles">

        <button class="btn mg-btn" id="mg-mayor" type="button">
          ↑ Mayor
        </button>

        <button class="btn mg-btn" id="mg-menor" type="button">
          ↓ Menor
        </button>

        <button class="btn mg-btn" id="mg-carta-reiniciar" type="button">
          Nueva partida
        </button>

      </div>

    `;

    const baraja = mezclar(

      ["♠", "♥", "♣", "♦"].flatMap(palo =>

        Array.from({ length: 13 }, (_, i) => ({
          palo: palo,
          valor: i + 1
        }))

      )

    );

    let carta = baraja.pop();
    let racha = 0;
    let terminado = false;

    const mayor = contenido.querySelector("#mg-mayor");

    const menor = contenido.querySelector("#mg-menor");

    const estado = contenido.querySelector(".mg-estado");

    function pintarCarta() {

      contenido.querySelector("#mg-valor").textContent =
        ({
          1: "A",
          11: "J",
          12: "Q",
          13: "K"
        })[carta.valor] || carta.valor;

      contenido.querySelector("#mg-palo").textContent =
        carta.palo;

      contenido.querySelector(".mg-carta")
        .classList.toggle(
          "mg-roja",
          ["♥", "♦"].includes(carta.palo)
        );

      contenido.querySelector("#mg-racha").textContent =
        "Racha: " + racha;

      contenido.querySelector("#mg-cartas-restantes").textContent =
        baraja.length + " cartas restantes";

    }

    function terminar(mensaje) {

      terminado = true;

      mayor.disabled = true;
      menor.disabled = true;

      estado.textContent = mensaje;
    guardarResultadoPolar("mayormenor", racha);

    }

    function jugar(direccion) {

      if (terminado || !baraja.length) return;

      const siguiente = baraja.pop();

      const diferencia = siguiente.valor - carta.valor;

      carta = siguiente;

      if (diferencia === 0) {

        estado.textContent = "¡Empate! La racha continúa.";

      } else if (Math.sign(diferencia) === direccion) {

        racha++;

        estado.textContent = "¡Correcto! +1 acierto.";

      } else {

        pintarCarta();

        terminar("¡Fallaste! Racha final: " + racha);

        return;

      }

      pintarCarta();

      if (!baraja.length) {

        terminar("¡Baraja completada! Racha final: " + racha);

      }

    }

    mayor.addEventListener("click", () => jugar(1));

    menor.addEventListener("click", () => jugar(-1));

    contenido.querySelector("#mg-carta-reiniciar")
      .addEventListener("click", mayorMenor);

    pintarCarta();

  }

  /* ==========================================
   CARRERA DE PINGÜINOS
========================================== */

function carreraPinguinos() {

  parar();

  titulo.textContent = "🐧 Carrera de pingüinos";

  contenido.innerHTML = `

    <p class="mg-info">
      Alterna los botones izquierdo y derecho para avanzar.
      Cuanto mejor sea tu posición y tu tiempo,
      más puntos consigues.
    </p>

    <div class="mg-marcador">
      <strong id="mg-carrera-puntos">0 puntos</strong>
      <span id="mg-carrera-tiempo">12,0 s</span>
    </div>

    <div id="mg-pistas"></div>

    <p class="mg-estado" aria-live="polite">
      Pulsa comenzar.
    </p>

    <div class="mg-controles mg-carrera-controles">

      <button class="btn mg-btn" id="mg-izquierda"
              type="button" disabled>
        ❮ Izquierda
      </button>

      <button class="btn mg-btn" id="mg-derecha"
              type="button" disabled>
        Derecha ❯
      </button>

      <button class="btn mg-btn" id="mg-carrera-inicio"
              type="button">
        Comenzar
      </button>

      <button class="btn mg-btn" id="mg-carrera-nueva"
              type="button">
        Nueva partida
      </button>

    </div>

  `;

  const pistas = contenido.querySelector("#mg-pistas");

  const nombres = [
    "Tú",
    "Pingüino azul",
    "Pingüino rojo",
    "Pingüino dorado"
  ];

  const colores = [
    "#8eeaff",
    "#6b9cff",
    "#ff9c9c",
    "#f9d476"
  ];

  const posiciones = [0, 0, 0, 0];

  const corredores = [];

  nombres.forEach((nombre, i) => {

    const fila = document.createElement("div");
    fila.className = "mg-pista-fila";

    const etiqueta = document.createElement("span");
    etiqueta.textContent = nombre;

    const pista = document.createElement("div");
    pista.className = "mg-pista";

    const corredor = document.createElement("span");
    corredor.className = "mg-corredor";
    corredor.textContent = "🐧";
    corredor.style.backgroundColor = colores[i];

    pista.appendChild(corredor);

    fila.append(etiqueta, pista);

    pistas.appendChild(fila);

    corredores.push(corredor);

  });

  function pintar() {

    corredores.forEach((c, i) => {

      c.style.left = posiciones[i] + "%";

      c.style.transform =
        "translateX(-" + posiciones[i] + "%)";

    });

  }

  const izq = contenido.querySelector("#mg-izquierda");

  const der = contenido.querySelector("#mg-derecha");

  const comenzar = contenido.querySelector("#mg-carrera-inicio");

  const estado = contenido.querySelector(".mg-estado");

  let inicio = 0;
  let ultimo = "";
  let jugando = false;

  function finalizar(completada) {

    if (!jugando) return;

    jugando = false;

    parar();

    izq.disabled = der.disabled = true;

    const tiempo = Math.min(12000, Date.now() - inicio);

    const puesto = 1 + posiciones.slice(1)
      .filter(p => p >= 100).length;

    const puntos = completada
      ? Math.max(
          100,
          1000 - Math.round(tiempo / 20) - (puesto - 1) * 100
        )
      : Math.floor(posiciones[0]);

    contenido.querySelector("#mg-carrera-puntos").textContent =
      puntos + " puntos";

    estado.textContent = completada
      ? "¡Meta! Puesto " + puesto + " de 4 · " +
        (tiempo / 1000).toFixed(2) + " s"
      : "Tiempo agotado. Llegaste al " + posiciones[0] + "%.";
    guardarResultadoPolar("carrera", puntos);

  }

  function avanzar(lado) {

    if (!jugando || lado === ultimo) return;

    if (Date.now() - inicio >= 12000) {

      finalizar(false);

      return;

    }

    ultimo = lado;

    estado.textContent = lado === "izq"
      ? "Ahora pulsa derecha."
      : "Ahora pulsa izquierda.";

    posiciones[0] = Math.min(100, posiciones[0] + 4);

    pintar();

    if (posiciones[0] === 100) finalizar(true);

  }

  izq.addEventListener("click", () => avanzar("izq"));

  der.addEventListener("click", () => avanzar("der"));

  comenzar.addEventListener("click", () => {

    if (jugando) return;

    comenzar.disabled = true;

    izq.disabled = der.disabled = false;

    inicio = Date.now();

    jugando = true;

    estado.textContent = "¡Vamos! Alterna izquierda y derecha.";

    animacion = setInterval(() => {

      const restante = Math.max(
        0, 12000 - (Date.now() - inicio)
      );

      contenido.querySelector("#mg-carrera-tiempo").textContent =
        (restante / 1000).toFixed(1) + " s";

      if (!restante) {

        finalizar(false);

        return;

      }

      for (let i = 1; i < 4; i++) {

        posiciones[i] = Math.min(
          100,
          posiciones[i] + 1.2 + Math.random() * 1.1
        );

      }

      pintar();

    }, 120);

  });

  contenido.querySelector("#mg-carrera-nueva")
    .addEventListener("click", carreraPinguinos);

  pintar();

}


/* ==========================================
   GOLPEA AL PINGÜINO
========================================== */

function golpeaPinguino() {

  parar();

  titulo.textContent = "🔨 Golpea al pingüino";

  contenido.innerHTML = `

    <p class="mg-info">
      Tienes 30 segundos. Pulsa cada pingüino
      antes de que desaparezca.
      Cada acierto suma 10 puntos.
    </p>

    <div class="mg-marcador">
      <strong id="mg-golpea-puntos">0 puntos</strong>
      <span id="mg-golpea-tiempo">30 s</span>
    </div>

    <div class="mg-agujeros"></div>

    <p class="mg-estado" aria-live="polite">
      Pulsa comenzar.
    </p>

    <div class="mg-controles">

      <button class="btn mg-btn" id="mg-golpea-inicio"
              type="button">
        Comenzar
      </button>

      <button class="btn mg-btn" id="mg-golpea-nueva"
              type="button">
        Nueva partida
      </button>

    </div>

  `;

  const tablero = contenido.querySelector(".mg-agujeros");

  const estado = contenido.querySelector(".mg-estado");

  const botones = [];

  let puntos = 0;
  let objetivo = -1;
  let anterior = -1;
  let inicio = 0;
  let jugando = false;

  function finalizar() {

    if (!jugando) return;

    jugando = false;

    parar();

    objetivo = -1;

    botones.forEach(b => {

      b.textContent = "";

      b.classList.remove("mg-activo");

      b.disabled = true;

    });

    contenido.querySelector("#mg-golpea-tiempo").textContent =
      "0 s";

    estado.textContent =
      "¡Tiempo! Puntuación final: " + puntos;
    guardarResultadoPolar("golpeapinguino", puntos);

  }

  function aparecer() {

    botones.forEach(b => {

      b.textContent = "";

      b.classList.remove("mg-activo");

    });

    do {

      objetivo = Math.floor(Math.random() * 9);

    } while (objetivo === anterior);

    anterior = objetivo;

    botones[objetivo].textContent = "🐧";

    botones[objetivo].classList.add("mg-activo");

  }

  for (let i = 0; i < 9; i++) {

    const b = document.createElement("button");

    b.type = "button";
    b.className = "mg-agujero";
    b.disabled = true;

    b.setAttribute("aria-label", "Objetivo " + (i + 1));

    b.addEventListener("click", () => {

      if (!jugando) return;

      if (Date.now() - inicio >= 30000) {

        finalizar();

        return;

      }

      if (i !== objetivo) return;

      objetivo = -1;

      puntos += 10;

      b.textContent = "❄️";

      b.classList.remove("mg-activo");

      contenido.querySelector("#mg-golpea-puntos").textContent =
        puntos + " puntos";

      estado.textContent = "¡Acierto! +10 puntos";

    });

    botones.push(b);

    tablero.appendChild(b);

  }

  contenido.querySelector("#mg-golpea-inicio")
    .addEventListener("click", e => {

      if (jugando) return;

      e.currentTarget.disabled = true;

      inicio = Date.now();

      jugando = true;

      botones.forEach(b => b.disabled = false);

      estado.textContent = "¡Atrapa al pingüino!";

      aparecer();

      animacion = setInterval(() => {

        const restante = Math.max(
          0, 30000 - (Date.now() - inicio)
        );

        contenido.querySelector("#mg-golpea-tiempo").textContent =
          Math.ceil(restante / 1000) + " s";

        if (!restante) finalizar();

        else aparecer();

      }, 650);

    });

  contenido.querySelector("#mg-golpea-nueva")
    .addEventListener("click", golpeaPinguino);

}


/* ==========================================
   RULETA POLAR
========================================== */

function ruletaPolar() {

  parar();

  titulo.textContent = "🎡 Ruleta Polar";

  contenido.innerHTML = `

    <p class="mg-info">
      10 tiradas gratuitas.
      Acierta un color azul o rojo (+20),
      blanco (+50) o un número exacto (+100).
    </p>

    <div class="mg-marcador">
      <strong id="mg-ruleta-puntos">0 puntos</strong>
      <span id="mg-ruleta-turnos">10 tiradas restantes</span>
    </div>

    <div class="mg-ruleta-marco">

      <div class="mg-puntero"></div>

      <div class="mg-ruleta-disco"></div>

    </div>

    <label for="mg-ruleta-eleccion">
      Tu predicción
    </label>

    <select id="mg-ruleta-eleccion" class="mg-select">

      <optgroup label="Colores">

        <option value="azul">🔵 Azul</option>
        <option value="rojo">🔴 Rojo</option>
        <option value="blanco">⚪ Blanco</option>

      </optgroup>

      <optgroup id="mg-ruleta-numeros" label="Números">
      </optgroup>

    </select>

    <p class="mg-estado" aria-live="polite">
      Elige tu predicción.
    </p>

    <div class="mg-controles">

      <button class="btn mg-btn" id="mg-ruleta-girar"
              type="button">
        Girar ruleta
      </button>

      <button class="btn mg-btn" id="mg-ruleta-nueva"
              type="button">
        Nueva partida
      </button>

    </div>

  `;

  const colores = [
    "azul", "rojo", "azul", "rojo",
    "blanco", "azul", "rojo", "azul",
    "rojo", "blanco", "azul", "rojo"
  ];

  const fondos = {
    azul: "#176eac",
    rojo: "#b9384e",
    blanco: "#e8faff"
  };

  const disco = contenido.querySelector(".mg-ruleta-disco");

  const numeros = contenido.querySelector("#mg-ruleta-numeros");

  disco.style.background =
    "conic-gradient(" +

    colores.map((c, i) =>
      fondos[c] + " " + i * 30 + "deg " +
      (i + 1) * 30 + "deg"
    ).join(",") +

    ")";

  colores.forEach((c, i) => {

    const a = (i * 30 + 15) * Math.PI / 180;

    const numero = document.createElement("span");

    numero.textContent = i + 1;

    numero.style.left =
      (50 + 37 * Math.sin(a)) + "%";

    numero.style.top =
      (50 - 37 * Math.cos(a)) + "%";

    numero.style.color =
      c === "blanco" ? "#08263d" : "#fff";

    disco.appendChild(numero);

    const opcion = document.createElement("option");

    opcion.value = "n" + (i + 1);

    opcion.textContent = (i + 1) + " · " + c;

    numeros.appendChild(opcion);

  });

  const select = contenido.querySelector("#mg-ruleta-eleccion");

  const girar = contenido.querySelector("#mg-ruleta-girar");

  const estado = contenido.querySelector(".mg-estado");

  let puntos = 0;
  let restantes = 10;
  let rotacion = 0;

  girar.addEventListener("click", () => {

    if (!restantes || animacion !== null) return;

    const eleccion = select.value;

    girar.disabled = select.disabled = true;

    restantes--;

    estado.textContent = "Girando…";

    const indice = Math.floor(Math.random() * 12);

    const destino = (360 - (indice * 30 + 15)) % 360;

    const actual = ((rotacion % 360) + 360) % 360;

    rotacion += 1440 + (destino - actual + 360) % 360;

    disco.style.transform =
      "rotate(" + rotacion + "deg)";

    animacion = setInterval(() => {

      parar();

      const color = colores[indice];

      const premio =
        eleccion === "n" + (indice + 1)
          ? 100
          : eleccion === color
            ? (color === "blanco" ? 50 : 20)
            : 0;

      puntos += premio;

      contenido.querySelector("#mg-ruleta-puntos").textContent =
        puntos + " puntos";

      contenido.querySelector("#mg-ruleta-turnos").textContent =
        restantes + " tiradas restantes";

      estado.textContent =
        "Salió " + (indice + 1) + " " + color
        + (premio
            ? " · ¡+" + premio + " puntos!"
            : " · Sin acierto.")
        + (!restantes ? " Partida terminada." : "");

      girar.disabled = select.disabled = restantes === 0;
    if (restantes === 0) guardarResultadoPolar("ruleta", puntos);

    }, 2850);

  });

  contenido.querySelector("#mg-ruleta-nueva")
    .addEventListener("click", ruletaPolar);

}

function prepararCampoPolar(nombre, instrucciones, controles) {
  parar();
  titulo.textContent = nombre;

  contenido.innerHTML = `
    <p class="mg-info">${instrucciones}</p>
    <div class="mg-marcador">
      <strong id="mg-nuevo-puntos">0 puntos</strong>
      <span id="mg-nuevo-dato"></span>
    </div>

    <canvas class="mg-campo-polar"
      width="640" height="360"
      tabindex="0"
      aria-label="Campo de juego">
    </canvas>

    <p class="mg-estado" aria-live="polite">
      Pulsa comenzar.
    </p>

    <div class="mg-controles">${controles}</div>
  `;

  const q = s => contenido.querySelector(s);
  const canvas = q("canvas");

  Object.assign(canvas.style, {
    width: "100%",
    maxWidth: "640px",
    height: "auto",
    display: "block",
    margin: "14px auto",
    borderRadius: "14px",
    border: "1px solid #8eeaff",
    touchAction: "none",
    background: "#092d46"
  });

  return {
    q,
    canvas,
    ctx: canvas.getContext("2d"),
    estado: q(".mg-estado"),
    marcador: q("#mg-nuevo-puntos"),
    dato: q("#mg-nuevo-dato")
  };
}


/* ==========================
   PÁDEL POLAR
========================== */

function padelPolar() {
  const {
    q, canvas, ctx, estado, marcador, dato
  } = prepararCampoPolar(
    "🏓 Pádel Polar",
    "Mueve la pala con el ratón, el dedo o las flechas arriba y abajo. Gana quien llegue a 5 tantos.",
    `
      <button class="btn mg-btn" id="mg-inicio">Comenzar</button>
      <button class="btn mg-btn" id="mg-nueva">Nueva partida</button>
    `
  );

  let yo = 0, rival = 0;
  let y = 180, cpu = 180;
  let x = 320, b = 180;
  let vx = 5, vy = 2;
  let jugando = false;

  const limitar = n => Math.max(43, Math.min(317, n));

  function saque(sentido) {
    x = 320;
    b = 180;
    vx = 5 * sentido;
    vy = (Math.random() < 0.5 ? -1 : 1)
      * (1.5 + Math.random() * 2);
  }

  function pintar() {
    ctx.fillStyle = "#0d4c68";
    ctx.fillRect(0, 0, 640, 360);

    ctx.strokeStyle = "#8eeaff";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 616, 336);

    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(320, 12);
    ctx.lineTo(320, 348);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#9defff";
    ctx.fillRect(24, y - 36, 12, 72);

    ctx.fillStyle = "#ff9999";
    ctx.fillRect(604, cpu - 36, 12, 72);

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x, b, 8, 0, Math.PI * 2);
    ctx.fill();

    marcador.textContent = yo * 100 + " puntos";
    dato.textContent = "Tú " + yo + " – " + rival + " Máquina";
  }

  function finalizar() {
    jugando = false;
    parar();

    estado.textContent =
      (yo === 5 ? "¡Victoria!" : "Fin del partido.")
      + " Resultado: " + yo + "–" + rival;
    guardarResultadoPolar("padel", yo * 100, rival);
  }

  function moverPala(e) {
    const r = canvas.getBoundingClientRect();
    y = limitar((e.clientY - r.top) * 360 / r.height);

    if (!jugando) pintar();
  }

  canvas.addEventListener("pointermove", moverPala);

  canvas.addEventListener("pointerdown", e => {
    canvas.setPointerCapture(e.pointerId);
    moverPala(e);
  });

  canvas.addEventListener("keydown", e => {
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;

    e.preventDefault();
    y = limitar(y + (e.key === "ArrowUp" ? -24 : 24));

    if (!jugando) pintar();
  });

  q("#mg-inicio").onclick = () => {
    if (jugando) return;

    jugando = true;
    q("#mg-inicio").disabled = true;
    canvas.focus({ preventScroll: true });

    estado.textContent = "¡A jugar!";
    saque(1);

    animacion = setInterval(() => {
      const objetivo = vx > 0 ? b : 180;

      cpu = limitar(
        cpu + Math.max(-3.2,
          Math.min(3.2, (objetivo - cpu) * 0.12))
      );

      x += vx;
      b += vy;

      if (b < 8 || b > 352) {
        b = Math.max(8, Math.min(352, b));
        vy = -vy;
      }

      if (vx < 0 && x <= 44 && x >= 24
          && Math.abs(b - y) <= 44) {
        x = 44;
        vx = Math.min(11, Math.abs(vx) + 0.4);
        vy = (b - y) * 0.13;
      }

      if (vx > 0 && x >= 596 && x <= 616
          && Math.abs(b - cpu) <= 44) {
        x = 596;
        vx = -Math.min(11, Math.abs(vx) + 0.4);
        vy = (b - cpu) * 0.12;
      }

      if (x < 0) {
        rival++;
        saque(1);
      } else if (x > 640) {
        yo++;
        saque(-1);
      }

      pintar();

      if (yo === 5 || rival === 5) finalizar();
    }, 16);
  };

  q("#mg-nueva").onclick = padelPolar;

  pintar();
}


/* ==========================
   PENALTIS POLARES
========================== */

function penaltisPolares() {
  const {
    q, canvas, ctx, estado, marcador, dato
  } = prepararCampoPolar(
    "⚽ Penaltis Polares",
    "Elige la dirección y dispara cuando la barra esté en verde. Un lanzamiento perfecto supera al portero.",
    `
      <button class="btn mg-btn" data-direccion="0">← Izquierda</button>
      <button class="btn mg-btn" data-direccion="1">Centro</button>
      <button class="btn mg-btn" data-direccion="2">Derecha →</button>
      <button class="btn mg-btn" id="mg-inicio">Comenzar</button>
      <button class="btn mg-btn" id="mg-tiro" disabled>Disparar</button>
      <button class="btn mg-btn" id="mg-nueva">Nueva partida</button>
    `
  );

  let goles = 0, tiros = 0;
  let dir = 1, portero = 1;
  let potencia = 0, inicio = 0;
  let jugando = false, ultimo = null;

  const zonas = [165, 320, 475];

  function pintar() {
    ctx.fillStyle = "#0b4660";
    ctx.fillRect(0, 0, 640, 360);

    ctx.fillStyle = "#d7f5ff";
    ctx.fillRect(65, 30, 510, 175);

    ctx.fillStyle = "#123f55";
    ctx.fillRect(74, 38, 492, 159);

    ctx.strokeStyle = "#b6eaff66";
    ctx.lineWidth = 1;

    for (let i = 90; i < 565; i += 25) {
      ctx.beginPath();
      ctx.moveTo(i, 38);
      ctx.lineTo(i, 197);
      ctx.stroke();
    }

    for (let i = 48; i < 197; i += 20) {
      ctx.beginPath();
      ctx.moveTo(74, i);
      ctx.lineTo(566, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "#8eeaff";
    ctx.lineWidth = 3;
    ctx.strokeRect(zonas[dir] - 42, 58, 84, 120);

    ctx.font = "60px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🐧", zonas[portero], 148);

    ctx.font = "34px sans-serif";

    ctx.fillText(
      "⚽",
      ultimo === null ? 320 : zonas[ultimo],
      ultimo === null ? 245 : 92
    );

    ctx.fillStyle = "#08263d";
    ctx.fillRect(90, 282, 460, 24);

    ctx.fillStyle = "#38bd89";
    ctx.fillRect(90 + 460 * 0.65, 282, 460 * 0.25, 24);

    ctx.fillStyle = "#fff";
    ctx.fillRect(90 + 460 * potencia - 3, 274, 6, 40);

    marcador.textContent = goles * 100 + " puntos";
    dato.textContent = goles + " goles · " + tiros + "/10 tiros";
  }

  contenido.querySelectorAll("[data-direccion]").forEach(btn => {
    btn.onclick = () => {
      dir = Number(btn.dataset.direccion);
      pintar();
    };
  });

  q("#mg-inicio").onclick = () => {
    jugando = true;
    inicio = performance.now();

    q("#mg-inicio").disabled = true;
    q("#mg-tiro").disabled = false;

    estado.textContent = "¡Apunta y dispara!";

    animacion = setInterval(() => {
      const fase = ((performance.now() - inicio) % 1800) / 900;

      potencia = fase <= 1 ? fase : 2 - fase;
      pintar();
    }, 16);
  };

  let ultimoTiroPolar = -Infinity;

q("#mg-tiro").onclick = () => {
    if (!jugando) return;

    const ahora = performance.now();

    if (ahora - ultimoTiroPolar < 800) return;

    ultimoTiroPolar = ahora;

    portero = Math.floor(Math.random() * 3);
    ultimo = dir;
    tiros++;

    const perfecta = potencia >= 0.76 && potencia <= 0.84;
    const buena = potencia >= 0.65 && potencia <= 0.90;

    const gol = perfecta || (buena && portero !== dir);

    if (gol) goles++;

    estado.textContent = gol
      ? "¡GOOOL! +100 puntos"
      : buena
        ? "¡Parada del portero!"
        : "¡Fuera! Ajusta la potencia.";

    pintar();

    if (tiros === 10) {
      jugando = false;
      parar();

      q("#mg-tiro").disabled = true;
      estado.textContent += " · Final: " + goles + "/10 goles.";
    guardarResultadoPolar("penaltis", goles * 100);
    }
  };

  q("#mg-nueva").onclick = penaltisPolares;

  pintar();
}


/* ==========================
   SALTO POLAR
========================== */

function saltoPolar() {
  const {
    q, canvas, ctx, estado, marcador, dato
  } = prepararCampoPolar(
    "🐧 Salto Polar",
    "Pulsa saltar, toca el campo o utiliza la barra espaciadora. Esquiva los obstáculos durante 60 segundos.",
    `
      <button class="btn mg-btn" id="mg-inicio">Comenzar</button>
      <button class="btn mg-btn" id="mg-salto" disabled>Saltar ↑</button>
      <button class="btn mg-btn" id="mg-nueva">Nueva partida</button>
    `
  );

  let altura = 0, vy = 0, t = 0;
  let puntos = 0;
  let obstaculos = [];
  let siguiente = 65;
  let jugando = false;

  function pintar() {
    ctx.fillStyle = "#185577";
    ctx.fillRect(0, 0, 640, 360);

    ctx.fillStyle = "#a5e5f5";
    ctx.beginPath();
    ctx.moveTo(0, 275);
    ctx.lineTo(110, 110);
    ctx.lineTo(220, 275);
    ctx.lineTo(380, 90);
    ctx.lineTo(540, 275);
    ctx.lineTo(640, 170);
    ctx.lineTo(640, 360);
    ctx.lineTo(0, 360);
    ctx.fill();

    ctx.fillStyle = "#e0faff";
    ctx.fillRect(0, 300, 640, 60);

    ctx.font = "52px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🐧", 85, 297 - altura);

    obstaculos.forEach(o => {
      ctx.fillStyle = "#75b9df";
      ctx.fillRect(o.x, 300 - o.h, o.w, o.h);

      ctx.strokeStyle = "#fff";
      ctx.strokeRect(o.x, 300 - o.h, o.w, o.h);
    });

    marcador.textContent = puntos + " puntos";
    dato.textContent = Math.max(0, 60 - Math.floor(t / 50)) + " s";
  }

  function saltar() {
    if (jugando && altura === 0) vy = 13;
  }

  function finalizar(mensaje) {
    jugando = false;
    parar();

    q("#mg-salto").disabled = true;
    estado.textContent = mensaje + " · " + puntos + " puntos.";
    guardarResultadoPolar("salto", puntos);
  }

  canvas.addEventListener("pointerdown", saltar);

  canvas.addEventListener("keydown", e => {
    if (e.code === "Space" || e.key === "ArrowUp") {
      e.preventDefault();
      saltar();
    }
  });

  q("#mg-salto").onclick = saltar;

  q("#mg-inicio").onclick = () => {
    jugando = true;

    q("#mg-inicio").disabled = true;
    q("#mg-salto").disabled = false;

    canvas.focus({ preventScroll: true });

    estado.textContent = "¡Corre, pingüino!";

    animacion = setInterval(() => {
      t++;

      altura += vy;
      vy -= 0.65;

      if (altura <= 0) {
        altura = 0;
        vy = 0;
      }

      const velocidad = 5 + Math.min(5, t / 500);

      if (t >= siguiente) {
        obstaculos.push({
          x: 640,
          w: 26,
          h: 30 + Math.round(Math.random() * 25),
          pasado: false
        });

        siguiente = t + Math.ceil(
          (310 + Math.random() * 150) / velocidad
        );
      }

      for (const o of obstaculos) {
        o.x -= velocidad;

        if (o.x < 104 && o.x + o.w > 66
            && altura < o.h - 5) {
          pintar();
          finalizar("¡Has chocado!");
          return;
        }

        if (!o.pasado && o.x + o.w < 66) {
          o.pasado = true;
          puntos += 10;
        }
      }

      obstaculos = obstaculos.filter(o => o.x + o.w > 0);

      pintar();

      if (t >= 3000) finalizar("¡Has sobrevivido!");
    }, 20);
  };

  q("#mg-nueva").onclick = saltoPolar;

  pintar();
}


  /* ========================================
     NAVEGACIÓN
  ======================================== */

  const juegos = {

    tragapinguinos,
    rompehielos,
    mayormenor: mayorMenor,
    carrera: carreraPinguinos,
    golpeapinguino: golpeaPinguino,
    ruleta: ruletaPolar,
    padel: padelPolar,
    penaltis: penaltisPolares,
    salto: saltoPolar

  };

  casino.querySelectorAll("[data-juego-polar]")
    .forEach(boton => {

      boton.addEventListener("click", () => {

        const juego = juegos[boton.dataset.juegoPolar];

        if (!juego) return;

        const apuestas =
          document.getElementById("apuestasPolarPanel");

        if (apuestas) apuestas.hidden = true;

        portada.style.display = "none";

        panel.hidden = false;

        juego();
        cargarEstadisticasPolar(boton.dataset.juegoPolar);

        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });

      });

    });

  panel.querySelector("#mg-volver")
    .addEventListener("click", cerrar);

  onAuthStateChanged(auth, cerrar);

})();





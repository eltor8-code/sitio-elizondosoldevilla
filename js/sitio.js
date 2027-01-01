(function () {
  "use strict";
  var WHATS = "524442164219";               // número de WhatsApp del despacho
  var CORREO = "abel@elizondosoldevilla.com";
  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- textos de la interfaz por idioma (el idioma lo da <html lang>) ---
  var TXT = {
    es: {
      diapo: "Diapositiva ",
      su_nombre: "su nombre",
      su_asunto: "una descripción breve de su asunto",
      su_contacto: "un teléfono o correo para responderle",
      su_aviso: "que acepta el aviso de privacidad",
      y: " y ",
      para_enviar: "Para enviar, indique ",
      nombre: "Nombre", empresa: "Empresa", telefono: "Teléfono", correo: "Correo",
      asunto: "Solicitud de consulta — ",
      saludo: "Hola, me gustaría agendar una consulta."
    },
    en: {
      diapo: "Slide ",
      su_nombre: "your name",
      su_asunto: "a short description of your matter",
      su_contacto: "a phone number or email so we can reply",
      su_aviso: "that you accept the privacy notice",
      y: " and ",
      para_enviar: "To send, please provide ",
      nombre: "Name", empresa: "Company", telefono: "Phone", correo: "Email",
      asunto: "Consultation request — ",
      saludo: "Hello, I would like to schedule a consultation."
    },
    de: {
      diapo: "Folie ",
      su_nombre: "Ihren Namen",
      su_asunto: "eine kurze Beschreibung Ihres Anliegens",
      su_contacto: "eine Telefonnummer oder E-Mail-Adresse für die Antwort",
      su_aviso: "Ihre Zustimmung zum Datenschutzhinweis",
      y: " und ",
      para_enviar: "Zum Senden bitte angeben: ",
      nombre: "Name", empresa: "Unternehmen", telefono: "Telefon", correo: "E-Mail",
      asunto: "Beratungsanfrage — ",
      saludo: "Guten Tag, ich möchte gerne einen Beratungstermin vereinbaren."
    }
  };
  var idioma = (document.documentElement.lang || "es").slice(0, 2);
  var T = TXT[idioma] || TXT.es;

  // --- contador de visitas (GoatCounter): sin cookies; nunca recibe lo escrito en los formularios ---
  // Apagado mientras CONTADOR esté vacío. Solo cuenta en el sitio publicado.
  var CONTADOR = "elizondosoldevilla";      // código de la cuenta: CODIGO.goatcounter.com
  var contando = !!CONTADOR && /^(www\.)?elizondosoldevilla\.com$/.test(location.hostname);
  function cuentaClic(nombre) {
    if (!contando || !window.goatcounter || !window.goatcounter.count) return;
    window.goatcounter.count({ path: nombre, title: nombre + " en " + location.pathname, event: true });
  }
  if (contando) {
    window.goatcounter = { path: function () { return location.pathname; } };  // sin parámetros de la dirección
    var gc = document.createElement("script");
    gc.async = true; gc.src = "https://gc.zgo.at/count.js";
    gc.setAttribute("data-goatcounter", "https://" + CONTADOR + ".goatcounter.com/count");
    document.head.appendChild(gc);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      if (a.href.indexOf("https://wa.me/") === 0) cuentaClic("clic-whatsapp");
      else if (a.protocol === "tel:") cuentaClic("clic-telefono");
      else if (a.protocol === "mailto:") cuentaClic("clic-correo");
    });
  }

  function linkWhats(msg) { return "https://wa.me/" + WHATS + "?text=" + encodeURIComponent(msg); }

  // --- enlaces de WhatsApp ---
  document.querySelectorAll("a.wa").forEach(function (a) {
    a.href = linkWhats(a.getAttribute("data-msg") || "Hola");
    a.target = "_blank"; a.rel = "noopener";
  });

  // --- navegación ---
  var nav = document.getElementById("nav");
  var menu = document.getElementById("menu");
  var ham = document.getElementById("hamburguesa");
  function pintarNav() { nav.classList.toggle("solida", nav.classList.contains("fija") || window.scrollY > 40); }
  pintarNav();
  window.addEventListener("scroll", pintarNav, { passive: true });
  function cerrarMenu() {
    menu.classList.remove("abierto"); nav.classList.remove("menu-abierto");
    ham.setAttribute("aria-expanded", "false");
  }
  ham.addEventListener("click", function () {
    var abierto = menu.classList.toggle("abierto");
    nav.classList.toggle("menu-abierto", abierto);
    ham.setAttribute("aria-expanded", String(abierto));
  });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", cerrarMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarMenu(); });

  // --- fotos: solo se colocan si el archivo existe ---
  document.querySelectorAll("[data-img]").forEach(function (el) {
    var src = el.getAttribute("data-img");
    if (!src) return;
    var img = new Image();
    img.onload = function () {
      el.style.backgroundImage = "url('" + src + "')";
      el.classList.add("con-foto");
      var alt = el.getAttribute("data-alt");
      if (alt) { el.setAttribute("role", "img"); el.setAttribute("aria-label", alt); }
    };
    img.src = src;
  });

  // --- carrusel (solo en las páginas que lo tienen) ---
  var hero = document.getElementById("inicio");
  var diapos = [].slice.call(document.querySelectorAll(".diapo"));
  var puntos = document.getElementById("puntos");
  if (hero && puntos && diapos.length) {
    var frases = [].slice.call(document.querySelectorAll(".frase"));
    var actual = 0, reloj = null, INTERVALO = 6000;
    var ir = function (n) {
      actual = (n + diapos.length) % diapos.length;
      diapos.forEach(function (d, i) { d.classList.toggle("activa", i === actual); });
      frases.forEach(function (f, i) {
        f.classList.toggle("activa", i === actual);
        f.setAttribute("aria-hidden", i === actual ? "false" : "true");
      });
      botones.forEach(function (b, i) { b.setAttribute("aria-current", i === actual ? "true" : "false"); });
    };
    var avanzar = function () { ir(actual + 1); };
    var arrancar = function () { if (!reducir && !reloj) reloj = setInterval(avanzar, INTERVALO); };
    var parar = function () { clearInterval(reloj); reloj = null; };
    var reiniciar = function () { parar(); arrancar(); };
    diapos.forEach(function (_, i) {
      var b = document.createElement("button");
      b.className = "punto";
      b.setAttribute("aria-label", T.diapo + (i + 1));
      b.addEventListener("click", function () { ir(i); reiniciar(); });
      puntos.appendChild(b);
    });
    var botones = [].slice.call(puntos.children);
    document.getElementById("sig").addEventListener("click", function () { avanzar(); reiniciar(); });
    document.getElementById("ant").addEventListener("click", function () { ir(actual - 1); reiniciar(); });
    hero.addEventListener("mouseenter", parar);
    hero.addEventListener("mouseleave", arrancar);
    hero.addEventListener("focusin", parar);
    hero.addEventListener("focusout", arrancar);
    document.addEventListener("visibilitychange", function () { document.hidden ? parar() : arrancar(); });
    var x0 = null;
    hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) { ir(actual + (dx < 0 ? 1 : -1)); reiniciar(); }
      x0 = null;
    }, { passive: true });
    ir(0); arrancar();
  }

  // --- aparición suave ---
  var alzas = document.querySelectorAll(".alza");
  if ("IntersectionObserver" in window && !reducir) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    alzas.forEach(function (el) { io.observe(el); });
  } else {
    alzas.forEach(function (el) { el.classList.add("visible"); });
  }

  // --- preguntas frecuentes: una abierta a la vez ---
  document.querySelectorAll(".faq details").forEach(function (d, _, todos) {
    d.addEventListener("toggle", function () {
      if (d.open) todos.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  // --- formulario: arma el mensaje y lo abre en WhatsApp o en el correo del visitante ---
  var forma = document.getElementById("forma");
  if (forma) {
    var error = document.getElementById("f-error");
    var via = "whats";
    forma.querySelectorAll("button[type=submit]").forEach(function (b) {
      b.addEventListener("click", function () { via = b.getAttribute("data-via"); });
    });
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var faltan = [];
      if (!v("f-nombre")) faltan.push(T.su_nombre);
      if (!v("f-msj")) faltan.push(T.su_asunto);
      if (!v("f-tel") && !v("f-correo")) faltan.push(T.su_contacto);
      if (!document.getElementById("f-ok").checked) faltan.push(T.su_aviso);
      if (faltan.length) {
        var lista = faltan.length > 1 ? faltan.slice(0, -1).join(", ") + T.y + faltan[faltan.length - 1] : faltan[0];
        error.textContent = T.para_enviar + lista + ".";
        error.classList.add("visible");
        return;
      }
      error.classList.remove("visible");
      cuentaClic(via === "correo" ? "formulario-correo" : "formulario-whatsapp");
      var cuerpo =
        T.nombre + ": " + v("f-nombre") +
        (v("f-empresa") ? "\n" + T.empresa + ": " + v("f-empresa") : "") +
        (v("f-tel") ? "\n" + T.telefono + ": " + v("f-tel") : "") +
        (v("f-correo") ? "\n" + T.correo + ": " + v("f-correo") : "") +
        "\n\n" + v("f-msj");
      if (via === "correo") {
        window.location.href = "mailto:" + CORREO +
          "?subject=" + encodeURIComponent(T.asunto + (v("f-empresa") || v("f-nombre"))) +
          "&body=" + encodeURIComponent(cuerpo);
      } else {
        window.open(linkWhats(T.saludo + "\n\n" + cuerpo), "_blank", "noopener");
      }
    });
  }

  // --- diagnóstico preventivo: arma el resumen en el dispositivo; no guarda nada ---
  var diag = document.getElementById("diagnostico");
  if (diag) {
    var cajas = [].slice.call(diag.querySelectorAll("input[type=checkbox]"));
    var cuenta = document.getElementById("d-cuenta");
    var resumen = document.getElementById("d-resumen");
    var textoPlano = "";
    var contar = function () { cuenta.textContent = cajas.filter(function (c) { return c.checked; }).length; };
    cajas.forEach(function (c) { c.addEventListener("change", contar); });
    var esc = function (s) { return s.replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); };
    diag.addEventListener("submit", function (e) {
      e.preventDefault();
      var marcadas = cajas.filter(function (c) { return c.checked; });
      var porFrente = {};
      marcadas.forEach(function (c) {
        var f = c.getAttribute("data-frente");
        (porFrente[f] = porFrente[f] || []).push({ t: c.parentNode.querySelector("b").textContent, ley: c.getAttribute("data-ley") });
      });
      var html = "", txt = [];
      Object.keys(porFrente).forEach(function (f) {
        html += "<h3>" + esc(f) + " (" + porFrente[f].length + ")</h3><ul>";
        txt.push("\n" + f.toUpperCase());
        porFrente[f].forEach(function (p) {
          html += "<li>" + esc(p.t) + " <small>· " + esc(p.ley) + "</small></li>";
          txt.push("- " + p.t + " (" + p.ley + ")");
        });
        html += "</ul>";
      });
      document.getElementById("d-titulo").textContent = marcadas.length
        ? marcadas.length + (marcadas.length === 1 ? " punto que conviene revisar" : " puntos que conviene revisar")
        : "No marcó ninguna situación";
      document.getElementById("d-lista").innerHTML = marcadas.length
        ? html
        : "<p class=\"intro\" style=\"margin:0\">Aun así, un diagnóstico confirma que lo que se ve bien también está bien documentado.</p>";
      textoPlano = "Diagnóstico preventivo: " + marcadas.length + " de " + cajas.length + " situaciones marcadas.\n" + txt.join("\n");
      resumen.hidden = false;
      resumen.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "start" });
    });
    var mensaje = function () {
      var n = document.getElementById("d-nombre").value.trim();
      var em = document.getElementById("d-empresa").value.trim();
      return "Hola, quiero agendar un diagnóstico preventivo." +
        (n ? "\nNombre: " + n : "") + (em ? "\nEmpresa: " + em : "") + "\n\n" + textoPlano;
    };
    document.getElementById("d-whats").addEventListener("click", function () {
      cuentaClic("diagnostico-whatsapp");
      window.open(linkWhats(mensaje()), "_blank", "noopener");
    });
    document.getElementById("d-correo").addEventListener("click", function () {
      cuentaClic("diagnostico-correo");
      var em = document.getElementById("d-empresa").value.trim();
      window.location.href = "mailto:" + CORREO + "?subject=" +
        encodeURIComponent("Diagnóstico preventivo" + (em ? " — " + em : "")) + "&body=" + encodeURIComponent(mensaje());
    });
  }

  var anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();
})();

/* Pantalla de la calculadora de finiquito. Todo ocurre en el navegador: no se envía nada. */
(function () {
  "use strict";
  var F = window.Finiquito;
  var forma = document.getElementById("calc");
  if (!forma || !F) return;
  var $ = function (id) { return document.getElementById(id); };
  var mx = F.mx;
  var res = $("resultado"), err = $("calcError");

  function tipo() { return forma.querySelector('input[name="tipo"]:checked').value; }
  function sincroniza() { $("filaVeinte").hidden = tipo() !== "injustificado"; if (tipo() !== "injustificado") $("veinteDias").checked = false; }
  // La casilla del aguinaldo habla siempre del año de la baja.
  function sincronizaAnio() {
    var y = $("baja").value.slice(0, 4);
    $("anioAguinaldo").textContent = y === "2026" || y === "2027" ? "de " + y : "del año de la baja";
  }
  $("baja").addEventListener("change", sincronizaAnio);
  sincronizaAnio();
  forma.addEventListener("change", sincroniza);
  sincroniza();

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  forma.addEventListener("submit", function (ev) {
    ev.preventDefault();
    err.classList.remove("visible");
    var r;
    try {
      r = F.calcular({
        tipo: tipo(),
        fechaIngreso: $("ingreso").value,
        fechaBaja: $("baja").value,
        salario: $("salario").value,
        periodo: $("periodo").value,
        zona: $("zona").value,
        vacTomadas: $("vacTomadas").value,
        sdi: $("sdi").value,
        diasAguinaldo: $("diasAguinaldo").value,
        diasPendientes: $("diasPendientes").value,
        vacAnteriores: $("vacAnteriores").value,
        otras: $("otras").value,
        aguinaldoPagado: $("aguinaldoPagado").checked,
        veinteDias: $("veinteDias").checked,
      });
    } catch (e) {
      err.textContent = e.message;
      err.classList.add("visible");
      res.hidden = true;
      return;
    }
    pinta(r);
  });

  function pinta(r) {
    var a = r.antig;
    var h = '<p class="rotulo">Resultado · ' + esc(r.tipoTexto) + "</p>";
    h += '<p class="calc-datos">Antigüedad: ' + a.anios + " año(s) y " + a.enCurso + " día(s) · Salario diario " + mx(r.cuota) +
      " · Salario integrado " + mx(r.sdi) + (r.sdiEstimado ? " (estimado)" : "") + "</p>";
    h += '<div class="tabla-env tabla-env--ancha"><table class="tabla calc-tabla"><thead><tr><th>Concepto</th><th>Cómo se calculó<small> (factores redondeados; el importe usa todos los decimales)</small></th><th>Importe</th></tr></thead><tbody>';
    r.conceptos.forEach(function (c) {
      h += "<tr><td><b>" + esc(c.concepto) + "</b><small>" + esc(c.fundamento) + "</small></td><td>" + esc(c.detalle) + "</td><td class=\"num\">" + mx(c.importe) + "</td></tr>";
    });
    h += '<tr class="total"><td colspan="2">Total bruto</td><td class="num">' + mx(r.bruto) + "</td></tr>";
    if (r.isr.estimado) {
      var i = r.isr;
      h += '<tr><td colspan="2">ISR a retener (estimado)<small>Arts. 93, 95 y 96 LISR · subsidio para el empleo</small></td><td class="num">−' + mx(i.total) + "</td></tr>";
      h += '<tr class="total total--neto"><td colspan="2">Neto después del ISR (estimado)<small>No descuenta cuotas del IMSS, crédito Infonavit ni pensión alimenticia</small></td><td class="num">' + mx(r.neto) + "</td></tr>";
    } else {
      h += '<tr><td colspan="2">ISR a retener<small>Trabajador de salario mínimo: ver la nota</small></td><td class="num">No se estima</td></tr>';
    }
    h += "</tbody></table></div>";

    if (r.isr.estimado) {
      var x = r.isr;
      h += "<h3>Cómo se estimó el ISR</h3><ul>";
      h += "<li>Exento: aguinaldo " + mx(x.exenciones.aguinaldo) + " (hasta 30 UMA) y prima vacacional " + mx(x.exenciones.primaVac) + " (hasta 15 UMA), por año de calendario, Art. 93 fr. XIV LISR. UMA diaria aplicada: " + mx(x.uma.diaria) + ".</li>";
      h += "<li>Lo gravado del finiquito (vacaciones, salarios devengados, otras percepciones y la parte del aguinaldo y la prima vacacional que pasa de la exención): " + mx(x.base) + ". Se sumó al sueldo del mes de la baja ya pagado en nómina, " + mx(x.pagado) + " (" + x.diasMes + " día(s) de sueldo del mes de la baja, con mes de 30 días" + (x.devengados > 0 ? ", menos los días devengados que se pagan aquí" : "") + "): ingreso del mes " + mx(x.mes) + ".</li>";
      h += "<li>" + (x.subMes > 0 ? "Ni el ingreso del mes ni el sueldo mensual pasan de " + mx(x.tope) + ", así que se resta el subsidio para el empleo por los " + x.diasMes + " día(s) del mes: " + mx(x.subMes) + " (el mensual es de " + mx(x.subsidioMax) + "; decreto del subsidio para el empleo, DOF 1-may-2024, reformado DOF " + x.subsidioDof + ")." : (x.sueldoSobreTope ? "El sueldo mensual" : "El ingreso del mes") + " pasa de " + mx(x.tope) + ": no se resta subsidio para el empleo (decreto del subsidio para el empleo, DOF 1-may-2024, reformado DOF " + x.subsidioDof + ").") + "</li>";
      h += "<li>ISR del mes con la tarifa mensual " + x.anio + (x.subMes > 0 ? ", ya restado el subsidio" : "") + ": " + mx(x.isrMes) + ". Retención estimada del sueldo ya pagado en nómina (la del sueldo mensual, en proporción a los días pagados): " + mx(x.isrSueldo) + ". " + (x.isrSueldo > x.isrMes ? "La retención ya hecha cubre el ISR del mes; el finiquito no agrega retención por este concepto." : "Lo que agrega el finiquito: " + mx(x.isrOrd) + ".") + "</li>";
      if (x.exenciones.separacion > 0 || x.gravSep > 0) {
        h += "<li>Pagos por separación: exento " + mx(x.exenciones.separacion) + " (90 UMA por " + x.exenciones.aniosEx + " año(s) de servicio; la fracción de más de seis meses cuenta como año, Art. 93 fr. XIII LISR)";
        h += x.gravSep > 0 ? "; gravado " + mx(x.gravSep) + ", ISR " + mx(x.isrSep) + ". " + esc(x.metodo) + "</li>" : "; no queda parte gravada.</li>";
      }
      h += "<li>Es una estimación: su contador confirma la retención con la nómina del mes antes de enterarla.</li></ul>";
    }

    if (r.avisos.length) {
      h += "<h3>Antes de pagar, revise</h3><ul>";
      r.avisos.forEach(function (t) { h += "<li>" + esc(t) + "</li>"; });
      h += "</ul>";
    }

    var msg = "Hola, calculé en su página un finiquito por " + r.tipoTexto.charAt(0).toLowerCase() + r.tipoTexto.slice(1) + ": " + a.anios + " año(s) de antigüedad, total bruto " + mx(r.bruto) + ". Quiero que lo revisen antes de pagarlo.";
    h += '<div class="envios calc-acciones"><a class="btn btn--oro" href="https://wa.me/524442164219?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Que el despacho lo revise</a>' +
      '<button class="btn btn--linea" type="button" onclick="window.print()">Imprimir o guardar en PDF</button></div>';
    h += '<p class="aviso-simple">Cálculo orientativo hecho el ' + new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date()) +
      " en elizondosoldevilla.com. No es un convenio ni sustituye la revisión del caso.</p>";

    res.innerHTML = h;
    res.hidden = false;
    res.scrollIntoView({ behavior: "smooth", block: "start" });
  }
})();

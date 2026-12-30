/*
 * Calculadora de finiquito y liquidación — elizondosoldevilla.com
 *
 * Brief (regla del despacho, 2-dic-2026):
 * 1. Dolor: el patrón no sabe cuánto pagar al separar a un trabajador.
 * 2. Qué hace y quién la usa: estima finiquito por renuncia, despido justificado o
 *    despido injustificado, con ISR estimado. La usa el visitante del sitio.
 * 3. Datos: los captura el visitante y no salen de su navegador (semáforo verde).
 * 4. Dónde vive: calculadora-finiquito.html; se dispara a mano.
 * 5. Cómo se nota que falló: las tablas cubren bajas del 1-ene-2026 al 31-ene-2027. Una
 *    fecha fuera de rango no se calcula y lo dice. Cuando el INEGI publique la UMA 2027
 *    (rige desde el 1-feb-2027): agregar su renglón AL PRINCIPIO de UMA (se toma el primero que
 *    cumpla) con subsidioPct 0.1713 y mover BAJA_HASTA a 2027-12-31. La fecha límite también
 *    está escrita en el mensaje de fuera de rango y en calculadora-finiquito.html. Salario mínimo, tarifa y subsidio se revisan cada diciembre.
 *
 * Fuentes cotejadas el 4-dic-2026:
 * - LFT, última reforma DOF 14-05-2026: Arts. 48, 50, 76, 79, 80, 84, 87, 89, 162, 485, 486.
 * - LISR, última reforma DOF 13-11-2026: Arts. 93 frs. XIII y XIV, 95 y 96.
 * - Anexo 8 RMF 2026 (DOF 28-12-2025), apartado B.V: tarifa mensual 2026.
 * - Decreto del subsidio para el empleo, modificación DOF 31-12-2025: 15.02 % de la UMA
 *   mensual (enero 2026: 15.59 % de la UMA de 2025); tope de ingresos $11,492.66.
 * - CPEUM, Tercero transitorio del decreto de desindexación (DOF 27-01-2016): las
 *   exenciones expresadas en salario mínimo se calculan con UMA.
 * - Salario mínimo 2026: DOF 9-12-2025 (CONASAMI). UMA 2026: DOF 9-01-2026 (INEGI).
 *
 * Valores 2027, cotejados en el DOF el 29-dic-2026:
 * - Salario mínimo: DOF 21-12-2026 (CONASAMI, nota 5808309).
 * - Subsidio para el empleo: DOF 28-12-2026, vespertina (nota 5809124): 17.13 % de la UMA
 *   mensual; en enero de 2027, 17.82 % (Segundo transitorio); tope de ingresos $12,699.39.
 * - Anexo 8 RMF 2027 (DOF 29-12-2026, vespertina, nota 5809324), B.V: igual a la de 2026.
 */
(function (root) {
  "use strict";

  var BAJA_DESDE = "2026-01-01";
  var BAJA_HASTA = "2027-01-31";

  var SM = {
    2026: { general: 315.04, zlfn: 440.87 },
    2027: { general: 348.12, zlfn: 462.91 },
  };

  var UMA = [
    { desde: "2027-01-01", diaria: 117.31, mensual: 3566.22, subsidioPct: 0.1782 },
    { desde: "2026-02-01", diaria: 117.31, mensual: 3566.22, subsidioPct: 0.1502 },
    { desde: "2025-02-01", diaria: 113.14, mensual: 3439.46, subsidioPct: 0.1559 },
  ];
  var SUBSIDIO = {
    2026: { tope: 11492.66, dof: "31-dic-2025" },
    2027: { tope: 12699.39, dof: "28-dic-2026" },
  };

  // Anexo 8 RMF 2026 y RMF 2027, B.V, tarifa mensual (Art. 96 LISR): los mismos importes los dos años.
  var TARIFA = [
    [0.01, 0.0, 0.0192],
    [844.6, 16.22, 0.064],
    [7168.52, 420.95, 0.1088],
    [12598.03, 1011.68, 0.16],
    [14644.65, 1339.14, 0.1792],
    [17533.65, 1856.84, 0.2136],
    [35362.84, 5665.16, 0.2352],
    [55736.69, 10457.09, 0.3],
    [106410.51, 25659.23, 0.32],
    [141880.67, 37009.69, 0.34],
    [425642.0, 133488.54, 0.35],
  ];

  function r2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function fecha(s) { var p = String(s).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function dias(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  function masAnios(d, n) {
    var y = d.getFullYear() + n, m = d.getMonth();
    return new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate()));
  }
  function diasAnio(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; }

  // Art. 76 LFT (reforma DOF 27-12-2022).
  function diasVacaciones(anio) {
    if (anio < 1) return 0;
    if (anio <= 5) return 12 + (anio - 1) * 2;
    return 22 + Math.floor((anio - 6) / 5) * 2;
  }

  function isrTarifa(base) {
    if (!(base > 0)) return 0;
    var f = TARIFA[0];
    for (var i = 0; i < TARIFA.length; i++) if (base >= TARIFA[i][0]) f = TARIFA[i];
    return f[1] + (base - f[0]) * f[2];
  }

  function masMeses(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n;
    return new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate()));
  }

  // El día de la baja es día trabajado: la antigüedad corre hasta el final de ese día.
  function antiguedad(ing, baja) {
    var fin = new Date(baja.getFullYear(), baja.getMonth(), baja.getDate() + 1);
    var anios = 0;
    while (masAnios(ing, anios + 1) <= fin) anios++;
    var aniv = masAnios(ing, anios);
    var enCurso = dias(aniv, fin);
    var periodo = dias(aniv, masAnios(ing, anios + 1));
    var y = baja.getFullYear();
    var desde = ing > new Date(y, 0, 1) ? ing : new Date(y, 0, 1);
    return {
      anios: anios,
      exactos: anios + enCurso / periodo,
      enCurso: enCurso,
      periodo: periodo,
      // Art. 93 fr. XIII LISR: la fracción de más de seis meses cuenta como año completo (medida por fechas).
      aniosExencion: anios + (fin > masMeses(aniv, 6) ? 1 : 0),
      diasAguinaldo: dias(desde, baja) + 1,
      baseAguinaldo: diasAnio(y),
    };
  }

  var TIPOS = {
    renuncia: "Renuncia voluntaria",
    justificado: "Despido justificado (rescisión del Art. 47 LFT)",
    injustificado: "Despido injustificado",
  };

  function calcular(e) {
    var tipo = e.tipo;
    if (!TIPOS[tipo]) throw new Error("Elija el tipo de separación.");
    if (!e.fechaIngreso || !e.fechaBaja) throw new Error("Indique la fecha de ingreso y la fecha de baja.");
    var F = /^\d{4}-\d{2}-\d{2}$/;
    if (!F.test(e.fechaIngreso) || !F.test(e.fechaBaja)) throw new Error("Revise las fechas: no se pudieron leer.");
    if (e.fechaBaja < BAJA_DESDE || e.fechaBaja > BAJA_HASTA)
      throw new Error("Por ahora la calculadora solo cubre bajas del 1 de enero de 2026 al 31 de enero de 2027, porque el salario mínimo, la UMA y las reglas del ISR se actualizan cada año y la UMA de 2027 rige a partir del 1 de febrero. Para otra fecha, escríbanos.");
    var ing = fecha(e.fechaIngreso), baja = fecha(e.fechaBaja);
    if (isNaN(ing.getTime()) || isNaN(baja.getTime())) throw new Error("Revise las fechas: no se pudieron leer.");
    if (ing.getFullYear() < 1950) throw new Error("Revise la fecha de ingreso: es anterior a 1950.");
    if (baja < ing) throw new Error("La fecha de baja no puede ser anterior a la de ingreso.");

    var monto = Number(e.salario);
    if (!(monto > 0)) throw new Error("Indique el salario.");
    var cuota = e.periodo === "diario" ? monto : (e.periodo === "semanal" ? monto / 7 : monto / 30); // Art. 89, último párrafo
    var mensual = cuota * 30;
    var zona = e.zona === "zlfn" ? "zlfn" : "general";
    var anioBaja = baja.getFullYear();
    var sm = SM[anioBaja][zona];
    var TOPE_SUBSIDIO = SUBSIDIO[anioBaja].tope;
    // El mínimo mensual oficial (diario × 365 / 12, o × 30.4) dividido entre 30 da más que el mínimo diario: es salario mínimo.
    var minimoMensual = !(e.periodo === "diario" || e.periodo === "semanal") && (Math.abs(monto - sm * 365 / 12) <= 1 || Math.abs(monto - sm * 30.4) <= 1);
    if (minimoMensual) { cuota = sm; mensual = cuota * 30; }
    if (cuota < sm - 0.001)
      throw new Error("El salario diario que resulta de lo capturado (" + mx(r2(cuota)) + ") es menor al salario mínimo de " + anioBaja + " en esa zona (" + mx(sm) + "). El salario mínimo es la cantidad menor que debe recibir en efectivo el trabajador por los servicios prestados en una jornada de trabajo (Art. 90 LFT). Revise el dato; si el trabajador tiene jornada reducida o cobra por hora, esta calculadora no cubre su caso: escríbanos.");

    if (e.vacTomadas === "" || e.vacTomadas === null || e.vacTomadas === undefined || isNaN(Number(e.vacTomadas)))
      throw new Error("Indique cuántos días de vacaciones del último año cumplido ya disfrutó o se le pagaron (cero si ninguno).");

    var a = antiguedad(ing, baja);
    var avisos = [];
    var conceptos = [];
    function add(clave, concepto, detalle, fundamento, importe, tipoIngreso) {
      conceptos.push({ clave: clave, concepto: concepto, detalle: detalle, fundamento: fundamento, importe: r2(importe), tipoIngreso: tipoIngreso });
    }

    if (minimoMensual)
      avisos.push("La cantidad capturada equivale al salario mínimo mensual de " + anioBaja + ", así que se calculó con el salario mínimo diario de " + mx(sm) + ".");

    // Salarios devengados
    var diasPend = Math.max(0, Number(e.diasPendientes) || 0);
    if (baja.getMonth() === 0 && diasPend > baja.getDate() && ing.getFullYear() < anioBaja)
      avisos.push("Capturó más días sin pagar que los transcurridos en enero de " + anioBaja + ". Los de diciembre se pagan con el salario que tenía entonces; aquí todos se calcularon con el salario capturado. Si le subió el sueldo en enero, ajuste la diferencia.");
    if (diasPend > 0) add("salarios", "Salarios devengados no pagados", diasPend + " día(s) × " + mx(cuota), "Arts. 82 y 89 LFT", diasPend * cuota, "salarioDev");

    // Vacaciones
    var vacUltimo = diasVacaciones(a.anios);
    var tomadas = Math.max(0, Number(e.vacTomadas) || 0);
    var pendUltimo = Math.max(0, vacUltimo - tomadas);
    var vacCurso = diasVacaciones(a.anios + 1);
    var proporcionales = vacCurso * a.enCurso / a.periodo;
    var anteriores = Math.max(0, Number(e.vacAnteriores) || 0);
    var totalVac = pendUltimo + proporcionales + anteriores;
    var importeVac = totalVac * cuota;
    if (totalVac > 0) {
      var det = proporcionales.toFixed(2) + " días proporcionales del año en curso (de " + vacCurso + ")";
      if (a.anios >= 1) det += " + " + pendUltimo + " pendientes del último año cumplido (" + vacUltimo + " menos " + tomadas + " disfrutados)";
      if (anteriores) det += " + " + anteriores + " de años anteriores";
      add("vacaciones", "Vacaciones", det + ", × " + mx(cuota), a.anios >= 1 ? "Art. 76 LFT; el proporcional, Art. 79 LFT" : "Arts. 76 y 79 LFT", importeVac, "ordinario");
      add("primaVac", "Prima vacacional (25 %)", "25 % de " + mx(r2(importeVac)), "Art. 80 LFT", importeVac * 0.25, "primaVac");
      avisos.push("La prima vacacional se calculó con el 25 %, que es el mínimo de ley (Art. 80 LFT). Si su contrato da un porcentaje mayor, se paga el del contrato.");
    }
    if (tomadas > vacUltimo && a.anios >= 1)
      avisos.push("Capturó más días disfrutados (" + tomadas + ") que los " + vacUltimo + " que le correspondían en el último año cumplido. El sobrante no se descuenta.");
    if (anteriores > 0)
      avisos.push("Capturó vacaciones de años anteriores. Las vacaciones deben concederse dentro de los seis meses siguientes al cumplimiento del año de servicios (Art. 81 LFT), y la acción para reclamarlas prescribe en un año, contado a partir del día siguiente a la fecha en que la obligación sea exigible (Art. 516 LFT). Consúltelo antes de dejar de pagarlas.");

    // Aguinaldo
    var diasAg = Math.max(15, Number(e.diasAguinaldo) || 15);
    if (e.aguinaldoPagado) {
      avisos.push("Marcó que el aguinaldo de " + anioBaja + " ya se pagó, por eso no aparece en el cálculo.");
    } else {
      add("aguinaldo", "Aguinaldo proporcional", diasAg + " días × " + a.diasAguinaldo + " / " + a.baseAguinaldo + " días trabajados en " + anioBaja + " hasta la baja × " + mx(cuota), "Art. 87 LFT", diasAg * a.diasAguinaldo / a.baseAguinaldo * cuota, "aguinaldo");
    }
    if (baja.getMonth() === 0 && ing.getFullYear() < anioBaja)
      avisos.push("Este cálculo no incluye el aguinaldo de " + (anioBaja - 1) + ". Si todavía se debe, completo o en proporción a lo trabajado ese año (Art. 87 LFT), súmelo al total bruto. El ISR y el neto también cambian, porque la exención del aguinaldo es una sola por año de calendario (Art. 93 fr. XIV LISR).");
    if (Number(e.diasAguinaldo) > 0 && Number(e.diasAguinaldo) < 15)
      avisos.push("El aguinaldo de ley es de cuando menos quince días de salario (Art. 87 LFT). Se calculó con 15.");

    // Salario integrado
    var sdiCapt = Number(e.sdi) || 0;
    if (sdiCapt > 0 && sdiCapt < cuota - 0.001)
      throw new Error("El salario integrado capturado (" + mx(sdiCapt) + ") es menor que el salario diario (" + mx(r2(cuota)) + "). El integrado incluye la cuota diaria más la parte proporcional de las prestaciones (Arts. 84 y 89 LFT). Revise el dato o deje el campo vacío para estimarlo.");
    var factor = (365 + diasAg + diasVacaciones(a.anios + 1) * 0.25) / 365;
    var sdi = sdiCapt > 0 ? sdiCapt : cuota * factor;
    var sdiEstimado = !(sdiCapt > 0);

    // Prima de antigüedad, Art. 162
    var primaAplica = tipo !== "renuncia" || a.anios >= 15;
    if (primaAplica && a.exactos > 0) {
      // Salario que percibía al terminar la relación, no el integrado: 2a./J. 48/2011 (Reg. 162319); II.3o.152 L (Reg. 213603).
      var basePrima = Math.min(Math.max(cuota, sm), 2 * sm);
      var nota = cuota > 2 * sm ? "salario diario topado a dos salarios mínimos (Arts. 162 fr. II y 486 LFT)" : (cuota < sm ? "piso de un salario mínimo (Art. 485 LFT)" : "salario diario al terminar la relación, que no excede el tope de dos salarios mínimos de " + mx(2 * sm));
      add("primaAnt", "Prima de antigüedad", "12 días × " + a.exactos.toFixed(4) + " años × " + mx(basePrima) + ", " + nota, "Art. 162 LFT", 12 * a.exactos * basePrima, "separacion");
      avisos.push("La prima de antigüedad corresponde a los trabajadores de planta (Art. 162 LFT).");
      if (cuota > 2 * sm) avisos.push("La prima de antigüedad se topó con el doble del salario mínimo general. Si el puesto tiene salario mínimo profesional, el tope es el doble de ese mínimo y la prima puede ser mayor.");
      if (tipo === "renuncia") avisos.push("Si dentro del término de un año se retira voluntariamente más del diez por ciento de los trabajadores de la empresa o establecimiento, o de una categoría determinada, el pago de la prima puede diferirse para el año siguiente a quienes excedan ese porcentaje (Art. 162 fr. IV LFT).");
    } else if (tipo === "renuncia") {
      avisos.push("Sin prima de antigüedad: en la renuncia voluntaria solo se paga a partir de quince años de servicios (Art. 162 fr. III LFT). Aquí hay " + a.anios + " año(s) cumplido(s).");
    }

    // Indemnizaciones
    if (tipo === "injustificado") {
      add("tres", "Indemnización de tres meses", "90 días × " + mx(sdi) + " de salario integrado" + (sdiEstimado ? " estimado" : ""), "Arts. 48 y 89 LFT", 90 * sdi, "separacion");
      if (e.veinteDias) {
        add("veinte", "Veinte días por año de servicios", "20 días × " + a.exactos.toFixed(4) + " años × " + mx(sdi), "Art. 50 fr. II LFT", 20 * a.exactos * sdi, "separacion");
        avisos.push("Los veinte días por año proceden cuando el patrón queda eximido de reinstalar (Arts. 49 y 50 LFT) o cuando el trabajador rescinde por causa imputable al patrón (Art. 52 LFT). No se pagan solo por despedir sin causa.");
      }
      avisos.push("No incluye salarios vencidos: si hay juicio y el patrón no comprueba la causa de la rescisión, se pagan desde la fecha del despido hasta por doce meses, y después corren intereses (Art. 48 LFT).");
      avisos.push("El cálculo supone un contrato por tiempo indeterminado. Si fue por tiempo determinado, en lugar de los veinte días por año se aplica el Art. 50 fr. I LFT; los tres meses no cambian (Art. 50 fr. III LFT).");
    }
    if (tipo === "justificado")
      avisos.push("El patrón debe dar al trabajador aviso escrito con la conducta y la fecha en que se cometió, entregado personalmente en el momento del despido o comunicado al Tribunal dentro de los cinco días hábiles siguientes. La falta de aviso, personalmente o por conducto del Tribunal, por sí sola presume que la separación no fue justificada, salvo prueba en contrario (Art. 47 LFT). Si en juicio el patrón no comprueba la causa, se le condena como en un despido injustificado (Art. 48 LFT).");

    var otras = Math.max(0, Number(e.otras) || 0);
    if (otras > 0) add("otras", "Otras percepciones gravadas", "Bonos, comisiones u otras capturadas", "Contrato", otras, "ordinario");

    if (sdiEstimado && tipo === "injustificado")
      avisos.push("El salario integrado se estimó en " + mx(r2(sdi)) + " solo con el aguinaldo capturado y la prima vacacional de ley. Si el trabajador recibe vales, fondo de ahorro, bonos u otras prestaciones, capture el integrado real: la ley obliga a incluirlas (Arts. 84 y 89 LFT).");

    // ---------------- ISR ----------------
    function suma(t) { return conceptos.filter(function (c) { return c.tipoIngreso === t; }).reduce(function (s, c) { return s + c.importe; }, 0); }
    var uma = UMA.filter(function (u) { return e.fechaBaja >= u.desde; })[0];
    var isr = { estimado: false };
    var alMinimo = cuota <= sm + 0.001;

    var ordinario = suma("ordinario") + suma("salarioDev"), aguinaldo = suma("aguinaldo"), primaV = suma("primaVac"), separacion = suma("separacion");
    var exAg = Math.min(aguinaldo, 30 * uma.diaria);
    var exPV = Math.min(primaV, 15 * uma.diaria);
    var aniosEx = a.aniosExencion;
    var exSep = Math.min(separacion, 90 * uma.diaria * aniosEx);
    var gravSep = separacion - exSep;

    if (!alMinimo && (ordinario + aguinaldo + primaV) > 0)
      avisos.push("Para el ISR se tomó como ingreso del mes de la baja el sueldo de ese mes hasta el día de la baja más lo gravado del finiquito, y se restó la retención estimada del sueldo que ya se pagó en nómina. Su contador la ajusta con la nómina real del mes. Las exenciones del aguinaldo y la prima vacacional son por año de calendario: si en " + anioBaja + " ya se le pagó alguna de esas prestaciones, la parte exenta es menor.");
    if (alMinimo) {
      isr = { estimado: false, alMinimo: true };
      avisos.push("El trabajador gana el salario mínimo. El Art. 96 LISR ordena no retener ISR a quien en el mes únicamente percibe un salario mínimo, y el Art. 93 fr. I LISR exenta sus prestaciones distintas del salario, como el aguinaldo y la prima vacacional, cuando no pasan de los mínimos de ley. En el mes de la baja recibe más que su salario, así que puede haber retención por las vacaciones pagadas y por la parte de la indemnización y de la prima de antigüedad que pase de 90 UMA por año de servicio (Art. 93 fr. XIII LISR): la determina su contador. Por eso aquí no se estima.");
    } else {
      // Ingreso del mes de la baja: sueldo hasta ese día + lo gravado del finiquito. El ISR del finiquito es lo que agrega al del mes.
      var base = r2(ordinario + (aguinaldo - exAg) + (primaV - exPV));
      var subMax = uma.mensual * uma.subsidioPct;
      var devengados = suma("salarioDev");
      // Sueldo del mes de la baja hasta ese día (mes de 30 días, Art. 89 LFT); lo ya pagado en nómina es eso menos los devengados.
      var finDeMes = new Date(baja.getFullYear(), baja.getMonth() + 1, 0).getDate() === baja.getDate();
      var diasMes = finDeMes ? 30 : Math.min(30, baja.getDate());
      if (ing.getFullYear() === baja.getFullYear() && ing.getMonth() === baja.getMonth()) diasMes = finDeMes ? Math.max(1, 30 - (ing.getDate() - 1)) : Math.min(30, dias(ing, baja) + 1);
      var pagado = r2(Math.max(0, cuota * diasMes - devengados));
      var mes = pagado + base;
      // Subsidio: solo si ni el ingreso del mes ni el sueldo mensual pasan del tope, y por los días del mes (÷ 30.4), decreto DOF 1-may-2024, Art. Segundo.
      var subMes = (r2(mes) <= TOPE_SUBSIDIO && mensual <= TOPE_SUBSIDIO) ? Math.min(subMax, subMax / 30.4 * diasMes) : 0;
      // Retención estimada de lo ya pagado en nómina: la del sueldo mensual, en proporción a lo pagado.
      var subSueldo = mensual <= TOPE_SUBSIDIO ? subMax : 0;
      var isrSueldo = r2(Math.max(0, isrTarifa(mensual) - subSueldo) * pagado / mensual);
      var isrMes = r2(Math.max(0, isrTarifa(mes) - subMes));
      var isrOrd = r2(Math.max(0, isrMes - isrSueldo));
      var isrSep = 0, tasa = 0, metodo = "";
      if (gravSep > 0) {
        if (separacion < mensual) {
          isrSep = r2(isrTarifa(gravSep));
          metodo = "Los pagos por separación son menores al último sueldo mensual ordinario, así que a su parte gravada se le aplicó la tarifa mensual (Art. 96 LISR).";
        } else {
          tasa = isrTarifa(mensual) / mensual;
          isrSep = r2(gravSep * tasa);
          metodo = "A la parte gravada de la separación se le aplicó la tasa del último sueldo mensual ordinario: " + (tasa * 100).toFixed(2) + " % (Art. 96 LISR).";
        }
      }
      isr = {
        estimado: true,
        uma: uma, anio: anioBaja, subsidioDof: SUBSIDIO[anioBaja].dof,
        exenciones: { aguinaldo: r2(exAg), primaVac: r2(exPV), separacion: r2(exSep), aniosEx: aniosEx },
        base: r2(base), mensual: r2(mensual), pagado: r2(pagado), diasMes: diasMes, devengados: r2(devengados), sueldoSobreTope: mensual > TOPE_SUBSIDIO, mes: r2(mes), tope: TOPE_SUBSIDIO,
        isrTarifaMes: r2(isrTarifa(mes)), isrTarifaSueldo: r2(isrTarifa(mensual)),
        subMes: r2(subMes), subSueldo: r2(subSueldo), subsidioMax: r2(subMax),
        isrMes: r2(isrMes), isrSueldo: r2(isrSueldo), isrOrd: r2(isrOrd),
        gravSep: r2(gravSep), isrSep: r2(isrSep), tasa: tasa, metodo: metodo,
        total: r2(isrOrd + isrSep),
      };
    }

    var bruto = r2(conceptos.reduce(function (s, c) { return s + c.importe; }, 0));
    var neto = isr.estimado ? r2(bruto - isr.total) : null;

    return {
      tipo: tipo, tipoTexto: TIPOS[tipo],
      cuota: r2(cuota), mensual: r2(mensual), sdi: r2(sdi), sdiEstimado: sdiEstimado,
      sm: sm, zona: zona, antig: a, conceptos: conceptos, bruto: bruto, isr: isr, neto: neto, avisos: avisos,
    };
  }

  function mx(n) {
    return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n || 0);
  }

  root.Finiquito = { calcular: calcular, mx: mx, isrTarifa: isrTarifa, diasVacaciones: diasVacaciones, BAJA_DESDE: BAJA_DESDE, BAJA_HASTA: BAJA_HASTA, SM: SM };
})(typeof globalThis !== "undefined" ? globalThis : this);

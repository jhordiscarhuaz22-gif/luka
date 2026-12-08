// Luka · sección Aprende: lecciones de planificación financiera y calculadoras.
// Contenido educativo general para el Perú. Revisado: diciembre de 2026.
(function () {
  let C = null; // contexto que entrega app.js
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NECESIDADES = ["Comida", "Transporte", "Estudio", "Salud", "Servicios"];
  const GUSTOS = ["Bebidas", "Gustos y ocio", "Otros"];
  const FSD = { monto: "S/ 125,100", periodo: "diciembre 2026 – febrero 2027" };

  // ---------- utilidades financieras ----------
  const mensual = tea => Math.pow(1 + tea / 100, 1 / 12) - 1;
  function cuotaMeta(meta, actual, meses, trea) {
    const i = mensual(trea || 0), n = meses;
    if (!i) return Math.max(0, (meta - actual) / n);
    const f = Math.pow(1 + i, n);
    return Math.max(0, (meta - actual * f) * i / (f - 1));
  }
  function valorFuturo(aporte, anios, trea, inicial) {
    const i = mensual(trea || 0), n = Math.round(anios * 12);
    const f = Math.pow(1 + i, n);
    const vf = (inicial || 0) * f + (i ? aporte * (f - 1) / i : aporte * n);
    return { vf, aportado: (inicial || 0) + aporte * n };
  }
  function pagarDeuda(deuda, tea, cuota) {
    const i = mensual(tea);
    if (cuota <= deuda * i + 0.005) return { nunca: true, interesMes: deuda * i };
    let s = deuda, m = 0, int = 0;
    while (s > 0.005 && m < 600) { const it = s * i; int += it; s = s + it - cuota; m++; }
    return { meses: m, intereses: int, total: deuda + int };
  }
  const mesesTxt = m => m < 12 ? `${m} meses` : `${Math.floor(m / 12)} año${m >= 24 ? "s" : ""}${m % 12 ? ` y ${m % 12} mes${m % 12 > 1 ? "es" : ""}` : ""}`;

  // ---------- datos del usuario para personalizar ----------
  function mesActual() { return C.hoy().slice(0, 7); }
  function gastosMes(k) { return C.S.gastos.filter(g => g.fecha.slice(0, 7) === k); }
  function sumar(arr, cats) { return arr.filter(g => !cats || cats.includes(g.categoria)).reduce((s, g) => s + g.monto, 0); }
  function promedioNecesidades() {
    const meses = [...new Set(C.S.gastos.map(g => g.fecha.slice(0, 7)))].filter(k => k < mesActual()).sort().slice(-3);
    if (!meses.length) return sumar(gastosMes(mesActual()), NECESIDADES);
    return meses.reduce((s, k) => s + sumar(gastosMes(k), NECESIDADES), 0) / meses.length;
  }
  function hormiga() { const a = gastosMes(mesActual()).filter(g => g.monto <= 10); return { n: a.length, t: sumar(a) }; }

  // ---------- lecciones ----------
  const L = [
    {
      id: "anotar", mas: "presupuesto", min: 3, tit: "Por qué anotar cada sol",
      sub: "Los gastos hormiga y el primer paso para ordenarte",
      html: () => {
        const h = hormiga();
        return `<p>No puedes mejorar lo que no mides. La mayoría de personas cree saber en qué gasta, pero cuando anota todo durante un mes descubre fugas que no veía.</p>
<p>A esas fugas se les llama <b>gastos hormiga</b>: montos pequeños y frecuentes que, sumados, pesan. Una gaseosa de S/ 3 y un snack de S/ 2 cada día parecen nada, pero son <b>S/ 150 al mes</b> y <b>S/ 1,800 al año</b>.</p>
<div class="box idea"><h3>Tu dato en Luka</h3>${h.n ? `Este mes registraste <b>${h.n}</b> gastos de S/ 10 o menos, que suman <b>${C.fmt(h.t)}</b>.` : "Cuando registres tus gastos aquí verás cuánto suman tus gastos pequeños del mes."}</div>
<h3>Cómo anotar sin que sea un fastidio</h3>
<ul><li>Hazlo en el momento: un audio de 3 segundos al pagar.</li><li>Agrupa: al final del día dicta todo de una sola vez.</li><li>No juzgues todavía: el primer mes es para observar, no para recortar.</li></ul>
<div class="box hoy"><h3>Para hacer hoy</h3>Registra absolutamente todo durante 7 días seguidos, incluidos pasajes y golosinas.</div>`;
      },
      q: { p: "Si gastas S/ 4 diarios en algo pequeño, ¿cuánto suma en un año?", o: ["S/ 480", "S/ 1,460", "S/ 120"], c: 1, e: "S/ 4 × 365 días = S/ 1,460. Por eso los gastos pequeños importan." }
    },
    {
      id: "presupuesto", mas: "presupuesto", min: 4, tit: "Arma tu presupuesto con la regla 50/30/20",
      sub: "Necesidades, gustos y ahorro en tres bolsas",
      html: () => `<p>Un presupuesto es un plan de lo que harás con tu dinero <b>antes</b> de gastarlo. La regla 50/30/20 es una forma sencilla de empezar:</p>
<ul><li><b>50 % para necesidades:</b> comida básica, pasajes, estudios, salud, servicios, alquiler.</li><li><b>30 % para gustos:</b> salidas, ropa que no es urgente, delivery, suscripciones.</li><li><b>20 % para ahorro y deudas:</b> tu fondo de emergencia, metas y adelantos de deuda.</li></ul>
<p>No es una ley. Si eres estudiante y tus ingresos son bajos, quizá tu realidad sea 60/30/10, y está bien: lo importante es que <b>el ahorro tenga un porcentaje fijo</b>, aunque sea pequeño, y que lo separes apenas recibes tu dinero.</p>
<div class="box idea"><h3>Págate primero</h3>Si esperas a ver “qué sobra” a fin de mes, casi nunca sobra. Separa el ahorro el mismo día que cobras.</div>
<p>En Luka, el <b>presupuesto</b> del Resumen te avisa cuánto te queda, y la calculadora 50/30/20 compara la regla con lo que realmente gastaste.</p>
<div class="box hoy"><h3>Para hacer hoy</h3>Escribe tu ingreso mensual en la calculadora 50/30/20 y pon un presupuesto en el Resumen.<br><button class="pri" data-calc="c503020" style="margin-top:10px">Abrir calculadora</button></div>`,
      q: { p: "Con un ingreso de S/ 1,200, ¿cuánto separarías para ahorro según 50/30/20?", o: ["S/ 240", "S/ 360", "S/ 600"], c: 0, e: "El 20 % de S/ 1,200 es S/ 240." }
    },
    {
      id: "pasoapaso", min: 6, tit: "Crea tu presupuesto paso a paso",
      sub: "Seis pasos, con tus datos de Luka",
      html: () => {
        const k = mesActual(), a = gastosMes(k), tot = sumar(a);
        return `<p>Un presupuesto no es una hoja perfecta: es una <b>decisión anticipada</b> sobre tu dinero. Hazlo así, una vez al mes:</p>
<ol>
<li><b>Calcula tu ingreso neto del mes.</b> Lo que de verdad llega a tu bolsillo: sueldo líquido, propinas, cachuelos, propina de tus papás. Si varía, usa el mes más bajo de los últimos tres.</li>
<li><b>Lista tus gastos fijos.</b> Los que se repiten con el mismo monto: alquiler, plan del celular, pensión, cuota de un crédito, suscripciones.</li>
<li><b>Estima tus gastos variables.</b> Comida, pasajes, salidas. Aquí Luka te ayuda: ${tot ? `este mes llevas <b>${C.fmt(tot)}</b> registrados` : "registra un mes completo y tendrás el dato real"}.</li>
<li><b>Decide tu ahorro antes de gastar.</b> Un monto o porcentaje fijo (10 %, 20 %) que separas el día que cobras.</li>
<li><b>Asigna un tope a cada categoría.</b> Por ejemplo: comida S/ 400, transporte S/ 120, gustos S/ 150. La suma de gastos + ahorro debe ser igual a tu ingreso.</li>
<li><b>Revisa y ajusta a fin de mes.</b> Compara lo planeado con lo real (el Resumen de Luka lo hace por ti) y corrige el plan del mes siguiente.</li>
</ol>
<div class="box idea"><h3>Ejemplo: estudiante con S/ 1,200</h3>Fijos: plan del celular S/ 40 + pasajes S/ 150 = S/ 190 · Comida S/ 450 · Estudio S/ 120 · Gustos S/ 200 · <b>Ahorro S/ 240</b>. Total: S/ 1,200.</div>
<div class="box hoy"><h3>Para hacer hoy</h3>Pon tu presupuesto del mes en el Resumen y tu ingreso en la calculadora 50/30/20.<br><button class="pri" data-goto2="res" style="margin-top:10px">Poner mi presupuesto</button></div>`;
      },
      q: { p: "¿Qué debes hacer primero al armar tu presupuesto?", o: ["Comprar lo que necesitas", "Calcular tu ingreso neto del mes", "Pedir un préstamo"], c: 1, e: "Sin saber cuánto entra, no puedes decidir cuánto puede salir." },
      mas: "presupuesto"
    },
    {
      id: "emergencia", mas: "ahorro", min: 4, tit: "Tu fondo de emergencia",
      sub: "El colchón que evita que te endeudes",
      html: () => `<p>Un fondo de emergencia es dinero reservado <b>solo para imprevistos</b>: una enfermedad, quedarte sin trabajo, una reparación urgente. Sin él, cualquier problema termina en la tarjeta de crédito o en un préstamo caro.</p>
<h3>¿Cuánto debería tener?</h3>
<p>La referencia habitual es entre <b>3 y 6 meses de tus gastos esenciales</b>. Si recién empiezas, ponte una primera meta pequeña: <b>un mes</b>. Luego sube poco a poco.</p>
<h3>¿Dónde guardarlo?</h3>
<ul><li>En una cuenta de ahorros <b>separada</b> de la que usas a diario, para no gastarla sin querer.</li><li>Que puedas retirar rápido. No en acciones ni en depósitos que te penalicen si sacas antes.</li><li>En una entidad supervisada por la SBS que sea miembro del <b>Fondo de Seguro de Depósitos (FSD)</b>, que protege tus depósitos hasta <b>${FSD.monto}</b> por persona y por entidad (${FSD.periodo}; el monto se actualiza cada trimestre).</li></ul>
<div class="box hoy"><h3>Para hacer hoy</h3>Calcula tu meta con tus gastos esenciales reales.<br><button class="pri" data-calc="cemerg" style="margin-top:10px">Calcular mi fondo</button></div>`,
      q: { p: "¿Dónde conviene guardar el fondo de emergencia?", o: ["En acciones, porque rinden más", "En una cuenta de ahorros separada y de fácil acceso", "En efectivo dentro de la billetera"], c: 1, e: "Debe estar disponible rápido y protegido; por eso una cuenta de ahorros separada en una entidad supervisada es lo usual." },
      src: [["Fondo de Seguro de Depósitos: cobertura dic. 2026 (El Peruano)", "https://elperuano.pe/noticia/310329-proteccion-para-los-ahorros-sbs-actualiza-a-s-125100-la-cobertura-del-seguro-de-depositos"], ["Superintendencia de Banca, Seguros y AFP", "https://www.sbs.gob.pe"]]
    },
    {
      id: "metas", mas: "ahorro", min: 3, tit: "Metas de ahorro que sí se cumplen",
      sub: "Cómo convertir un deseo en un plan mensual",
      html: () => `<p>“Quiero ahorrar” no es una meta. “Quiero S/ 2,400 para una laptop en diciembre” sí lo es. Una buena meta es <b>específica, medible, realista y con fecha</b>.</p>
<p>Con esos datos el plan sale solo: S/ 2,400 en 12 meses son <b>S/ 200 al mes</b>, o unos <b>S/ 6.60 al día</b>. Dividir la meta en montos pequeños la vuelve alcanzable.</p>
<h3>Trucos que funcionan</h3>
<ul><li><b>Automatiza:</b> programa una transferencia a tu cuenta de ahorro el día que cobras.</li><li><b>Ponle nombre:</b> muchas apps bancarias permiten “alcancías” con nombre. Ver “Laptop” motiva más que ver “Ahorros”.</li><li><b>Usa ingresos extra:</b> gratificaciones, propinas o un cachuelo pueden ir directo a la meta.</li><li><b>Mide tu avance</b> cada mes y celebra cuando llegues a la mitad.</li></ul>
<div class="box hoy"><h3>Para hacer hoy</h3>Define una meta con monto y fecha, y calcula cuánto necesitas al mes.<br><button class="pri" data-calc="cmeta" style="margin-top:10px">Calcular mi meta</button></div>`,
      q: { p: "¿Cuál de estas es una meta bien planteada?", o: ["Ahorrar más este año", "Juntar S/ 900 para mi viaje en junio, guardando S/ 150 al mes", "No gastar en nada"], c: 1, e: "Tiene monto, fecha y un plan mensual." }
    },
    {
      id: "deudas", mas: "deudas", min: 5, tit: "Tarjetas y deudas: TEA, TCEA y el pago mínimo",
      sub: "Lo que de verdad te cuesta un crédito",
      html: () => {
        const a = pagarDeuda(1000, 60, 50), b = pagarDeuda(1000, 60, 150);
        return `<p>Antes de usar una tarjeta o pedir un préstamo, mira dos tasas:</p>
<ul><li><b>TEA (Tasa Efectiva Anual):</b> lo que pagas solo de intereses en un año.</li><li><b>TCEA (Tasa de Costo Efectivo Anual):</b> el costo total del crédito, que suma intereses, comisiones y gastos. Es la que debes usar para comparar entre bancos.</li></ul>
<h3>La trampa del pago mínimo</h3>
<p>Pagar el mínimo evita que caigas en mora, pero la deuda baja muy lento porque casi todo se va en intereses. Mira este ejemplo con una deuda de <b>S/ 1,000</b> y una TEA de <b>60 %</b>, sin nuevas compras:</p>
<div class="r3"><div><span class="small">Pagando S/ 50 al mes</span><b>${a.nunca ? "Nunca" : mesesTxt(a.meses)}</b><span class="small">${a.nunca ? "" : "Intereses: " + C.fmt(a.intereses)}</span></div><div><span class="small">Pagando S/ 150 al mes</span><b>${mesesTxt(b.meses)}</b><span class="small">Intereses: ${C.fmt(b.intereses)}</span></div><div><span class="small">Diferencia</span><b>${C.fmt(a.intereses - b.intereses)}</b><span class="small">que te ahorras</span></div></div>
<h3>Reglas sencillas</h3>
<ul><li>Si usas tarjeta, intenta pagar el <b>total del mes</b> para no pagar intereses.</li><li>No retires efectivo con la tarjeta de crédito: suele ser de lo más caro.</li><li>Si tienes varias deudas, paga primero la de <b>TCEA más alta</b>, sin dejar de pagar el mínimo de las demás.</li><li>Las cuotas “sin intereses” solo lo son si pagas a tiempo cada mes.</li></ul>
<div class="box hoy"><h3>Para hacer hoy</h3>Revisa tu último estado de cuenta, busca la TCEA y calcula cuánto te tomaría pagar tu deuda.<br><button class="pri" data-calc="cdeuda" style="margin-top:10px">Calcular mi deuda</button></div>`;
      },
      q: { p: "Para comparar créditos de distintos bancos, ¿qué tasa debes mirar?", o: ["La TEA", "La TCEA", "La tasa de la publicidad"], c: 1, e: "La TCEA incluye intereses, comisiones y gastos, así que refleja el costo total." },
      src: [["Superintendencia de Banca, Seguros y AFP", "https://www.sbs.gob.pe"]]
    },
    {
      id: "invertir", mas: "invertir", min: 5, tit: "Ahorrar e invertir en el Perú",
      sub: "Inflación, TREA, riesgo y el interés compuesto",
      html: () => {
        const a = valorFuturo(100, 10, 0), b = valorFuturo(100, 10, 6);
        return `<p>Guardar dinero bajo el colchón tiene un costo escondido: la <b>inflación</b>. Si los precios suben y tu dinero no crece, cada año puedes comprar menos. El BCRP tiene como meta que la inflación esté entre <b>1 % y 3 %</b> al año.</p>
<h3>Ahorrar no es lo mismo que invertir</h3>
<ul><li><b>Ahorro</b> (cuentas de ahorro, depósitos a plazo): bajo riesgo, dinero disponible, rendimiento moderado. Compara por <b>TREA</b> (Tasa de Rendimiento Efectivo Anual), que ya descuenta comisiones.</li><li><b>Inversión</b> (fondos mutuos, acciones en la Bolsa de Valores de Lima): puede rendir más, pero <b>su valor sube y baja</b> y puedes perder. Es para plazos largos y dinero que no necesitarás pronto.</li></ul>
<p>Antes de invertir, ten tu fondo de emergencia y pregúntate tres cosas: ¿cuánto riesgo aguanto?, ¿en cuánto tiempo necesito el dinero? y ¿puedo retirarlo cuando quiera?</p>
<h3>La magia del interés compuesto</h3>
<p>Si guardas <b>S/ 100 al mes durante 10 años</b>:</p>
<div class="r3"><div><span class="small">Sin rendimiento</span><b>${C.fmt(a.vf)}</b></div><div><span class="small">Rindiendo 6 % al año</span><b>${C.fmt(b.vf)}</b></div><div><span class="small">Ganancia por intereses</span><b>${C.fmt(b.vf - b.aportado)}</b></div></div>
<p class="small">Ejemplo ilustrativo con una tasa constante; los rendimientos reales varían y no están garantizados.</p>
<div class="box idea"><h3>Señal de alerta</h3>Nadie puede garantizarte rendimientos altos sin riesgo. Si te prometen ganar 5 % al mes “seguro”, desconfía y revisa la lección de estafas.</div>
<div class="box hoy"><h3>Para hacer hoy</h3>Compara la TREA de tu cuenta actual con la de otras entidades supervisadas por la SBS.<br><button class="pri" data-calc="cinteres" style="margin-top:10px">Simular interés compuesto</button></div>`;
      },
      q: { p: "¿Qué indicador usas para comparar cuentas de ahorro?", o: ["TCEA", "TREA", "El logo del banco"], c: 1, e: "La TREA muestra el rendimiento efectivo anual ya considerando comisiones." },
      src: [["Banco Central de Reserva del Perú", "https://www.bcrp.gob.pe"], ["Superintendencia del Mercado de Valores", "https://www.smv.gob.pe"], ["Superintendencia de Banca, Seguros y AFP", "https://www.sbs.gob.pe"]]
    },
    {
      id: "estafas", mas: "estafas", min: 4, tit: "Cuida tu plata de estafas",
      sub: "Yape, links falsos y negocios “demasiado buenos”",
      html: () => `<p>Las estafas cambian de forma, pero casi siempre buscan lo mismo: que entregues tus claves o que transfieras dinero con prisa.</p>
<h3>Reglas de oro</h3>
<ul><li><b>Nunca compartas</b> tus claves, el código que te llega por SMS ni la clave dinámica, aunque te digan que llaman del banco o de Yape. El banco no te los pide.</li><li><b>No entres a links</b> que llegan por SMS, WhatsApp o correo para “desbloquear tu cuenta”. Entra siempre desde la app oficial.</li><li><b>Desconfía de la prisa:</b> “tienes 10 minutos” o “se perderá tu premio” es una técnica de presión.</li><li><b>Verifica antes de pagar</b> a vendedores de redes sociales: busca referencias y no adelantes todo el monto.</li><li>Si te ofrecen <b>rendimientos altos garantizados</b> o ganar por traer a más personas, puede ser una pirámide. Verifica que la empresa esté autorizada por la SBS o la SMV.</li></ul>
<div class="box idea"><h3>Si ya caíste</h3>Llama de inmediato a tu banco para bloquear tarjetas y cuentas, cambia tus claves y denuncia el hecho en la comisaría o ante la Policía Nacional.</div>
<div class="box hoy"><h3>Para hacer hoy</h3>Activa las notificaciones de cada movimiento en la app de tu banco y revisa que tu Yape tenga un límite diario razonable.</div>`,
      q: { p: "Te llaman “del banco” y te piden el código que te llegó por SMS. ¿Qué haces?", o: ["Se lo doy si sabe mi nombre", "Cuelgo y llamo yo al número oficial del banco", "Le doy solo la mitad del código"], c: 1, e: "El banco nunca te pide ese código. Corta y comunícate por los canales oficiales." },
      src: [["Superintendencia de Banca, Seguros y AFP", "https://www.sbs.gob.pe"], ["Superintendencia del Mercado de Valores", "https://www.smv.gob.pe"]]
    },
    {
      id: "rutina", min: 3, tit: "Tu plan del mes en 15 minutos",
      sub: "Una rutina mensual para no perder el control",
      html: () => `<p>Planificar no es hacer un Excel perfecto: es sentarte <b>15 minutos una vez al mes</b>. Esta rutina funciona con Luka:</p>
<ol><li><b>Revisa el Resumen</b> del mes que terminó: total, categoría más alta y gasto por día.</li><li><b>Compara con tu presupuesto:</b> ¿te pasaste? ¿en qué?</li><li><b>Elige un solo ajuste</b> para el próximo mes. Por ejemplo, “delivery solo los sábados”. Un cambio pequeño que cumples vale más que diez que abandonas.</li><li><b>Separa tu ahorro</b> apenas cobres y súmalo a tu meta.</li><li><b>Fija el presupuesto</b> del nuevo mes y descarga tu estado de cuenta en PDF para tu archivo.</li></ol>
<div class="box hoy"><h3>Para hacer hoy</h3>Agenda en tu calendario un recordatorio el primer día de cada mes: “15 minutos con Luka”.<br><button class="pri" data-goto2="res" style="margin-top:10px">Ir al resumen</button></div>`,
      q: { p: "¿Cuántos ajustes conviene elegir cada mes?", o: ["Uno, que realmente cumplas", "Diez, para avanzar rápido", "Ninguno"], c: 0, e: "Un cambio pequeño y sostenido funciona mejor que muchos que se abandonan." }
    }
  ];


  // ---------- biblioteca: libros, videos, cursos y guías ----------
  const YT = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
  const BIB = {
    oficial: { t: "Cursos y guías gratuitas (Perú)", items: [
      ["Curso virtual “Cómo elaborar tu presupuesto” · SBS", "https://www.sbs.gob.pe/educacion-financiera/Recursos-digitales/campus-virtual", "Curso gratuito de unos 25 minutos con constancia al aprobarlo.", ["presupuesto"]],
      ["Guía “Domina tus finanzas” · SBS (PDF)", "https://www.sbs.gob.pe/portals/3/educacion-financiera-pdf/GUIA_DOMINA_TUS_FINANZAS.pdf", "Ahorro, crédito y presupuesto familiar explicados paso a paso.", ["presupuesto", "ahorro", "deudas"]],
      ["Finanzas para Ti · SBS", "https://www.sbs.gob.pe/educacion-financiera/finanzas-para-ti", "Programa gratuito de educación financiera para jóvenes y adultos.", ["presupuesto", "ahorro"]],
      ["Material educativo de la SBS", "https://www.sbs.gob.pe/material-de-educacion-financiera", "Cartillas, historietas y videos cortos sobre ahorro, seguros y jubilación.", ["ahorro", "estafas"]],
      ["Portal de Educación Financiera · SBS", "https://www.sbs.gob.pe/educacion-financiera", "Puerta de entrada a todos los programas y recursos de la SBS.", ["invertir", "deudas"]],
      ["EducaMEF · Ministerio de Economía y Finanzas", "https://www.gob.pe/institucion/mef/campa%C3%B1as/142897-educamef", "Campaña del MEF para tomar decisiones económicas informadas.", ["presupuesto"]]
    ]},
    videos: { t: "Videos", items: [
      ["Cuatro métodos para hacer tu presupuesto · Vanguard (4 min, en español)", "https://ownyourfuture.vanguard.com/content/es/learn/financial-planning/identify-your-personal-budgeting-style.html", "Compara métodos de presupuesto y te ayuda a elegir el tuyo.", ["presupuesto"]],
      ["Cómo hacer tu presupuesto personal en 4 pasos · CaixaBank", "https://www.caixabank.es/particular/cultura-financiera/como-hacer-tu-presupuesto-personal-en-4-pasos.html", "Video corto: ingresos, gastos, equilibrio y control.", ["presupuesto"]],
      ["Buscar en YouTube: cómo hacer un presupuesto personal", YT("cómo hacer un presupuesto personal paso a paso"), "Videos tutoriales en español para armar tu primer presupuesto.", ["presupuesto"]],
      ["Buscar en YouTube: regla 50/30/20 explicada", YT("regla 50 30 20 explicada"), "Ejemplos de cómo repartir tu ingreso en tres bolsas.", ["presupuesto"]],
      ["Buscar en YouTube: fondo de emergencia", YT("fondo de emergencia cuánto ahorrar"), "Cuánto guardar y dónde, con ejemplos.", ["ahorro"]],
      ["Buscar en YouTube: TCEA y tarjetas de crédito en Perú", YT("TCEA tarjeta de crédito Perú explicación"), "Cómo leer el costo real de un crédito.", ["deudas"]],
      ["Buscar en YouTube: interés compuesto explicado", YT("interés compuesto explicado fácil"), "El efecto de dejar crecer tu dinero con el tiempo.", ["invertir"]]
    ]},
    libros: { t: "Libros recomendados", items: [
      ["La psicología del dinero · Morgan Housel", null, "Por qué nuestras decisiones con el dinero dependen más del comportamiento que de las fórmulas. Ideal para empezar.", ["presupuesto", "invertir"]],
      ["El hombre más rico de Babilonia · George S. Clason", null, "Clásico corto en forma de fábulas: “págate primero” y vivir con menos de lo que ganas.", ["ahorro"]],
      ["Pequeño cerdo capitalista · Sofía Macías", null, "Finanzas personales para jóvenes latinoamericanos, con humor y ejemplos cotidianos.", ["presupuesto", "deudas"]],
      ["Tu dinero o tu vida · Vicki Robin y Joe Dominguez", null, "Un método para relacionar tus gastos con las horas de vida que te cuestan.", ["presupuesto"]],
      ["Finanzas personales para Dummies · Eric Tyson", null, "Manual práctico y completo: presupuesto, deudas, seguros e inversión.", ["deudas", "invertir"]],
      ["Padre rico, padre pobre · Robert Kiyosaki", null, "Muy popular para motivarse con la idea de activos y pasivos; léelo con espíritu crítico, no como guía de inversión.", ["invertir"]],
      ["El inversor inteligente · Benjamin Graham", null, "El clásico de la inversión prudente a largo plazo. Más avanzado: para cuando ya tengas tu fondo de emergencia.", ["invertir"]]
    ]},
    guias: { t: "Artículos y guías", items: [
      ["Guía práctica para elaborar un presupuesto paso a paso · Economipedia", "https://economipedia.com/guia/guia-practica-como-elaborar-un-presupuesto-paso-a-paso", "Registro de ingresos y gastos, trucos y cómo interpretar tu presupuesto.", ["presupuesto"]],
      ["Relación de entidades autorizadas · SBS", "https://www.sbs.gob.pe/educacion-financiera", "Verifica que una entidad esté autorizada antes de depositar tu dinero.", ["estafas"]],
      ["Superintendencia del Mercado de Valores (SMV)", "https://www.smv.gob.pe", "Información para inversionistas y alertas sobre empresas no autorizadas.", ["invertir", "estafas"]]
    ]}
  };
  function itemHTML(it) {
    const [t, u, d] = it;
    return `<div class="bi">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>` : `<b>📖 ${esc(t)}</b>`}<span class="small">${esc(d)}</span></div>`;
  }
  function biblioteca() {
    return Object.values(BIB).map(g => `<h3>${esc(g.t)}</h3><div class="bl">${g.items.map(itemHTML).join("")}</div>`).join("") +
      `<p class="small">Los enlaces llevan a sitios externos. Las búsquedas de YouTube muestran videos de distintos autores: prefiere los de entidades oficiales y desconfía de quien promete ganancias rápidas.</p>`;
  }
  function paraSaberMas(tag) {
    const its = Object.values(BIB).flatMap(g => g.items).filter(i => i[3].includes(tag)).slice(0, 4);
    return its.length ? `<div class="box lib"><h3>Para saber más</h3><div class="bl">${its.map(itemHTML).join("")}</div></div>` : "";
  }

  // ---------- calculadoras ----------
  const CALC = [
    {
      id: "c503020", tit: "Regla 50/30/20 con tus gastos reales",
      form: () => `<div class="fr"><label>Ingreso mensual (S/)<input id="k_ing" type="number" min="0" inputmode="decimal" value="${esc(C.S.aprende.ingreso || "")}" placeholder="Ej. 1500"></label></div><div id="k_res"></div>`,
      calc: () => {
        const ing = parseFloat($("k_ing").value) || 0; C.S.aprende.ingreso = ing || ""; C.guardar();
        if (!ing) { $("k_res").innerHTML = `<div class="res small">Escribe tu ingreso para ver cuánto te corresponde en cada bolsa.</div>`; return; }
        const a = gastosMes(mesActual()), nec = sumar(a, NECESIDADES), gus = sumar(a, GUSTOS), aho = ing - nec - gus;
        const row = (n, meta, real, extra) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${n}</b><span class="small" style="white-space:nowrap">${C.fmt(real)} de ${C.fmt(meta)}</span></div><div class="meter"><i style="width:${Math.min(100, meta ? real / meta * 100 : 0).toFixed(0)}%;${real > meta && extra !== "aho" ? "background:#e8736b" : ""}"></i></div></div>`;
        $("k_res").innerHTML = `<div class="res"><div class="r3"><div><span class="small">Necesidades 50 %</span><b>${C.fmt(ing * .5)}</b></div><div><span class="small">Gustos 30 %</span><b>${C.fmt(ing * .3)}</b></div><div><span class="small">Ahorro 20 %</span><b>${C.fmt(ing * .2)}</b></div></div>
${row("Necesidades", ing * .5, nec)}${row("Gustos", ing * .3, gus)}${row("Ahorro posible", ing * .2, Math.max(0, aho), "aho")}
<p class="small" style="margin:12px 0 0">Con lo registrado este mes. Necesidades: comida, transporte, estudio, salud y servicios. Gustos: bebidas, gustos y ocio, otros. ${aho < 0 ? "<b>Este mes tus gastos superan tu ingreso.</b>" : aho < ing * .2 ? "Te falta para llegar al 20 % de ahorro: revisa tus gustos." : "¡Vas bien con tu ahorro!"}</p></div>`;
      }
    },
    {
      id: "cemerg", tit: "Fondo de emergencia",
      form: () => { const p = Math.round(promedioNecesidades()); return `<div class="fr"><label>Gastos esenciales al mes (S/)<input id="e_g" type="number" min="0" inputmode="decimal" value="${p || ""}" placeholder="Ej. 900"></label><label>Meses de respaldo<input id="e_m" type="number" min="1" max="12" value="${esc(C.S.aprende.emeses || 3)}"></label><label>Ya tengo ahorrado (S/)<input id="e_a" type="number" min="0" inputmode="decimal" value="${esc(C.S.aprende.eact || "")}" placeholder="0"></label><label>Puedo guardar al mes (S/)<input id="e_c" type="number" min="0" inputmode="decimal" value="${esc(C.S.aprende.ecuota || "")}" placeholder="Ej. 100"></label></div><p class="small">${p ? "Gastos esenciales sugeridos a partir de lo que registraste en Luka." : ""}</p><div id="e_res"></div>`; },
      calc: () => {
        const g = +$("e_g").value || 0, m = +$("e_m").value || 3, a = +$("e_a").value || 0, c = +$("e_c").value || 0;
        Object.assign(C.S.aprende, { emeses: m, eact: a || "", ecuota: c || "" }); C.guardar();
        if (!g) { $("e_res").innerHTML = ""; return; }
        const meta = g * m, falta = Math.max(0, meta - a), t = c ? Math.ceil(falta / c) : null;
        $("e_res").innerHTML = `<div class="res"><span class="small">Tu meta</span><div class="big">${C.fmt(meta)}</div><div class="meter"><i style="width:${Math.min(100, a / meta * 100).toFixed(0)}%"></i></div><p class="small" style="margin:8px 0 0">${falta ? `Te faltan ${C.fmt(falta)}. ${t ? `Guardando ${C.fmt(c)} al mes llegas en ${mesesTxt(t)}.` : "Indica cuánto puedes guardar al mes."}` : "¡Ya tienes tu fondo completo!"}</p></div>`;
      }
    },
    {
      id: "cmeta", tit: "¿Cuánto ahorrar para mi meta?",
      form: () => `<div class="fr"><label>Meta (S/)<input id="m_m" type="number" min="0" inputmode="decimal" placeholder="Ej. 2400"></label><label>Plazo (meses)<input id="m_n" type="number" min="1" value="12"></label><label>Ya tengo (S/)<input id="m_a" type="number" min="0" inputmode="decimal" placeholder="0"></label><label>TREA de tu cuenta (%)<input id="m_t" type="number" min="0" step="0.1" inputmode="decimal" placeholder="Ej. 3"></label></div><div id="m_res"></div>`,
      calc: () => {
        const m = +$("m_m").value || 0, n = Math.max(1, +$("m_n").value || 1), a = +$("m_a").value || 0, t = +$("m_t").value || 0;
        if (!m) { $("m_res").innerHTML = ""; return; }
        const c = cuotaMeta(m, a, n, t);
        $("m_res").innerHTML = `<div class="res"><span class="small">Necesitas guardar</span><div class="big">${C.fmt(c)} al mes</div><p class="small" style="margin:6px 0 0">Equivale a unos ${C.fmt(c / 30)} al día durante ${mesesTxt(n)}${t ? `, considerando una TREA de ${t} %` : ""}.</p></div>`;
      }
    },
    {
      id: "cinteres", tit: "Interés compuesto",
      form: () => `<div class="fr"><label>Aporte mensual (S/)<input id="i_a" type="number" min="0" inputmode="decimal" value="100"></label><label>Años<input id="i_n" type="number" min="1" max="50" value="10"></label><label>Rendimiento anual (%)<input id="i_t" type="number" min="0" step="0.1" inputmode="decimal" value="5"></label><label>Monto inicial (S/)<input id="i_i" type="number" min="0" inputmode="decimal" value="0"></label></div><div id="i_res"></div>`,
      calc: () => {
        const r = valorFuturo(+$("i_a").value || 0, +$("i_n").value || 0, +$("i_t").value || 0, +$("i_i").value || 0);
        $("i_res").innerHTML = `<div class="res"><span class="small">Tendrías aproximadamente</span><div class="big">${C.fmt(r.vf)}</div><div class="r3"><div><span class="small">Tú aportas</span><b>${C.fmt(r.aportado)}</b></div><div><span class="small">Intereses</span><b>${C.fmt(r.vf - r.aportado)}</b></div><div><span class="small">Intereses / total</span><b>${r.vf ? ((r.vf - r.aportado) / r.vf * 100).toFixed(0) : 0} %</b></div></div><p class="small" style="margin:8px 0 0">Simulación con tasa constante. Los rendimientos reales varían y no están garantizados.</p></div>`;
      }
    },
    {
      id: "cdeuda", tit: "¿Cuánto me cuesta mi deuda?",
      form: () => `<div class="fr"><label>Deuda actual (S/)<input id="d_d" type="number" min="0" inputmode="decimal" placeholder="Ej. 1000"></label><label>TEA o TCEA (%)<input id="d_t" type="number" min="0" step="0.1" inputmode="decimal" placeholder="Ej. 60"></label><label>Pago mensual (S/)<input id="d_c" type="number" min="0" inputmode="decimal" placeholder="Ej. 100"></label></div><div id="d_res"></div>`,
      calc: () => {
        const d = +$("d_d").value || 0, t = +$("d_t").value || 0, c = +$("d_c").value || 0;
        if (!d || !c) { $("d_res").innerHTML = ""; return; }
        const r = pagarDeuda(d, t, c);
        $("d_res").innerHTML = r.nunca ? `<div class="res"><div class="big" style="color:var(--acc)">Nunca terminarías</div><p class="small" style="margin:6px 0 0">Solo de intereses se generan unos ${C.fmt(r.interesMes)} al mes. Necesitas pagar más que eso para que la deuda baje.</p></div>`
          : `<div class="res"><span class="small">Terminarías de pagar en</span><div class="big">${mesesTxt(r.meses)}</div><div class="r3"><div><span class="small">Pagarías en total</span><b>${C.fmt(r.total)}</b></div><div><span class="small">Solo intereses</span><b>${C.fmt(r.intereses)}</b></div><div><span class="small">Con S/ ${Math.round(c * 1.5)} al mes</span><b>${mesesTxt(pagarDeuda(d, t, c * 1.5).meses)}</b></div></div><p class="small" style="margin:8px 0 0">Supone que no haces nuevas compras y la tasa no cambia. Es una estimación.</p></div>`;
      }
    }
  ];

  // ---------- interfaz ----------
  function progreso() { const h = (C.S.aprende.hechas || []).filter(id => L.some(l => l.id === id)).length; return { h, t: L.length }; }
  function render() {
    if (!C || !$("lecs")) return;
    C.S.aprende = C.S.aprende || {};
    const hechas = new Set(C.S.aprende.hechas || []), p = progreso();
    $("ringC").setAttribute("stroke-dasharray", `${(p.h / p.t * 239).toFixed(1)} 239`); $("ringC").style.opacity = p.h ? 1 : 0;
    $("ringT").textContent = `${p.h}/${p.t}`;
    $("apTxt").textContent = p.h === p.t ? "¡Completaste todas las lecciones! Repásalas cuando quieras." : p.h ? `Vas ${p.h} de ${p.t} lecciones. ¡Sigue así!` : "Lecciones cortas de planificación, con ejemplos peruanos y calculadoras.";
    $("lecs").innerHTML = L.map((l, i) => `<button class="les${hechas.has(l.id) ? " ok" : ""}" data-l="${l.id}"><span class="n">${hechas.has(l.id) ? "✓" : i + 1}</span><span><strong>${esc(l.tit)}</strong><span class="small">${esc(l.sub)} · ${l.min} min</span></span><span aria-hidden="true">›</span></button>`).join("");
    if ($("bib") && !$("bib").dataset.ok) { $("bib").innerHTML = biblioteca(); $("bib").dataset.ok = "1"; }
    if (!$("calcs").dataset.ok) {
      $("calcs").innerHTML = CALC.map(c => `<div class="calc" id="${c.id}"><h3>${esc(c.tit)}</h3>${c.form()}</div>`).join("");
      $("calcs").dataset.ok = "1";
      CALC.forEach(c => { $(c.id).addEventListener("input", c.calc); c.calc(); });
    } else CALC[0].calc();
  }
  function abrir(id) {
    const i = L.findIndex(l => l.id === id); if (i < 0) return; const l = L[i];
    const hechas = new Set(C.S.aprende.hechas || []);
    $("rMeta").textContent = `Lección ${i + 1} de ${L.length} · ${l.min} min`;
    $("rIn").innerHTML = `<h1 id="rTit">${esc(l.tit)}</h1><p class="small">${esc(l.sub)}</p>${l.html()}${l.mas ? paraSaberMas(l.mas) : ""}
<div class="box" style="background:var(--soft)"><h3>Pon a prueba lo aprendido</h3><p style="margin:0">${esc(l.q.p)}</p><div class="qz">${l.q.o.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join("")}</div><p class="small" id="qzE" hidden></p></div>
<button class="pri" id="rOk" style="width:100%;margin-top:8px">${hechas.has(l.id) ? "Lección completada ✓" : "Lo aprendí ✓"}</button>
${L[i + 1] ? `<button id="rNext" style="width:100%;margin-top:8px">Siguiente: ${esc(L[i + 1].tit)}</button>` : ""}
${l.src ? `<div class="src">Fuentes: ${l.src.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(" · ")}<br>Información general revisada en diciembre de 2026.</div>` : `<div class="src">Contenido educativo general; no es asesoría financiera personalizada.</div>`}`;
    $("rIn").querySelectorAll(".qz button").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k; $("rIn").querySelectorAll(".qz button").forEach(x => { x.disabled = true; if (+x.dataset.k === l.q.c) x.classList.add("ok"); });
      if (k !== l.q.c) b.classList.add("no"); $("qzE").hidden = false; $("qzE").textContent = (k === l.q.c ? "¡Correcto! " : "No exactamente. ") + l.q.e;
    }));
    $("rOk").addEventListener("click", () => { const s = new Set(C.S.aprende.hechas || []); s.add(l.id); C.S.aprende.hechas = [...s]; C.guardar(); $("rOk").textContent = "Lección completada ✓"; render(); C.toast("¡Lección completada!"); });
    if ($("rNext")) $("rNext").addEventListener("click", () => abrir(L[i + 1].id));
    $("rIn").querySelectorAll("[data-calc]").forEach(b => b.addEventListener("click", () => irCalc(b.dataset.calc)));
    $("rIn").querySelectorAll("[data-goto2]").forEach(b => b.addEventListener("click", () => { cerrar(); C.ver(b.dataset.goto2); }));
    $("reader").classList.add("on"); $("reader").querySelector(".rbody").scrollTop = 0;
  }
  function cerrar() { $("reader").classList.remove("on"); }
  function tab(t) { document.querySelectorAll(".tabs2 button").forEach(b => b.classList.toggle("on", b.dataset.t === t)); $("lecs").hidden = t !== "lec"; $("calcs").hidden = t !== "cal"; if ($("bib")) $("bib").hidden = t !== "bib"; }
  function irCalc(id) { cerrar(); C.ver("apr"); tab("cal"); setTimeout(() => { const el = $(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }

  function init(ctx) {
    C = ctx; C.S.aprende = C.S.aprende || {};
    $("lecs").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (b) abrir(b.dataset.l); });
    document.querySelectorAll(".tabs2 button").forEach(b => b.addEventListener("click", () => tab(b.dataset.t)));
    $("rBack").addEventListener("click", cerrar);
    document.addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });
    render();
  }
  window.LukaAprende = { init, render, _t: { cuotaMeta, valorFuturo, pagarDeuda } };
})();

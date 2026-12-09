// Bolsillo: convierte frases habladas o escritas en gastos.
(function (root) {
  // Categorías (el orden de KW importa: lo más específico primero)
  const CATS = [
    ["Comida", "#ffb98a"], ["Bebidas", "#86d7f0"], ["Transporte", "#a9c3ff"], ["Estudio", "#cdb8ff"],
    ["Mascotas", "#e3c29b"], ["Salud", "#8fe3b5"], ["Hogar", "#b9dc8c"], ["Servicios", "#ffe08a"],
    ["Ropa y cuidado", "#f3b0e3"], ["Gustos y ocio", "#ffa8c8"], ["Regalos", "#ffc9a8"],
    ["Deudas y pagos", "#ff9d9d"], ["Otros", "#cfd4d8"]
  ];
  const KW = [
    ["Mascotas", /perr|gat[oai]|mascota|cachorr|veterin|croqueta|dog ?chow|ricocan|mimaskot|arena para|pulgas|antipulga|pet ?shop/i],
    ["Deudas y pagos", /tarjeta de cr[eé]dito|pago de (la )?tarjeta|cuota|pr[eé]stamo|deuda|cr[eé]dito|pr[eé]stamo|letra|financiamiento/i],
    ["Transporte", /pasaj|bus\b|buses|combi|micro\b|taxi|uber|indrive|didi|cabify|metro\b|tren|corredor|metropolitano|gasolina|mototaxi|colectivo|movilidad|peaje|cochera|estacionamiento|grifo/i],
    ["Estudio", /impresi|imprimi|copia|fotocopia|libro|cuaderno|[uú]tiles|curso|anillad|lapicero|lapiz|lápiz|universidad|matr[ií]cula|separata|tesis|folder|engrapa|plastific|escane|pensi[oó]n|promoci[oó]n|graduaci|inscripci[oó]n al curso|diploma|bachiller/i],
    ["Salud", /farmacia|pastilla|medic|doctor|consulta|botica|inkafarma|mifarma|vitamina|dentista|cl[ií]nica|an[aá]lisis|lentes|[oó]ptica|terapia/i],
    ["Hogar", /alquiler|cuarto|departamento|limpieza|detergente|lej[ií]a|escoba|papel higi[eé]nico|foco|mueble|cocina|olla|s[aá]banas|ferreter|promart|sodimac|maestro|plaza vea casa|gas\b|bal[oó]n de gas/i],
    ["Servicios", /recarga|celular|internet|\bluz\b|agua potable|recibo|plan\b|suscripci|netflix|spotify|disney|youtube premium|lavander|cable|tel[eé]fono|icloud|google one/i],
    ["Ropa y cuidado", /ropa|zapatill|zapato|polo|casaca|pantal[oó]n|jean|camisa|vestido|medias|corte de pelo|peluquer|barber|shampoo|champ[uú]|jab[oó]n|desodorante|crema|perfume|maquillaje|u[nñ]as|cepillo de dientes|pasta dental/i],
    ["Regalos", /regalo|cumplea[nñ]os|propina para|para mi mam|para mi pap|para mi herman|ofrenda|donaci[oó]n|colecta|chancha/i],
    ["Bebidas", /bebida|gaseosa|agua\b|aguita|jugo|caf[eé]|cerveza|chela|chicha|\bt[eé]\b|inca ?kola|coca|refresco|emoliente|frugos|energizante|volt/i],
    ["Comida", /almuer|comida|comer|men[uú]|desayun|cena|lonche|pollo|pan\b|snack|galleta|fruta|mercado|chifa|hamburg|pizza|salchipapa|ceviche|antojo|golosina|caramelo|chupete|gomita|chocolate|sangu|empanada|tamal|choclo|keke|queque|arroz|carne|huevo|leche|verdura|abarrotes/i],
    ["Gustos y ocio", /cine|juego|salida|fiesta|helado|discoteca|tono|concierto|entrada|gusto|bar\b|karaoke|viaje|paseo|carrera|evento|partido|playstation|steam/i]
  ];
  const UNI = { cero:0, un:1, uno:1, una:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10, once:11, doce:12, trece:13, catorce:14, quince:15, dieciseis:16, "dieciséis":16, diecisiete:17, dieciocho:18, diecinueve:19, veinte:20, veintiuno:21, veintiun:21, veintidos:22, "veintidós":22, veintitres:23, "veintitrés":23, veinticuatro:24, veinticinco:25, veintiseis:26, "veintiséis":26, veintisiete:27, veintiocho:28, veintinueve:29 };
  const DEC = { treinta:30, cuarenta:40, cincuenta:50, sesenta:60, setenta:70, ochenta:80, noventa:90 };
  const CEN = { cien:100, ciento:100, doscientos:200, trescientos:300, cuatrocientos:400, quinientos:500 };
  const MEDIO = /\b(y medio|y media)\b/;

  // Palabras numéricas -> dígitos ("treinta y cinco" -> 35, "uno cincuenta" se maneja aparte)
  function palabrasANumeros(t) {
    const toks = t.split(/(\s+)/);
    const out = [];
    let i = 0;
    const isNumWord = w => w in UNI || w in DEC || w in CEN || w === "mil";
    while (i < toks.length) {
      const w = toks[i].toLowerCase();
      if (isNumWord(w) && !(w === "un" || w === "una")) {
        let total = 0, cur = 0, j = i, last = i;
        while (j < toks.length) {
          const x = toks[j].toLowerCase();
          if (/^\s+$/.test(toks[j])) { j++; continue; }
          if (x in CEN) cur += CEN[x];
          else if (x in DEC) { if (cur % 100 !== 0) break; cur += DEC[x]; }
          else if (x in UNI) { if (cur % 10 !== 0 || (cur % 100 >= 1 && cur % 100 < 30 && cur % 100 !== 0)) break; cur += UNI[x]; }
          else if (x === "mil") { total += (cur || 1) * 1000; cur = 0; }
          else if (x === "y" && j + 2 < toks.length && (toks[j + 2].toLowerCase() in UNI) && last === j - 2 && (toks[last].toLowerCase() in DEC)) { j++; continue; }
          else break;
          last = j; j++;
        }
        out.push(String(total + cur));
        i = last + 1;
      } else { out.push(toks[i]); i++; }
    }
    return out.join("");
  }

  function normalizar(t) {
    let s = " " + String(t || "").toLowerCase().replace(/ /g, " ") + " ";
    s = s.replace(/s\/\.?\s*/g, " ").replace(/\$/g, " ");
    s = s.replace(/(\d)\s*,\s*(\d{1,2})(?!\d)/g, "$1.$2");      // 1,50 -> 1.50
    s = s.replace(/(\d{1,3})\s*:\s*(\d{2})(?!\d)/g, "$1.$2");   // el dictado escribe "5:50" -> 5.50
    s = s.replace(/(\d+)\s*(?:soles|sol|lucas|luca)\s+(\d{2})(?!\d)(?!\s*(?:soles|sol))/g, "$1.$2"); // "5 soles 50" -> 5.50
    s = palabrasANumeros(s);
    s = s.replace(/\bun sol\b/g, "1 sol").replace(/\buna? (?=(sol|soles)\b)/g, "1 ");
    s = s.replace(/(\d+)\s*(soles|sol|lucas|luca)?\s+con\s+(\d{1,2})\s*(c[eé]ntimos?)?/g, (m, a, _s, b) => a + "." + (b.length === 1 ? b + "0" : b));
    s = s.replace(/(\d+)\s*(soles|sol|lucas|luca)?\s+y medio\b/g, "$1.50");
    s = s.replace(/(\d+)\s*(soles|sol|lucas|luca)?\s+(\d{2})\s*c[eé]ntimos?/g, "$1.$3");
    s = s.replace(/(^|\s)(\d{1,2})\s*c[eé]ntimos?/g, (m, p, c) => p + "0." + (c.length === 1 ? "0" + c : c));
    s = s.replace(/\b(\d{1,2}) (50|20|30|40|60|70|80|90|10)\b(?!\s*(soles|sol))/g, (m, a, b, off, str) => {
      // "uno cincuenta" -> 1.50 solo si no parecen dos gastos separados por categoría
      return a + "." + b;
    });
    return s.replace(/\s+/g, " ").trim();
  }

  const STOP = /(?<![\p{L}\d])(hemos|he|hoy|gastado|gast[eé]|gastamos|pagu[eé]|pagamos|compr[eé]|en|de|del|por|el|la|los|las|un|una|unos|unas|soles|sol|lucas|luca|d[oó]lares?|mi|me|y|tambi[eé]n|luego|despu[eé]s|ademas|además|aparte|otro|otra|con|para|al|a|registra|anota|pon)(?![\p{L}])/giu;
  // Palabras de relleno que se quitan solo al inicio o al final ("gasté en", "de", "soles"...); las del medio se respetan: "pollo para el perro"
  const RELLENO = /^(hoy|ayer|anteayer|hemos|he|ha|hemos gastado|gastado|gast[eé]|gastamos|gaste|pagu[eé]|pagamos|compr[eé]|compramos|gasto|gastos|en|de|del|por|el|la|los|las|un|una|unos|unas|soles|sol|lucas|luca|d[oó]lares?|mi|me|y|e|tambi[eé]n|luego|despu[eé]s|adem[aá]s|aparte|otro|otra|con|al|a|registra|anota|pon|c[eé]ntimos?|s\/)$/iu;
  function limpiar(d) {
    let w = d.replace(/[.,;:¿?¡!"“”]/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    while (w.length && RELLENO.test(w[0])) w.shift();
    while (w.length && (RELLENO.test(w[w.length - 1]) || /^(para|el|la|de)$/i.test(w[w.length - 1]))) w.pop();
    return w.join(" ");
  }
  function categoria(txt) { for (const [c, r] of KW) if (r.test(txt)) return c; return null; }
  function capital(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

  function fechaRel(t, hoy) {
    const d = new Date(hoy + "T12:00:00");
    if (/\banteayer\b/.test(t)) d.setDate(d.getDate() - 2);
    else if (/\bayer\b/.test(t)) d.setDate(d.getDate() - 1);
    const p = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  // Topes razonables por gasto: si el dictado junta "cinco cincuenta" como "550", se corrige a 5.50
  const TOPE = { "Comida": 150, "Bebidas": 60, "Transporte": 80, "Estudio": 120, "Mascotas": 150, "Salud": 200, "Hogar": 250, "Servicios": 250, "Ropa y cuidado": 200, "Gustos y ocio": 250, "Regalos": 200, "Deudas y pagos": 500, "Otros": 150 };
  function corregirVoz(g, token, despuesTxt) {
    if (!/^\d{3,4}$/.test(token) || /^\s*(soles|sol|lucas|luca)\b/.test(despuesTxt)) return g;
    const v = +token, partido = Math.floor(v / 100) + (v % 100) / 100, tope = TOPE[g.categoria] || 150;
    if (v > tope && partido <= tope && partido >= 0.1) return { ...g, monto: Math.round(partido * 100) / 100, ajuste: v };
    return g;
  }
  function interpretar(texto, hoy, opts) {
    const voz = !!(opts && opts.voz);
    const s = normalizar(texto);
    const fecha = fechaRel(s, hoy);
    const sinFecha = s.replace(/\b(anteayer|ayer|hoy)\b/g, " ");
    const re = /\d+(?:\.\d{1,2})?/g;
    const nums = [];
    let m;
    while ((m = re.exec(sinFecha))) nums.push({ v: parseFloat(m[0]), i: m.index, f: m.index + m[0].length });
    const res = [];
    let usadoDespues = false; // el texto tras el número anterior ya se usó como descripción
    nums.forEach((n, k) => {
      const ultimo = k + 1 >= nums.length;
      let antes = usadoDespues ? "" : sinFecha.slice(k ? nums[k - 1].f : 0, n.i).split(/[,;]/).pop();
      const despues = sinFecha.slice(n.f, ultimo ? sinFecha.length : nums[k + 1].i).split(/[,;]/)[0];
      usadoDespues = false;
      if (!(n.v > 0)) return;
      const ca = categoria(antes), cd = categoria(despues);
      const la = limpiar(antes), ld = limpiar(despues);
      let desc, cat;
      if (ca) { desc = la; cat = ca; }
      else if (cd) { desc = ld; cat = cd; usadoDespues = true; }
      else if (la) { desc = la; cat = "Otros"; }
      else { desc = ld; cat = "Otros"; usadoDespues = !!ld; }
      let g = { monto: Math.round(n.v * 100) / 100, categoria: cat, descripcion: capital(desc) || cat, fecha };
      if (voz) g = corregirVoz(g, sinFecha.slice(n.i, n.f), sinFecha.slice(n.f));
      res.push(g);
    });
    return res;
  }

  // ---------- Boletas / facturas / capturas de Yape-Plin (texto ya leído por OCR) ----------
  const TIENDAS = [
    ["Mascotas", /veterinari|pet ?shop|mimaskot|superpet|agrovet/i],
    ["Hogar", /promart|sodimac|maestro|casa ?&? ?ideas|ferreter/i],
    ["Ropa y cuidado", /saga|ripley|oechsle|h&m|zara|adidas|nike|bata|platanitos|barber/i],
    ["Comida", /poll?er[ií]a|pollo|brasa|kfc|bembos|pardos|norky|roky|popeyes|mcdonald|burger|papa john|pizza hut|chifa|polleri|restaurant|cevicher|panader|tottus|plaza ?vea|wong|vivanda|makro|mass\b|tambo|oxxo|minimarket|bodega|market/i],
    ["Salud", /inkafarma|mifarma|boticas?|farmacia|cl[ií]nica/i],
    ["Estudio", /librer[ií]a|tai loy|copias|fotocopi|impresiones|universidad|univ\.|admisi[oó]n|matr[ií]cula|pensi[oó]n|colegio|instituto|unac|upc|usmp|pucp/i],
    ["Transporte", /primax|repsol|petroper[uú]|pecsa|grifo|uber|cabify|indrive|didi|metropolitano|atu\b/i],
    ["Gustos y ocio", /cineplanet|cinemark|cin[eé]polis|steam|teleticket|joinnus/i],
    ["Servicios", /claro|movistar|entel|bitel|enel|luz del sur|sedapal|calidda|netflix|spotify/i]
  ];
  const MONTO = /(?:s\/\.?|s\s?\/|pen)?\s*(\d{1,5}(?:[.,]\d{3})*[.,]\d{2})(?!\d)/gi;
  const aNum = s => { s = s.replace(/[.,](?=\d{3}(?:[.,]|$))/g, ""); return parseFloat(s.replace(",", ".")); };
  function leerBoleta(texto, hoy) {
    const t = String(texto || "").replace(/\r/g, "");
    const lineas = t.split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const montosDe = l => { const r = []; let m; MONTO.lastIndex = 0; while ((m = MONTO.exec(l))) r.push(aNum(m[1])); return r.filter(x => x > 0 && x < 100000); };
    let total = null, conf = "baja";
    // 1) Yape / Plin
    const y = t.match(/(yapeaste|plineaste|enviaste|pagaste|transferiste)[^\d]{0,20}(\d{1,5}(?:[.,]\d{1,2})?)/i);
    if (y) { total = aNum(y[2].includes(",") || y[2].includes(".") ? y[2] : y[2] + ".00"); conf = "alta"; }
    // 2) líneas de total (de más a menos fiable)
    const pats = [/total\s*a\s*pagar|importe\s*total|monto\s*total|total\s*venta|total\s*pagado|neto\s*a\s*pagar/i, /(^|[^a-z])total(?!\s*(gravad|op\b|exoner|inafect|descuent|items?|art))/i];
    for (const p of pats) {
      if (total != null) break;
      for (let i = lineas.length - 1; i >= 0; i--) {
        const l = lineas[i];
        if (!p.test(l) || /sub\s*-?\s*total|igv|gravad|descuento|vuelto|cambio|recibido|efectivo/i.test(l)) continue;
        let ms = montosDe(l); if (!ms.length && lineas[i + 1]) ms = montosDe(lineas[i + 1]);
        if (ms.length) { total = ms[ms.length - 1]; conf = "alta"; break; }
      }
    }
    // 3) el monto más grande del documento (sin vuelto / efectivo recibido)
    if (total == null) {
      const todos = lineas.filter(l => !/vuelto|cambio|recibido|efectivo|ruc|dni|tel/i.test(l)).flatMap(montosDe);
      if (todos.length) { total = Math.max(...todos); conf = "media"; }
    }
    // fecha
    let fecha = hoy;
    const f1 = t.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(20\d{2}|\d{2})(?!\d)/);
    const f2 = t.match(/(20\d{2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/);
    const p2 = n => String(n).padStart(2, "0");
    let cand = null;
    if (f2) cand = f2[1] + "-" + p2(f2[2]) + "-" + p2(f2[3]);
    else if (f1) cand = (f1[3].length === 2 ? "20" + f1[3] : f1[3]) + "-" + p2(f1[2]) + "-" + p2(f1[1]);
    if (cand && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(cand) && cand <= hoy && cand >= String(+hoy.slice(0, 4) - 1) + hoy.slice(4)) fecha = cand;
    // comercio: primera línea con letras que no sea un dato fiscal
    let comercio = "";
    for (const l of lineas.slice(0, 8)) {
      if (/archivo|appdata|users|c:\/|\.pdf|ruc|boleta|factura|electr[oó]nica|r\.?u\.?c|direcci|av\.|jr\.|calle|tel[eé]f|www|http|@|^\W*$|\d{6,}/i.test(l)) continue;
      const limpio = l.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9&.' -]/g, "").trim();
      if ((limpio.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) || []).length >= 3) { comercio = limpio.slice(0, 40); break; }
    }
    let yapeDesc = null;
    if (y) { const i = lineas.findIndex(l => /\d/.test(l) && l.includes(y[2])); const nom = lineas.slice(i + 1).find(l => /^[A-Za-zÁÉÍÓÚÑáéíóúñ .]{4,40}$/.test(l) && !/yape|plin|dic|ene|feb|operaci/i.test(l)); yapeDesc = nom ? "Yape a " + nom : "Pago por Yape/Plin"; }
    // categoría por tienda o por palabras del detalle
    let cat = null;
    for (const [c, r] of TIENDAS) if (r.test(t)) { cat = c; break; }
    if (!cat) cat = categoria(t) || "Otros";
    const cap = s => s ? s.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase()) : s;
    return { monto: total != null ? Math.round(total * 100) / 100 : null, fecha, categoria: cat, descripcion: yapeDesc || cap(comercio) || "Compra con boleta", confianza: total == null ? "nula" : conf };
  }

  const api = { CATS, interpretar, normalizar, categoria, leerBoleta };
  if (typeof module !== "undefined") module.exports = api; else root.BolsilloParser = api;
})(this);

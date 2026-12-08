# Luka · Tus gastos al toque 🇵🇪

App web instalable (PWA), peruana y gratuita, para registrar y entender tus gastos.

- **Por audio**, como en WhatsApp: mantén presionado el micrófono y di "menú 12, pasaje 2, bebidas 3". Suelta para registrar; desliza arriba para grabar sin manos; a la izquierda para cancelar.
- **Por foto** de boleta, factura o captura de Yape/Plin: se lee en el mismo celular (Tesseract.js), sin API y sin enviar la imagen.
- **Resumen** mensual con presupuesto, categorías, gasto por día, estado de cuenta en PDF y CSV para Excel.
- **Aprende**: 8 lecciones de planificación financiera con ejemplos peruanos, mini-quiz y 5 calculadoras (50/30/20, fondo de emergencia, meta de ahorro, interés compuesto y costo de una deuda).
- **Privacidad**: los datos de cada persona se guardan solo en su celular. Incluye Términos y condiciones y Política de privacidad (Ley N.º 29733).

## Archivos
`index.html` (interfaz) · `app.js` (lógica) · `parser.js` (interpreta frases y boletas) · `aprende.js` (lecciones y calculadoras) · `terminos.html`, `privacidad.html`, `legal.css` · `manifest.json`, `sw.js`, íconos.

## Publicar
Sitio estático, sin compilación. En Vercel: Add New → Project → importar el repo → Framework "Other" → Deploy.

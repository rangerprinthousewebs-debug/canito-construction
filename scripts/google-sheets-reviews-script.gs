/**
 * Google Apps Script — Canito Construction LLC Reviews Backend
 * Funciona en CUALQUIER cuenta de Google desde una hoja en blanco.
 *
 * SETUP (2 minutos):
 * 1. Crea una hoja de cálculo nueva en blanco en Google Sheets (sheets.new) en la cuenta deseada.
 * 2. Menú: Extensiones -> Apps Script.
 * 3. Borra el código de ejemplo, pega TODO este archivo y guarda (Ctrl + S).
 * 4. Arriba en la barra, selecciona la función "setupSheet" y haz clic en "Ejecutar" (autoriza permisos).
 *    Esto crea automáticamente las columnas, colores, anchos y el menú desplegable de Estado.
 * 5. Haz clic en: Implementar -> Nueva implementación -> Tipo: "Aplicación web".
 *    - Ejecutar como: "Yo"
 *    - Quién tiene acceso: "Cualquier persona"
 * 6. Copia la URL terminada en `/exec` y pégala en Vercel como `GOOGLE_SHEETS_REVIEWS_URL`.
 */

const SHEET_NAME = "Reviews";
const OWNER_EMAIL = "info@canitoconstruction.com"; // Correo donde llegan alertas de reseñas y quejas privadas (1-3★)
const SHARED_SECRET = ""; // Opcional: debe coincidir con REVIEWS_SHARED_SECRET en Vercel

/**
 * Ejecuta esta función UNA SOLA VEZ desde Apps Script para formatear tu hoja en blanco automáticamente.
 */
function setupSheet() {
  const sheet = getOrCreateSheet();

  // Encabezado negro y dorado con fila 1 fija
  const headerRange = sheet.getRange("A1:K1");
  headerRange
    .setFontWeight("bold")
    .setBackground("#0B0B0B")
    .setFontColor("#D4AF37")
    .setHorizontalAlignment("center")
    .setWrap(true);
  sheet.setFrozenRows(1);

  // Anchos cómodos de columnas
  sheet.setColumnWidth(1, 150); // ID
  sheet.setColumnWidth(2, 170); // Fecha
  sheet.setColumnWidth(3, 160); // Nombre
  sheet.setColumnWidth(4, 140); // Ciudad
  sheet.setColumnWidth(5, 180); // Servicio
  sheet.setColumnWidth(6, 90);  // Estrellas
  sheet.setColumnWidth(7, 380); // Comentario
  sheet.setColumnWidth(8, 100); // Tipo
  sheet.setColumnWidth(9, 120); // Estado
  sheet.setColumnWidth(10, 180); // Contacto Privado
  sheet.setColumnWidth(11, 80);  // Idioma

  // Menú desplegable en la columna Estado (I2:I1000)
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["pending", "approved", "rejected", "private"], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange("I2:I1000").setDataValidation(rule);

  // Colores automáticos según el estado (verde=approved, amarillo=pending, rojo=private/rejected)
  const statusRange = sheet.getRange("I2:I1000");
  const rules = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo("approved")
      .setBackground("#DCFCE7")
      .setFontColor("#166534")
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo("pending")
      .setBackground("#FEF9C3")
      .setFontColor("#854D0E")
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo("private")
      .setBackground("#FEE2E2")
      .setFontColor("#991B1B")
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo("rejected")
      .setBackground("#F3F4F6")
      .setFontColor("#4B5563")
      .setRanges([statusRange])
      .build(),
  ];
  sheet.setConditionalFormatRules(rules);

  Logger.log("Hoja 'Reviews' configurada con éxito.");
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "ID",
      "Fecha",
      "Nombre",
      "Ciudad",
      "Servicio",
      "Estrellas",
      "Comentario",
      "Tipo",
      "Estado",
      "Contacto Privado",
      "Idioma",
    ]);
    sheet.getRange("A1:K1").setFontWeight("bold");
  }
  return sheet;
}

function doGet(e) {
  try {
    const sheet = getOrCreateSheet();
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse({ ok: true, reviews: [] });
    }

    const reviews = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const rating = Number(row[5] || 0);
      const gate = String(row[7] || "").toLowerCase().trim();
      const status = String(row[8] || "").toLowerCase().trim();

      // Solo publicar reseñas explícitamente aprobadas y con 4-5 estrellas
      if (status === "approved" && gate === "public" && rating >= 4) {
        reviews.push({
          id: String(row[0] || "sheet-" + i),
          createdAt: String(row[1] || ""),
          name: String(row[2] || ""),
          city: String(row[3] || ""),
          service: String(row[4] || ""),
          rating: rating,
          comment: String(row[6] || ""),
          locale: String(row[10] || "en"),
        });
      }
    }

    // Más recientes primero
    reviews.reverse();
    return jsonResponse({ ok: true, reviews: reviews });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err), reviews: [] });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");

    if (SHARED_SECRET && payload.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const sheet = getOrCreateSheet();
    const rating = Number(payload.rating || 5);
    const gate = rating >= 4 ? "public" : "private";
    const status = gate === "private" ? "private" : String(payload.status || "pending");

    sheet.appendRow([
      String(payload.id || "rev-" + new Date().getTime()),
      String(payload.createdAt || new Date().toISOString()),
      String(payload.name || ""),
      String(payload.city || ""),
      String(payload.service || ""),
      rating,
      String(payload.comment || ""),
      gate,
      status,
      String(payload.contact || ""),
      String(payload.locale || "en"),
    ]);

    // Alerta automática por correo al dueño
    if (OWNER_EMAIL) {
      try {
        const subject =
          gate === "private"
            ? "[URGENTE - Feedback Privado " + rating + "★] " + payload.name
            : "[Nueva Reseña " + rating + "★ - Pendiente de Aprobación] " + payload.name;

        const body =
          "Cliente: " + payload.name + "\n" +
          "Ciudad: " + payload.city + "\n" +
          "Servicio: " + payload.service + "\n" +
          "Calificación: " + rating + " / 5 estrellas\n" +
          "Tipo: " + (gate === "private" ? "FEEDBACK PRIVADO (NO se muestra en la web)" : "RESEÑA PÚBLICA (Estado: " + status + ")") + "\n" +
          (payload.contact ? "Contacto del cliente: " + payload.contact + "\n" : "") +
          "\nComentario:\n" + payload.comment + "\n\n" +
          "Para aprobar una reseña pública, abre tu Google Sheet y cambia la columna 'Estado' de 'pending' a 'approved'.\n" +
          "Hoja: " + SpreadsheetApp.getActiveSpreadsheet().getUrl();

        MailApp.sendEmail(OWNER_EMAIL, subject, body);
      } catch (mailErr) {}
    }

    return jsonResponse({ ok: true, gate: gate, status: status });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

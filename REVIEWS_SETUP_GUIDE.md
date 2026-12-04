# Sistema de Reseñas Web + QR (Canito Construction LLC)

## ¿Qué quedó implementado?

1. **Página dedicada para pedir reseñas:**
   - Inglés: `https://www.canitoconstruction.com/en/review`
   - Español: `https://www.canitoconstruction.com/es/review`
   - Atajo corto: `https://www.canitoconstruction.com/review` (redirige a `/en/review`)
2. **Filtro Inteligente (Smart Review Gate):**
   - **4 o 5 estrellas:** Se guarda como reseña pública (`pending` por defecto, o `approved` si activas `REVIEWS_AUTO_APPROVE=true`).
   - **1 a 3 estrellas:** Se activa el modo de **Línea Directa con el Dueño**. El mensaje se guarda como `private` en la hoja y envía alerta por correo al dueño, **nunca se publica en la web**.
3. **Sección de Testimonios en vivo:**
   - Muestra el promedio real de estrellas, botón **"Dejar una Reseña"** con modal rápido y todas las reseñas con estado `approved` en tu Google Sheet.
4. **Kit QR imprimible y mensajes de WhatsApp/SMS:**
   - Página oculta para el equipo (no indexada en Google):
     - `/es/review-kit` o `/en/review-kit`
   - Permite descargar el **QR en PNG de alta resolución**, imprimir la tarjeta en negro y dorado, o copiar/abrir el mensaje listo en WhatsApp.

---

## Cómo conectar Google Sheets en 2 minutos (costo $0/mes)

Ya creamos la hoja lista en tu Google Drive:
- **Hoja de cálculo:** https://docs.google.com/spreadsheets/d/1RqL2ldEXSuYa0IIBmpp3nhGCBAwALzZeC2zDnyuptEg/edit

### Pasos:
1. Abre la hoja de cálculo en Google Sheets.
2. En el menú superior ve a **Extensiones → Apps Script**.
3. Borra el código de ejemplo y pega el contenido completo del archivo `scripts/google-sheets-reviews-script.gs`.
4. (Opcional) Cambia `OWNER_EMAIL` si deseas recibir las alertas en otro correo.
5. Haz clic en **Implementar → Nueva implementación**:
   - Tipo: **Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Autoriza los permisos de Google y copia la URL terminada en `/exec`.
7. En **Vercel → Settings → Environment Variables** (y en `.env.local` si pruebas en local), agrega:
   ```env
   GOOGLE_SHEETS_REVIEWS_URL=https://script.google.com/macros/s/TU_ID_AQUI/exec
   REVIEWS_AUTO_APPROVE=false
   ```
8. Haz redeploy en Vercel.

## Cómo aprobar reseñas desde el celular
1. Cuando un cliente deje una reseña de 4 o 5 estrellas, aparecerá una fila nueva en la hoja con `Estado = pending`.
2. Abre la app de **Google Sheets** en tu celular, toca la celda de la columna **Estado** y cámbiala a **`approved`** desde el menú desplegable.
3. En menos de 60 segundos la reseña aparecerá automáticamente en `canitoconstruction.com`.

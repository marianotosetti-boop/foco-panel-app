# Guía de Empaquetado para Google Play Store (TWA + PWABuilder)

Esta PWA (**Mi Panel FocoFinanciero**) está preparada para convertirse en una app Android nativa mediante **Trusted Web Activity (TWA)** usando **PWABuilder** (`https://www.pwabuilder.com`).

## 1. Requisitos previos de despliegue web
1. Publica el build de `foco-panel-app` bajo HTTPS (por ejemplo en Cloudflare Pages o Netlify, p. ej. `https://app.focofinancieromx.com` o `https://panel.focofinanciero.com`).
2. Verifica que `manifest.json` y `sw.js` respondan con HTTP 200 y sin redirecciones rotas.
   > Nota para Google Play / PWABuilder: Aunque la PWA incluye iconos SVG (`192x192`, `512x512` y `maskable`), PWABuilder genera automáticamente los PNG/mipmaps Android al empaquetar el `.aab`, o puedes añadir PNGs de 192x192 y 512x512 antes de subir a producción si lo prefieres.

## 2. Parámetros recomendados en PWABuilder
- **Package ID**: `com.focofinanciero.panel` (reemplázalo en `PACKAGE_NAME`)
- **App name**: `Mi Panel FocoFinanciero`
- **Short name**: `FocoPanel`
- **Start URL**: `/`
- **Display mode**: `standalone`
- **Orientation**: `portrait`
- **Theme color / Status bar color**: `#0B1528`
- **Background / Splash color**: `#0B1528`
- **Fallback logic**: Service Worker (`sw.js`) con modo offline completo (`localStorage`).

## 3. Configurar Digital Asset Links (`assetlinks.json`)
Para que la app Android abra sin barra de navegador (modo pantalla completa TWA):
1. Descarga el paquete Android (`.zip`) desde PWABuilder incluyendo el `signing.keystore` y el archivo `assetlinks.json` generado, o sube tu `.aab` a Google Play Console y copia el **Certificado de firma de la aplicación (SHA-256)** desde *Configuración > Integridad de la app > Firma de aplicaciones*.
2. Edita `public/.well-known/assetlinks.json`:
   - Reemplaza `PACKAGE_NAME` por tu ID real (ej. `com.focofinanciero.panel`).
   - Reemplaza `SHA256_FINGERPRINT` por la huella SHA-256 en formato `AA:BB:CC:...` de Google Play Console.
3. Vuelve a desplegar la web para que `https://TU_DOMINIO/.well-known/assetlinks.json` devuelva `Content-Type: application/json`.

## 4. Subida a Google Play Console
1. Sube el archivo `.aab` generado por PWABuilder en **Producción** o **Prueba cerrada**.
2. En **Seguridad de los datos (Data Safety)**: declara que **no se recopilan ni comparten datos de usuario en servidores** (toda la información financiera vive exclusivamente en el `localStorage` del dispositivo).
3. En **Modo Marca Blanca B2B**: los asesores pueden distribuir su enlace `?brand=<base64>` para abrir su versión personalizada en navegador o instalarla como acceso directo PWA.

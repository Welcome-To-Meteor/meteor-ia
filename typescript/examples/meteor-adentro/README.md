# Meteor adentro — app de referencia

La app mínima de la guía [Meteor adentro](https://developers.meteor.com.co/guias/meteor-adentro.html):
tu plataforma crea la cuenta de un comercio, conecta su WhatsApp, recibe el webhook firmado y le
muestra su bandeja dentro de tu página. Un servidor Node sin dependencias además del SDK, y una
página en HTML y JavaScript sin bundler.

| Archivo | Qué hace |
|---|---|
| `servidor.ts` | Las rutas de tu backend: crear la cuenta, la sesión de conexión, el webhook y la sesión de bandeja. |
| `registrar-webhook.ts` | Registra una vez el endpoint de `channel.line.connected` y `channel.line.failed`. |
| `public/index.html`, `public/app.js` | La página: `connectWhatsapp()` y el anfitrión `postMessage` de la bandeja. |

Es una referencia, no un producto: guarda el estado en memoria y sus rutas `/api` solo se protegen
con `DEMO_TOKEN`, si lo defines. En tu plataforma van detrás de tu login, y el estado, en tu base de
datos. **No la dejes expuesta con comercios reales.**

## Antes de empezar

- Una **API key de partner viva** de un Tech Partner aprobado, con `workspaces:provision`,
  `channels:connect` e `inbox:embed`. Una key `met_test_` no sirve.
- Tu partner **vinculado a una cuenta Met tuya**, y una key de workspace de esa cuenta con
  `webhooks:manage`, para recibir los avisos de las líneas.
- Un **origen https público** para la app (tu dominio o un túnel como `cloudflared` o `ngrok`),
  registrado en los orígenes permitidos de tu partner. Pídeselo a tu contacto en Meteor.

## Variables de entorno

| Variable | Obligatoria | Qué es |
|---|---|---|
| `MET_PARTNER_KEY` | sí | Tu key de partner. Solo la usa `servidor.ts`; nunca llega al navegador. |
| `MET_WEBHOOK_SECRET` | sí | El `secret` que imprime `registrar-webhook.ts`. |
| `APP_ORIGIN` | sí | El origen https público de la app, por ejemplo `https://demo.tuplataforma.com`. |
| `MET_MI_CUENTA_KEY` | solo para registrar | La key de workspace de tu cuenta Met. |
| `DEMO_TOKEN` | no | Si lo defines, las rutas `/api/*` lo exigen. Abre la página como `APP_ORIGIN/#token=<DEMO_TOKEN>`. El webhook no lo pide: va firmado. |
| `PORT` | no | Puerto local. Por defecto `8787`. |
| `MET_API_BASE` | no | Otra URL de la API. Por defecto, la de producción. |

## Cómo se corre

Desde la raíz del paquete del SDK (`packages/@meteor/sdk`), con el SDK construido (`npm run build`).
`connectWhatsapp()` vive en `@meteor.ia/sdk/browser`, desde la 0.18.0 del SDK.

```bash
# 1. Una sola vez: registra el webhook y guarda el secret que imprime.
MET_MI_CUENTA_KEY=… APP_ORIGIN=https://… npx tsx examples/meteor-adentro/registrar-webhook.ts

# 2. El servidor, detrás de tu túnel o tu dominio en APP_ORIGIN.
MET_PARTNER_KEY=… MET_WEBHOOK_SECRET=… APP_ORIGIN=https://… npx tsx examples/meteor-adentro/servidor.ts
```

Abre `APP_ORIGIN` en el navegador y sigue los cuatro pasos de la página. La cuenta nace sin
energía: cárgale saldo antes de su primer mensaje, o el Met no responde.

## Qué no incluye todavía

- **El chat con un Met.** Lo que se incrusta hoy es la bandeja de WhatsApp.
- **Números nuevos por API.** El comercio conecta un número que ya tiene, en el registro de Meta.

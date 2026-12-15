/**
 * `@meteor.ia/sdk/browser` — lo que corre en la página de tu producto, no en tu
 * servidor. No incluye el cliente HTTP ni pide la key: la key nunca va al navegador.
 */
export {
  connectWhatsapp,
  MetWhatsappConnectError,
  WHATSAPP_CONNECT_MESSAGE_TYPE,
  WHATSAPP_CONNECT_PROGRESS_MESSAGE_TYPE,
  DEFAULT_WHATSAPP_CONNECT_TIMEOUT_MS,
  type ConnectWhatsappOptions,
  type WhatsappConnectErrorCode,
  type WhatsappConnectHost,
  type WhatsappConnectPopup,
  type WhatsappConnectResult,
  type WhatsappConnectSessionLike,
} from './whatsapp-connect.js';

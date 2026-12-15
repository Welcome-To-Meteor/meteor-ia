import { constructEvent, MetSignatureVerificationError } from '../core/webhooks-verify.js';

/**
 * Los argumentos que el Met recolectó para invocar tu Función HTTP.
 *
 * Llegan **planos, en la raíz del cuerpo** — tal cual los armó el modelo. Si tu
 * Función declara un parámetro `sku`, el cuerpo es `{"sku":"A-1"}`: no hay sobre,
 * ni `id`, ni `tool`, ni un campo `arguments` que los envuelva.
 *
 * Un `GET` no lleva cuerpo: ahí los argumentos van en la URL y esto llega vacío.
 */
export type MetToolArguments = Record<string, unknown>;

/**
 * @deprecated Nombre viejo de {@link MetToolArguments}, y describía mal lo que
 * llega. Declaraba `{ id, tool, arguments }`, pero Meteor nunca mandó ese sobre:
 * el cuerpo son los argumentos planos. Quien siguió esa forma tiene un handler
 * roto, porque `call.arguments` es `undefined` en cada llamada. Usa los
 * argumentos directamente. El formato del cable NO cambió — se corrigió el tipo,
 * que era el que estaba mal.
 */
export type MetToolCall = MetToolArguments;

/**
 * `met.tools` — helpers para endpoints HTTP que Meteor invoca como herramientas
 * de un Met.
 *
 * Meteor firma **toda** llamada con `X-Met-Signature`, el mismo esquema HMAC de
 * los eventos salientes, así tu endpoint comprueba que quien llama es Meteor y
 * no alguien que adivinó tu URL. Nadie debería escribir esa verificación a mano.
 */
export class ToolsResource {
  /**
   * Construye un handler que verifica la firma y te devuelve **los argumentos**
   * del tool-call. Lanza `MetSignatureVerificationError` si la firma no verifica
   * (respondé 400 y no proceses). El `secret` es el de la Función: el que
   * configuraste en `sign_secret_variable`, o el administrado del workspace
   * (`MET_TOOL_SIGN_SECRET`) si no configuraste ninguno.
   *
   * ```ts
   * const handle = met.tools.createHandler(process.env.FIRMA_PRECIOS);
   * app.post('/precios', (req, res) => {
   *   let args;
   *   try { args = handle(req.rawBody, req.headers['x-met-signature']); }
   *   catch { return res.status(400).end(); }
   *   res.json({ result: buscarPrecio(args.sku as string) });
   * });
   * ```
   *
   * Ojo con `req.rawBody`: la firma se calcula sobre el cuerpo **crudo**, así que
   * si tu framework ya lo parseó a objeto y lo volvés a serializar, la
   * verificación puede fallar por una diferencia de formato.
   */
  createHandler(secret: string, opts: { toleranceSec?: number } = {}) {
    return (payload: string | Buffer, signature: string): MetToolArguments =>
      constructEvent<MetToolArguments>(payload, signature, secret, opts);
  }

  /** Verifica y parsea un tool-call de una sola vez, sin crear un handler. */
  constructToolCall(
    payload: string | Buffer,
    signature: string,
    secret: string,
    opts: { toleranceSec?: number } = {},
  ): MetToolArguments {
    return constructEvent<MetToolArguments>(payload, signature, secret, opts);
  }
}

export { MetSignatureVerificationError };

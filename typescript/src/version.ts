/**
 * Versión del SDK, en un solo lugar. La consume el User-Agent del cliente.
 * Mantener en sync con `package.json` — `version.spec.ts` falla si divergen
 * (antes el cliente publicaba `0.4.0` con el paquete en `0.5.1`).
 */
export const VERSION = '0.19.0';

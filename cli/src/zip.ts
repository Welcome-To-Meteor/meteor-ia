import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { deflateRawSync } from 'node:zlib';

/**
 * Empaqueta una carpeta en un zip en memoria, para `met sites deploy <carpeta>`.
 *
 * Sin dependencias a propósito: el CLI se instala con `npm i -g` y cada paquete
 * que arrastra es uno más que puede romper la instalación. Un zip «deflate» sin
 * zip64 es un formato chico y estable; el servidor lo lee con yauzl y valida
 * todo de nuevo (rutas, extensiones, topes), así que aquí no se repiten esas
 * reglas: solo se evita mandar lo que el servidor rechazaría seguro.
 *
 * Lo que se SALTA, y por qué: lo oculto (`.git/`, `.env`, `.DS_Store`), salvo
 * `.well-known/`. El servidor rechaza las carpetas ocultas y basta UNA ruta
 * inválida para que no suba nada; además un `.env` dentro de `dist/` es
 * justamente lo que no debe terminar publicado en internet.
 */

export interface ArchivoDelSitio {
  /** Ruta dentro del sitio, con `/`: `css/main.css`. */
  path: string;
  data: Buffer;
}

export interface CarpetaLeida {
  archivos: ArchivoDelSitio[];
  /** Rutas que no se incluyeron (ocultas o enlaces simbólicos). */
  saltados: string[];
  totalBytes: number;
}

/** ¿Se salta esta entrada? Ocultos sí, salvo `.well-known`. */
function esOculto(nombre: string): boolean {
  return nombre.startsWith('.') && nombre !== '.well-known';
}

/**
 * Topes que el CLI revisa ANTES de leer un solo byte: los del servidor para
 * archivos y por archivo, y 50 MB de suma —el tope del zip— como corte
 * conservador. Sin esto, una carpeta equivocada (`node_modules`, un disco de
 * fotos) se leía entera a memoria para enterarse al final de que no cabía.
 */
export interface TopesDelSitio {
  archivos: number;
  bytesPorArchivo: number;
  bytesEnTotal: number;
}

export const TOPES_DEL_SITIO: Readonly<TopesDelSitio> = {
  archivos: 2000,
  bytesPorArchivo: 25 * 1024 * 1024,
  bytesEnTotal: 50 * 1024 * 1024,
};

/** Por qué la carpeta no se puede publicar, en una frase para la terminal. */
export class CarpetaDemasiadoGrande extends Error {}

const MB = (n: number) => `${(n / (1024 * 1024)).toFixed(1)} MB`;

/**
 * Recorre la carpeta: primero solo nombres y tamaños (con los topes), después
 * lee. Devuelve la lista ordenada por ruta (orden estable).
 */
export function leerCarpeta(raiz: string, topes: Readonly<TopesDelSitio> = TOPES_DEL_SITIO): CarpetaLeida {
  const encontrados: Array<{ abs: string; path: string; size: number }> = [];
  const saltados: string[] = [];
  let totalBytes = 0;
  const pendientes: string[] = [raiz];
  while (pendientes.length) {
    const dir = pendientes.shift()!;
    const entradas = readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const subcarpetas: string[] = [];
    for (const e of entradas) {
      const abs = join(dir, e.name);
      const rel = relative(raiz, abs).split(sep).join('/');
      if (esOculto(e.name) || e.isSymbolicLink()) {
        saltados.push(e.isDirectory() ? `${rel}/` : rel);
        continue;
      }
      if (e.isDirectory()) subcarpetas.push(abs);
      else if (e.isFile()) {
        const size = statSync(abs).size;
        if (size > topes.bytesPorArchivo) {
          throw new CarpetaDemasiadoGrande(`${rel} pesa ${MB(size)} y el tope por archivo es ${MB(topes.bytesPorArchivo)}.`);
        }
        totalBytes += size;
        if (totalBytes > topes.bytesEnTotal) {
          throw new CarpetaDemasiadoGrande(
            `la carpeta pasa de ${MB(topes.bytesEnTotal)} sin comprimir. ¿Es la carpeta del build (dist/, build/, out/)?`,
          );
        }
        encontrados.push({ abs, path: rel, size });
        if (encontrados.length > topes.archivos) {
          throw new CarpetaDemasiadoGrande(
            `la carpeta tiene más de ${topes.archivos} archivos, el tope de una versión. ¿Es la carpeta del build (dist/, build/, out/)?`,
          );
        }
      }
    }
    pendientes.unshift(...subcarpetas);
  }
  encontrados.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const archivos = encontrados.map((f) => ({ path: f.path, data: readFileSync(f.abs) }));
  return { archivos, saltados, totalBytes };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Fecha fija (1-ene-1980): el mismo contenido da el mismo zip, byte por byte. */
const FECHA_DOS = (0 << 9) | (1 << 5) | 1;

/** Arma el zip: deflate en cada archivo, o «stored» si comprimir no achica. */
export function armarZip(archivos: readonly ArchivoDelSitio[]): Buffer {
  const partes: Buffer[] = [];
  const centrales: Buffer[] = [];
  let offset = 0;
  for (const a of archivos) {
    const nombre = Buffer.from(a.path, 'utf8');
    const desinflado = deflateRawSync(a.data);
    const metodo = desinflado.length < a.data.length ? 8 : 0;
    const cuerpo = metodo === 8 ? desinflado : a.data;
    const crc = crc32(a.data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // versión para extraer
    local.writeUInt16LE(0x800, 6); // nombres en UTF-8
    local.writeUInt16LE(metodo, 8);
    local.writeUInt16LE(0, 10); // hora
    local.writeUInt16LE(FECHA_DOS, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(cuerpo.length, 18);
    local.writeUInt32LE(a.data.length, 22);
    local.writeUInt16LE(nombre.length, 26);
    local.writeUInt16LE(0, 28);
    partes.push(local, nombre, cuerpo);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4); // hecho en unix
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8);
    central.writeUInt16LE(metodo, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(FECHA_DOS, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(cuerpo.length, 20);
    central.writeUInt32LE(a.data.length, 24);
    central.writeUInt16LE(nombre.length, 28);
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // archivo normal, rw-r--r--
    central.writeUInt32LE(offset, 42);
    centrales.push(central, nombre);

    offset += local.length + nombre.length + cuerpo.length;
  }
  const directorio = Buffer.concat(centrales);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(directorio.length, 12);
  fin.writeUInt32LE(offset, 16);
  return Buffer.concat([...partes, directorio, fin]);
}

/** ¿Es una carpeta? (`false` si no existe: el comando decide el mensaje). */
export function esCarpeta(ruta: string): boolean {
  try {
    return statSync(ruta).isDirectory();
  } catch {
    return false;
  }
}

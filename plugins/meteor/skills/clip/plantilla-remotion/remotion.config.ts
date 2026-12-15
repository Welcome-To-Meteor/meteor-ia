// Lo que vale para todo render de este proyecto. Los flags de la línea de comandos mandan sobre esto.
import { Config } from "@remotion/cli/config";

Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(18); // sube a 20–23 si el mp4 final pasa de 25 MB
// PNG y no JPEG: con JPEG el mp4 sale yuvj420p (rango completo) y algunas apps lo ven lavado. Probado en Remotion 4.0.528.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setMuted(true); // el sonido se mezcla después con mezclar.mjs

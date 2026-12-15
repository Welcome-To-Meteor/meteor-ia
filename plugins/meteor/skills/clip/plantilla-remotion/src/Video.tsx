import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MARCA, ZONA_SEGURA } from "./marca";

// La forma de voz.json (la escribe voz-lista.mjs).
export type Palabra = { w: string; t0: number; t1: number };
export type Linea = { texto: string; archivo: string; inicio: number; dur: number; palabras: Palabra[] };
export type Voz = { total: number; lineas: Linea[] };

/**
 * Punto de partida: una escena por línea de voz, y cada palabra cae JUSTO cuando se dice.
 * Regla de sincronía: la palabra aparece en el cuadro round((inicio + t0) * fps) del video.
 * Reemplaza las escenas por las del guion; conserva la regla.
 */
export const Video: React.FC<{ voz: Voz }> = ({ voz }) => {
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: MARCA.fondo }}>
      {voz.lineas.map((linea, i) => {
        const desde = Math.round(linea.inicio * fps);
        const siguiente = voz.lineas[i + 1];
        const hasta = siguiente ? Math.round(siguiente.inicio * fps) : durationInFrames;
        return (
          <Sequence key={linea.archivo} from={desde} durationInFrames={Math.max(1, hasta - desde)} name={`Línea ${i + 1}`}>
            <Escena linea={linea} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const Escena: React.FC<{ linea: Linea }> = ({ linea }) => {
  const frame = useCurrentFrame(); // cuenta desde el inicio de la línea
  const { fps } = useVideoConfig();
  const inicioDeLaLinea = Math.round(linea.inicio * fps);
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: `${ZONA_SEGURA.arriba}px ${ZONA_SEGURA.lados}px ${ZONA_SEGURA.abajo}px`,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 28, rowGap: 6 }}>
        {linea.palabras.map((p, j) => {
          const cae = Math.round((linea.inicio + p.t0) * fps) - inicioDeLaLinea;
          const golpe = spring({ frame: frame - cae, fps, config: { damping: 13, stiffness: 240, mass: 0.6 } });
          const ultima = j === linea.palabras.length - 1;
          return (
            <span
              key={j}
              style={{
                display: "inline-block",
                fontFamily: MARCA.letra,
                fontWeight: MARCA.peso,
                fontSize: 118,
                lineHeight: 1.05,
                color: ultima ? MARCA.acento : MARCA.texto,
                opacity: frame >= cae ? 1 : 0,
                transform: `translateY(${(1 - golpe) * 70}px) scale(${0.55 + 0.45 * golpe})`,
              }}
            >
              {p.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

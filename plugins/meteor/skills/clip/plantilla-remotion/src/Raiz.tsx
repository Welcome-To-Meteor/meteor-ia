import { Composition } from "remotion";
import voz from "../public/voz/voz.json";
import { FORMATO, FPS } from "./marca";
import { Video, type Voz } from "./Video";

// La duración sale de la voz (voz.json la deja voz-lista.mjs): el video dura lo que dura lo que se dice.
const datos = voz as Voz;

export const Raiz: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    fps={FPS}
    width={FORMATO.ancho}
    height={FORMATO.alto}
    durationInFrames={Math.max(FPS * 3, Math.ceil(datos.total * FPS))}
    defaultProps={{ voz: datos }}
  />
);

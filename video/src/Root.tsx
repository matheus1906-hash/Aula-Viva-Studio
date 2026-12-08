import React from "react";
import { Composition } from "remotion";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800.css";
import "@fontsource/open-sans/400.css";
import "@fontsource/open-sans/600.css";
import { Lancamento, DURACAO, FPS } from "./Lancamento";

/* duas versões em 4K: computador (16:9) e celular (9:16) */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="LancamentoPC" component={Lancamento} durationInFrames={DURACAO} fps={FPS} width={3840} height={2160} defaultProps={{ vertical: false }} />
    <Composition id="LancamentoMobile" component={Lancamento} durationInFrames={DURACAO} fps={FPS} width={2160} height={3840} defaultProps={{ vertical: true }} />
  </>
);

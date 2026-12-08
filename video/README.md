# Vídeo de lançamento do AulaViva Studio

Vídeo de 1 min 05 s, em duas versões: computador (16:9, 3840×2160) e celular (9:16, 2160×3840), a 30 quadros por segundo. Ele foi feito em [Remotion](https://www.remotion.dev): cada animação é código React, sincronizada com a batida da trilha (120 bpm, ou seja, uma batida a cada 15 quadros).

## Como gerar o vídeo

```bash
npm install
npm run preparar      # cria a trilha, os efeitos sonoros (public/audio) e o QR Code
npm run studio        # pré-visualização no navegador
npm run render:pc     # master ProRes 422 da versão computador -> out/
npm run render:mobile # master ProRes 422 da versão celular -> out/
npm run mp4           # versões MP4 (H.264) a partir dos masters
npm run entregas      # roteiro, storyboard, legendas, assets e licenças -> out/entregas
```

Para o storyboard, `npm run entregas` usa quadros salvos em `out/teste/`. Gere esses quadros antes com `npx remotion still`.

## Onde editar

| O que mudar | Onde |
|---|---|
| Textos, tempos da narração e legendas | `NARRACAO` em `src/Lancamento.tsx` |
| Cenas | componentes `Cena*` em `src/Lancamento.tsx` |
| Cores | objeto `C` em `src/Lancamento.tsx` |
| Endereço do QR Code | `tools/qr.mjs` |
| Trilha e efeitos sonoros | `tools/trilha.py` |

Para usar uma narração gravada, salve o arquivo como `public/audio/narracao.wav` e defina `NARRACAO_ARQUIVO = "audio/narracao.wav"` no fim de `src/Lancamento.tsx`.

## Antes de publicar

- Os depoimentos são ilustrativos. Troque por depoimentos reais, com autorização por escrito.
- O vídeo promete 30 dias de teste grátis. Confira se isso bate com o que a plataforma oferece.

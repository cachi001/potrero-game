# Marca — Potrero 5

| Elemento | Valor | Fuente |
|---|---|---|
| Nombre | Potrero 5 | `index.html` (`<title>`), `TitleScreen.tsx`, `MatchHud.tsx` |
| Bajada | "Fútbol 5 Caricatura" | `index.html`, título de la pantalla de inicio |
| Idioma y tono | Español rioplatense, voseo ("Elegí tu club", "salí a gambetear"), barrial y canchero | Textos de `TitleScreen.tsx` y `engine.ts` ("¡ATAJADÓN!", "¡PALO!") |
| Logo | **(TBD)**: hoy no hay logo, solo el texto "Potrero 5" en Fredoka ámbar. `assets/logo.svg` es un **provisorio** visible. | `TitleScreen.tsx:178` |
| Imagen principal | Ilustración caricatura de futsal con hinchada, usada de fondo al 30 % de opacidad | `src/assets/images/cartoon_futsal_hero_1794956468537.jpg` |
| Estilo visual | Caricatura "comic": contornos negros gruesos, sombras duras hacia abajo, colores saturados sobre fondo oscuro | `index.css` (`.comic-card`, `.comic-btn`), `renderer.ts` |
| Escudos | 4 escudos SVG con color primario/secundario y emblema propio por equipo | `TeamCrest.tsx`, `teams.ts` |

## Reglas de uso

- El ámbar (`--p5-brand`) es para la marca, la selección actual y la acción principal de una pantalla. No usarlo como color de error.
- Rojo/rosa (`--p5-danger`) es para patear, salir y errores. Verde (`--p5-success`) para reloj, conectado y estado activo.
- Todo control interactivo lleva contorno `--p5-ink` y sombra dura; al apretar "se hunde" (`--p5-press-depth`).
- Los colores de equipo vienen de `src/game/teams.ts`; no inventar colores de equipo en la interfaz.
- Textos de juego cortos y en voseo. Los botones de control usan una palabra ("Pase", "Patear", "Quitar").
- Los botones de acción mantienen un **color fijo por posición** (como los botones de un joystick), aunque cambie su etiqueta según el contexto.

## Pendientes (TBD)

- Logo definitivo.
- Si se quiere dejar de depender de Google Fonts: descargar Fredoka, Plus Jakarta Sans y JetBrains Mono a `design-system/assets/fonts/`.

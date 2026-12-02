# Sistema de diseño — Potrero 5

Mode: system-and-mockups
Revision: 1
Approval: approved (2026-12-01, by user)
Decision source: elegido por el usuario el 2026-12-01, en el primer cambio visual (etapa 1: controles)

## Para qué sirve

Es la base visual común del juego: colores, tipografías, botones y componentes. Cada cambio visual
posterior se maqueta con estos archivos y se aprueba antes de programarlo.

Es una **auditoría del estilo actual, no un rebrand**: los valores salen de lo que el juego ya usa.

## Fuentes auditadas

- `src/index.css`: fuentes, fondo, `.comic-card` y `.comic-btn`
- `src/components/*.tsx`: colores y radios más usados (`#0B0C0E`, `#15171C`, `#1C1E24`, ámbar, esmeralda, rosa)
- `src/game/teams.ts` y `TeamCrest.tsx`: colores y escudos de los equipos
- `index.html`: Fredoka, Plus Jakarta Sans y JetBrains Mono desde Google Fonts

## Archivos

| Archivo | Contenido |
|---|---|
| `tokens.css` | Variables CSS: color, tipografía, espaciado, radios, sombras, foco y movimiento (con movimiento reducido) |
| `brand.md` | Nombre, tono, logo, imagen y reglas de uso |
| `brand.js` | Nombre de marca para las vistas HTML (`[data-brand-name]`) |
| `components.html` | Muestra de componentes y estados |
| `assets/logo.svg` | Logo **provisorio** |
| `previews/` | Capturas en celular (390×844) y escritorio (1440×900) |

## Novedades respecto del juego actual

- **Foco visible** (`--p5-focus-ring`): hoy los botones no muestran foco al navegar con teclado.
- **Colores fijos para los 4 botones de acción** (`--p5-btn-a/b/x/y`), pensados para el cambio de controles.

## Pendientes (TBD)

- Logo definitivo. Hoy el juego solo tiene el texto "Potrero 5".
- Fuentes locales, si se quiere dejar de depender de Google Fonts.

## Cómo reemplazar

- **Nombre:** editar `BRAND_NAME` en `brand.js` (vistas HTML). En el juego: `index.html` y los textos de `TitleScreen.tsx` y `MatchHud.tsx`.
- **Logo:** reemplazar `assets/logo.svg` manteniendo el nombre y la ruta.
- **Colores u otros valores:** editar `tokens.css`, subir `Revision:` acá, volver a poner `Approval: pending` y revisar las maquetas afectadas.

## Cómo verlo

Abrir `design-system/components.html` en el navegador (doble clic).

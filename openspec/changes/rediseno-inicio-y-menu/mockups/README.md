# Rediseño de inicio, menú, carga y sala

Design system revision: 1 (aprobado, `design-system/tokens.css`, sin cambios)
Decision: provided (2026-12-01): *by Emiliano*: "los diseños que teníamos, o sea los estilos que usábamos".
Las pantallas se hacen directamente en el juego con los estilos originales (fondo con la imagen del inicio,
tarjetas comic oscuras, Fredoka, botones ámbar y verde), en lugar de maquetas aparte.
Approval: pending (lo prueba Emiliano en el juego)
Preview: rendered (capturas reales en `verify/`)

## Pantallas

- **Carga** (`src/components/LoadingScreen.tsx`): se muestra al abrir el juego mientras cargan las fuentes y la imagen (mínimo 1,2 s).
- **Inicio y modos**: se mantienen como estaban (contra la IA con 3 vs 3 / 5 vs 5; online con 1 vs 1 / 3 vs 3 / 5 vs 5).
- **Sala online** (`src/components/TeamLobby.tsx`): el lugar del arquero es más grande, con 🧤 y la etiqueta "Arquero".

## Historial

- 2026-12-01: propuesta de paleta carbón/tiza **rechazada** *by Emiliano*.
- 2026-12-01: propuesta "rev. 1 más colorida" **descartada** *by Emiliano*: "usá el design system de antes".
- 2026-12-01: maquetas HTML **reemplazadas** por pantallas reales con los estilos originales.

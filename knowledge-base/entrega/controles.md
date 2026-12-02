# Entrega: controles (etapa 1)

- **ID:** controles
- **Modo:** SDD desde el 2026-12-01 (promovido de ODD al crecer el alcance; confirmado *by Emiliano*)
- **Cambios OpenSpec:** `controles-personalizables`, `ia-rival-colectiva`, `modos-y-salas-por-equipos` (en `openspec/changes/`)
- **Rama:** `feat/controles` (base `main` @ 73b79ac)
- **Sistema de diseño:** revisión 1, aprobado

## Decisiones

| Fecha | Decisión | Decidido por |
|---|---|---|
| 2026-12-01 | Todo cambio se hace con git, en ramas; no se decide hosting por ahora | by Emiliano |
| 2026-12-01 | Política visual del proyecto: sistema de diseño + maqueta por cada cambio visual | by Emiliano |
| 2026-12-01 | Sistema de diseño revisión 1 aprobado | by Emiliano |
| 2026-12-01 | Probar los controles jugando (prototipo en la rama) antes de aprobar la maqueta | by Emiliano |
| 2026-12-01 | El prototipo de 4 botones en I J K L **no se aprueba**: en teclado se siente tosco y no es natural para quien juega seguido | by Emiliano |
| 2026-12-01 | Los controles deben poder **personalizarse**, con configuraciones por defecto y **modos parecidos a juegos conocidos** | by Emiliano |
| 2026-12-01 | Durante el partido **no va la barra de controles abajo**: distrae. Los controles se consultan en el menú | by Emiliano |
| 2026-12-01 | En online, la pausa **no debe detener nada** del partido | by Emiliano |
| 2026-12-01 | Mejorar la IA rival: hoy solo presiona el más cercano y el resto se queda en su zona | by Emiliano |
| 2026-12-01 | Revisar el online con varios jugadores: cómo eligen equipo y jugador | by Emiliano |
| 2026-12-01 | La firma "by Emiliano" va en las decisiones de la documentación, no dentro del juego | by Emiliano |
| 2026-12-01 | Configuraciones de controles por defecto basadas en juegos de navegador, Haxball, Pro Soccer Online y PES | by Emiliano |
| 2026-12-01 | Varios modos de juego: 1 vs 1 normal y modos por equipos cuando hay más personas | by Emiliano |
| 2026-12-01 | Sala estilo lobby: dos mapas de la cancha, uno por equipo; cada persona elige equipo y posición | by Emiliano |
| 2026-12-01 | El menú de pausa muestra los controles y más opciones, por ejemplo cambiar de equipo (según el modo) | by Emiliano |
| 2026-12-01 | Saltear la maqueta de `controles-personalizables` e implementarlo completo para probarlo jugando | by Emiliano |
| 2026-12-01 | El juego **no hace referencia a otros juegos**: las configuraciones se llaman Clásico (WASD), Flechas, Teclado y mouse, Joystick A y Joystick B | by Emiliano |
| 2026-12-01 | La barrida (y quitar, presionar, cambiar jugador) tienen control propio visible | by Emiliano |
| 2026-12-01 | Implementar todo lo pedido (IA rival y modos/salas por equipos), sin maquetas previas, para probarlo jugando | by Emiliano |
| 2026-12-01 | Corregir: si la persona se queda quieta, todos se quedan quietos; y la IA no hace pases | by Emiliano |
| 2026-12-01 | Se tiene que poder evitar una gambeta reaccionando a tiempo | by Emiliano |
| 2026-12-01 | Teclas por defecto: gambeta E, pase F; barrida a definir (se eligió Q) | by Emiliano |
| 2026-12-01 | En el gol, los carteles dicen "GOOOL"; carteles de un color adaptado a cada cancha | by Emiliano |
| 2026-12-01 | La cancha ocupa toda la pantalla, sin bordes vacíos | by Emiliano |
| 2026-12-01 | El arquero se puede manejar: tirarse, atajar | by Emiliano |
| 2026-12-01 | Mostrar diseños de inicio, menú, modos, pantalla de carga, sala online, y una paleta menos "de IA" | by Emiliano |
| 2026-12-01 | Paleta carbón/tiza rechazada: mantener el estilo de antes pero **más colorido y mejorado** | by Emiliano |
| 2026-12-01 | Usar el sistema de diseño de antes (rev. 1) sin cambios; se descarta la propuesta de revisión 2 | by Emiliano |
| 2026-12-01 | Las pantallas usan los estilos originales del juego ("los diseños que teníamos"), no maquetas con otro look | by Emiliano |
| 2026-12-01 | Los muñequitos alrededor de la cancha no van (se reemplazan por tribunas con trapos y papelitos) | by Emiliano |

## Estado

Hecho en la rama (sin commit):
- Sistema de diseño en `design-system/` (revisión 1, aprobado).
- 105 tests (`npm test`): motor, IA, modos, salas y asignaciones de controles.
- Prototipo de 4 botones contextuales en I J K L: **rechazado en teclado**. Su lógica del motor (quitar que roba de verdad, barrida, presionar) se conservó.
- `controles-personalizables`, `ia-rival-colectiva` y `modos-y-salas-por-equipos` implementados (105 tests). Pendiente: prueba de Emiliano jugando (aprobación), ajuste de la IA jugando y probar un joystick real.

Encontrado al revisar el online (2026-12-01):
- Las salas son solo de 2 personas: el que crea es el local y el que entra es el visitante, sin elegir. Un tercero recibe "La sala ya está llena o en juego".
- En online, Escape no hace nada y el reloj sigue: la pausa no detiene el partido, pero tampoco hay menú (solo el botón "Salir").

## Verificación

- `npm test`: 24 de 24 pasan. `npm run lint` y `npm run build`: sin errores.
- Navegador: escritorio 1440×900 y celular 844×390. Capturas en `entrega/controles/verify/` y `entrega/online/`.

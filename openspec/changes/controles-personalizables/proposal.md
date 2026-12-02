# Proposal: controles personalizables

## Why

El prototipo de 4 botones en I J K L se siente tosco en teclado y no le resulta natural a quien juega
seguido. Además, la barra de controles que se muestra durante el partido distrae (decisiones *by
Emiliano*, 2026-12-01, en `knowledge-base/entrega/controles.md`). La gente que llega al juego ya trae
costumbres de Haxball, Pro Soccer Online, PES y otros juegos de navegador. Si puede elegir una
configuración conocida y reasignar cualquier tecla, juega cómodo desde el primer partido.

## What Changes

- **Conjunto de acciones del jugador.** Las acciones dejan de estar atadas a teclas: mover, correr,
  pase, pase largo, pase al vacío, patear, gambeta y sombrerito. Varias cambian de significado sin
  pelota: pase → cambiar jugador, patear → quitar, gambeta → presionar, sombrerito → barrida.
  - Se conserva la lógica del motor que ya está en la rama: el quite que roba de verdad (antes no
    funcionaba), la barrida y presionar.
  - Se agregan pase largo y pase al vacío.
- **Configuraciones por defecto.** Se eligen en el menú: Navegador, Haxball (flechas + X), Haxball
  (WASD + Espacio), PES (joystick), Pro Soccer Online (joystick) y Pro Soccer Online (teclado + mouse).
- **Reasignar controles.** Cada acción se puede asignar a otra tecla o botón, se avisa si una tecla
  queda repetida y hay un botón para volver a la configuración por defecto. La elección se guarda en
  el navegador.
- **Apuntar con el mouse** en la configuración de teclado + mouse: el jugador patea y pasa hacia
  donde apunta el mouse.
- **Joystick real** (PlayStation o Xbox), con su propia asignación personalizable.
- **BREAKING (interfaz):** se elimina la barra de controles inferior durante el partido.
- **Controles en el menú:** nueva pantalla "Controles" en el menú principal, también accesible desde
  el menú de pausa.
- **Menú de pausa:** seguir, controles, reiniciar (solo contra la IA) y salir.
  - Contra la IA detiene el partido.
  - En online **no detiene nada**: el partido sigue y tu jugador se queda quieto mientras el menú
    está abierto.
- **BREAKING (protocolo online):** el mensaje `player:input` cambia de forma. El cliente y el
  servidor se actualizan juntos; no hay versiones mezcladas porque se publican a la vez.

Fuera de alcance:
- Cambiar de equipo desde la pausa: depende de las salas por equipos y va en el cambio
  `modos-y-salas-por-equipos`.
- La IA rival: va en el cambio `ia-rival-colectiva`.
- Combinaciones de dos teclas.

## Capabilities

### New Capabilities
- `controls/player-actions`: qué acciones tiene el jugador humano y qué hace cada una con y sin pelota.
- `controls/input-bindings`: configuraciones por defecto, reasignación de teclas y botones, joystick, mouse y guardado de la elección.
- `match/pause-menu`: menú de pausa y pantalla de controles; comportamiento contra la IA y en online, y ausencia de controles en pantalla durante el partido.

### Modified Capabilities
<!-- No hay specs previas en el proyecto. -->

## Impact

- **Motor:** `src/game/engine.ts` y `src/game/types.ts`.
  - `InputState` pasa a ser un estado de acciones.
  - Nuevas acciones: pase largo, pase al vacío y apuntar con el mouse.
- **Servidor:** `server.ts`, porque cambia el mensaje `player:input`.
- **Cliente:**
  - `src/App.tsx`: entrada por teclado, mouse y joystick.
  - Nuevo módulo de asignaciones en `src/game/`.
  - `MatchHud.tsx`: se quita `ControlsFooter`.
  - `MatchModals.tsx`: menú de pausa.
  - Nueva pantalla de controles.
  - `TitleScreen.tsx` y `HowToPlayModal.tsx`.
  - `MobileControls.tsx`: táctil, sin reasignación.
- **Tests:** `tests/engine.test.ts`, más tests nuevos para las asignaciones.
- **Diseño:** requiere maquetas aprobadas, porque la política del proyecto es sistema de diseño + maquetas.
- **Dependencias:** ninguna nueva.

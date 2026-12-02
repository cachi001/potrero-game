# Design: controles personalizables

## Context

Ver `proposal.md` (Why) y las specs en `specs/controls/` y `specs/match/`.

Estado actual en la rama `feat/controles`:
- `InputState` (`src/game/types.ts`) ya es contextual: pase, patear, gambeta y sombrerito, con
  flancos `...Pressed`/`...Released`. El motor resuelve qué hace cada uno con o sin pelota
  (`updateHumanPlayer`, `tryStealBall`).
- Las teclas están fijas en `App.tsx` (I J K L) y el joystick se lee en el bucle de cuadros.
- `ControlsFooter` muestra la leyenda abajo; `PauseModal` solo existe contra la IA.
- En online, Escape no hace nada (`handleTogglePause` corta si es online). El servidor (`server.ts`)
  copia campo por campo el `player:input` a 30 Hz y comparte el motor con el cliente.
- Hay 24 tests del motor (`tests/engine.test.ts`, `npm test`).

## Goals / Non-Goals

**Goals:**
- Separar **qué hace el jugador** (acciones, en el motor) de **con qué lo hace** (asignaciones, en el cliente).
- Que agregar una configuración por defecto sea agregar datos, sin tocar lógica.
- Mantener el motor determinístico y testeable sin navegador.

**Non-Goals:**
- Reasignar los botones táctiles.
- Combinaciones de dos teclas.
- Cambiar de equipo desde la pausa (va en `modos-y-salas-por-equipos`).

## Decisions

### 1. Acciones como identificadores y un estado de entrada genérico
`src/game/actions.ts` define `ActionId = 'pass' | 'longPass' | 'throughPass' | 'shoot' | 'dribble' | 'lob' | 'sprint'`. El movimiento va aparte, como vector.

`InputState` pasa a ser:
- `moveX` y `moveY`, entre -1 y 1;
- `held`, `pressed` y `released`, cada uno como `Partial<Record<ActionId, boolean>>`;
- `aim` opcional, con coordenadas de la cancha.

El motor solo lee acciones.
- *Alternativa:* seguir con un campo por botón (`shootHeld`, `dribblePressed`…). Se descarta porque
  cada acción nueva obliga a tocar tipos, servidor, cliente y tests, y es lo que hoy repite código en
  tres lugares.

### 2. Asignaciones como datos
`src/game/bindings.ts` define:
- `Binding = { device: 'key' | 'mouse' | 'pad'; code: string }`, donde `code` es `KeyboardEvent.code`,
  el botón del mouse o el índice del botón del joystick;
- `ControlPreset = { id, name, device: 'keyboard' | 'pad', move, actions: Record<ActionId, Binding[]>, usesMouseAim }`;
- `ControlProfile = { keyboardPresetId, padPresetId, overrides }`.

Las configuraciones por defecto son constantes. Reasignar escribe en `overrides`. Al asignar una
tecla ocupada, se quita de la otra acción (spec "Teclas repetidas").
- *Alternativa:* guardar el mapa completo por persona. Se descarta porque si después se corrige una
  configuración por defecto, las personas que no la tocaron no reciben la corrección.

### 3. Un gestor de entrada en el cliente
`src/game/inputManager.ts` escucha teclado, mouse y joystick. En cada cuadro arma el `InputState`
uniendo los dispositivos con un OR, así ninguno anula al otro (spec "Teclado y joystick a la vez").
- El mouse convierte la posición del cursor sobre el `<canvas>` a coordenadas de la cancha con
  `getBoundingClientRect` y `PITCH_W/PITCH_H`.
- Mientras el menú está abierto, el gestor entrega una entrada neutra.

`App.tsx` deja de tener teclas fijas.

### 4. Guardado en `localStorage`
- Clave `potrero5.controls.v1`, en JSON con número de versión.
- Toda lectura y escritura va en `try/catch`. Si falla, se usa la configuración inicial (spec
  "Guardar la elección").
- No hace falta servidor: es una preferencia de cada persona en su navegador.

### 5. Pase largo, pase al vacío y apuntado en el motor
- **Pase largo:** busca compañero con `findPassTarget`, pero premia la distancia en vez de
  penalizarla. Sale con `vz` alto y velocidad según la distancia.
- **Pase al vacío:** apunta a la posición del compañero + su velocidad × 0,6 + 70 px hacia el arco rival.
- **Con `aim` presente:** la dirección de remates y pases es el ángulo hacia `aim`. Los pases
  eligen el compañero más alineado con esa dirección. Sin `aim`, se sigue usando el stick o hacia
  dónde mira el jugador, como ahora.

### 6. Online
- `player:input` envía el nuevo `InputState`.
- El servidor lo valida:
  - booleanos solo para `ActionId` conocidos;
  - `moveX` y `moveY` limitados a [-1, 1];
  - `aim` limitado a la cancha.
- Los flancos `pressed`/`released` se acumulan hasta el siguiente paso del motor y después se
  borran, como hoy.
- No se mantiene compatibilidad con el formato anterior: cliente y servidor salen juntos del mismo repo.

### 7. Pausa y menú
- Contra la IA, el menú usa el estado `PAUSED` que ya existe.
- En online, el menú es un estado de interfaz (`menuOpen`) que **no** cambia el `GameState`: el bucle
  sigue dibujando y el servidor sigue simulando. El gestor de entrada manda una entrada neutra.
- `ControlsFooter` se elimina.
- La nueva `ControlsScreen` se usa desde el menú principal y desde la pausa.

### 8. Configuraciones por defecto

> Actualizado 2026-12-01 (*by Emiliano*): el juego no nombra a otros juegos y la barrida, quitar, presionar y cambiar jugador tienen tecla propia. Vigente: Clásico (WASD), Flechas, Teclado y mouse, Joystick A y Joystick B (ver `src/game/bindings.ts`). Clásico: Espacio patear/quitar, F pase/cambiar, E gambeta/presionar, Q pase largo/barrida, R pase al vacío, C sombrerito (*by Emiliano*, 2026-12-01). La tabla de abajo es la versión anterior.
Las acciones con pelota y, entre paréntesis, sin pelota.

| Acción | Navegador | Haxball (flechas + X) | Haxball (WASD + Espacio) | PES (joystick) | PSO (joystick) | PSO (teclado + mouse) |
|---|---|---|---|---|---|---|
| Mover | WASD | Flechas | WASD | Stick izq. | Stick izq. | WASD |
| Correr | Shift | Shift | Shift | R1 | R2 | Shift |
| Pase (cambiar) | E | Z | E | ✕ | ✕ | Clic derecho |
| Patear (quitar) | Espacio | X | Espacio | □ | R1 | Clic izquierdo |
| Pase largo | Q | A | Q | ○ | ○ | Q |
| Pase al vacío | R | S | R | △ | △ | E |
| Gambeta (presionar) | F | C | F | R2 | □ | F |
| Sombrerito (barrida) | C | V | C | L1 | L1 | Espacio |
| Menú | Escape | Escape | Escape | Start | Start | Escape |

Las de Haxball respetan lo esencial de ese juego (moverse y patear con una sola tecla). Las
acciones extra quedan en teclas cercanas a la mano libre.

### 9. Tests
- `tests/engine.test.ts` pasa al nuevo `InputState`.
- Se suman tests de pase largo, pase al vacío y apuntado.
- `tests/bindings.test.ts` (lógica pura, sin navegador) cubre:
  - resolver una configuración con `overrides`;
  - tecla ocupada;
  - restablecer;
  - leer un guardado roto o de otra versión.

## UI Mockups

- Design system revision: 1
- Decision: no (2026-12-01): salteo explícito de la maqueta solo para este cambio, *by Emiliano*:
  "necesito probarlos a los controles, hacé todo y lo testeo". La revisión visual se hace jugando el
  prototipo. La política del proyecto sigue siendo sistema de diseño + maquetas.
- Antecedente: la maqueta y el prototipo de 4 botones en `knowledge-base/entrega/controles/` fueron
  rechazados en teclado (*by Emiliano*, 2026-12-01).
- Approval: pending (prueba jugando por Emiliano)
- Preview: rendered (capturas de la implementación en `mockups/verify/`)
- Visual verify: passed (2026-12-01): sin maqueta aprobada para comparar (salteo pedido). Revisado contra las specs a 1440×900, 390×844 y 844×390: partido sin barra de controles, pantalla de controles, menú de pausa contra la IA y menú online. Sin errores de consola (solo el favicon que ya faltaba). Pendiente: joystick real.

## Risks / Trade-offs

- **[Teclas que no coinciden con lo que la gente espera]** → Las configuraciones son datos fáciles de
  cambiar y cada persona puede reasignar. Emiliano valida la tabla del punto 8 antes de aplicar.
- **[El navegador se queda con teclas como Espacio o las flechas, que hacen scroll]** → Durante el
  partido, `preventDefault` en toda tecla asignada.
- **[Los números de botones varían según el joystick o el navegador]** → Se usa el mapeo
  `standard` de la Gamepad API; si un joystick no lo informa, se avisa en la pantalla de controles.
- **[Apuntar con el mouse cuando el canvas cambia de tamaño]** → La conversión se calcula en cada
  cuadro con el rectángulo actual del canvas.
- **[Cambio del protocolo online]** → Cliente y servidor se publican juntos. Un test del servidor
  valida que entradas mal formadas no rompen la sala.

## Migration Plan

1. Implementar en la rama `feat/controles`, reemplazando el prototipo I J K L. La lógica del motor del
   prototipo se conserva.
2. Si hay que volver atrás, `main` no se tocó: alcanza con no unir la rama.
3. Las configuraciones guardadas son nuevas (`v1`), así que no hay datos previos que migrar.

## Open Questions

- Confirmar con Emiliano las teclas de la tabla del punto 8, sobre todo las de Pro Soccer Online:
  no pude verificar sus controles reales en fuentes públicas. Ajustarlas cambia solo datos.

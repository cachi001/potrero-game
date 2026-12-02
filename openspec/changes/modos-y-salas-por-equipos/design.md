# Design: modos y salas por equipos

## Context

Ver `proposal.md` y las specs en `specs/match/` y `specs/online/`.

Estado actual:
- El motor (`src/game/engine.ts`) crea siempre 5 jugadores por lado con `HOME_FORMATION`/`AWAY_FORMATION`.
- Usa un humano por lado: `activeHomeId`, `activeAwayId` y un `awayHumanInput` opcional en `stepSimulation`.
- `resetPositionsForKickoff` asume 5 jugadores (`idx % 5`).
- El servidor (`server.ts`) modela `Room` con `host` y `guest` fijos y una entrada por lado.
- Corre el motor a 30 Hz por sala y difunde el estado a ambos clientes.
- El lobby está en `TitleScreen.tsx`.

## Goals / Non-Goals

**Goals:**
- El motor acepta N controladores humanos por equipo.
- El servidor es la única autoridad sobre quién ocupa cada lugar.
- El mismo código sirve contra la IA y online.

**Non-Goals:**
- Predicción del lado del cliente.
- Reconexión con el mismo lugar después de recargar la página.
- Más de 10 personas por sala.

## Decisions

### 1. Controladores por jugador en el motor
`SimulationState` gana:
- `mode: '1v1' | '3v3' | '5v5'`;
- `controllers: Record<playerId, controllerId | null>`, donde `null` = IA.

`stepSimulation` recibe `inputs: Record<controllerId, InputState>` en lugar de `homeInput` y
`awayHumanInput`. Las reglas de cambio de jugador (spec `match/player-control`) se aplican en el
motor, porque dependen del estado del partido (quién está cerca de la pelota, quién recibe un pase).
- *Alternativa:* resolverlo en el servidor. Se descarta porque el modo contra la IA también las
  necesita y el motor ya es compartido.

### 2. Formaciones por modo
`FORMATIONS[mode][side]` es una lista de posiciones con rol, y el arquero va primero. `teams.ts`
conserva los 5 integrantes por equipo: en 3 vs 3 se usan el arquero y los dos primeros de campo.
`resetPositionsForKickoff` usa la formación del modo en lugar de `idx % 5`.

### 3. Lugares de la sala
`Room` pasa a:
- `members: Map<clientId, Member>`;
- `slots: Record<'HOME' | 'AWAY', Array<clientId | null>>`, con largo 3 o 5 según el modo;
- `hostId`, `mode` y configuración.

La posición de un lugar coincide con su índice en la formación: lugar 0 = arquero.

Los mensajes nuevos son:
- `room:take_slot {side, index}`;
- `room:switch_team` (durante el partido);
- `room:update_config {mode, pitchId, duration, homeTeam, awayTeam}`.

El servidor responde con un único `room:state` completo después de cada cambio. Es simple y el
estado de una sala es chico.
- *Alternativa:* mandar diferencias. Se descarta porque no hace falta con 10 personas como máximo.

### 4. Concurrencia
Node procesa los mensajes de a uno, así que `room:take_slot` sobre un lugar ocupado se rechaza
sin carreras (spec "Dos personas eligen el mismo lugar a la vez").

### 5. Entradas y difusión
- Cada miembro tiene su `InputState`; el servidor lo pasa al motor por `controllerId`.
- El estado del partido se difunde igual a todos.
- Cada cliente sabe cuál es su jugador por `controllers` y usa eso para destacarlo y para las
  etiquetas de los botones.

### 6. Anfitrión
Si el anfitrión sale, pasa a ser anfitrión el miembro que entró más temprano. La sala se cierra solo
cuando no queda nadie. Hoy, en cambio, se cierra si sale el anfitrión.

### 7. Lobby en el cliente
El componente `TeamLobby` muestra dos mini canchas, que reutilizan el dibujo de `PitchMiniPreview` de
`TitleScreen.tsx`, con fichas tocables por lugar. El selector de modo está en el menú principal,
tanto contra la IA como en online.

## UI Mockups

- Design system revision: 1
- Decision: no (2026-12-01): salteo explícito pedido por Emiliano ("por qué no implementaste todo lo que te pedí"), para probarlo jugando.
- Approval: pending (prueba jugando por Emiliano)
- Preview: rendered (capturas de la implementación en `mockups/verify/`)
- Visual verify: passed (2026-12-01): sala 3 vs 3 con 4 navegadores (elegir lugar, arquero humano, empezar), partido con apodos, menú online con "Cambiar de equipo" y cambio efectivo, 3 vs 3 contra la IA. Sin errores de consola.

## Risks / Trade-offs

- **[Ancho de banda con 10 jugadores a 30 Hz]** → Se dejan de mandar partículas y textos flotantes
  en cada estado: se generan del lado del cliente a partir de los eventos. Se mide el tamaño del
  mensaje en un test.
- **[El arquero humano sale del arco y deja el arco vacío]** → Es una decisión de juego (*by
  Emiliano*: "se puede mover libremente"). No se agrega ninguna restricción.
- **[Entrar a mitad de partido confunde a quien entra]** → Se lo ubica en un jugador de la IA del
  equipo con menos personas y se le muestra un aviso con su equipo.
- **[Cambio grande en el motor]** → Antes de tocar el lobby, los tests actuales y los nuevos (modos,
  controladores, reglas de cambio) tienen que pasar.

## Migration Plan

1. Motor primero, con tests.
2. Servidor y protocolo.
3. Cliente: lobby, pausa y apodos.

Todo en una rama propia que parte de la de controles ya unida. Si algo falla, `main` queda como
está hasta unir.

## Open Questions

- Tamaño de las canchas en 3 vs 3: se mantiene la misma cancha. Si se siente muy grande, achicarla
  es un ajuste de datos que no cambia las specs.

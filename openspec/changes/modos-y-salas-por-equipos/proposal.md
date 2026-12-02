# Proposal: modos y salas por equipos

## Why

Hoy el online es solo 1 vs 1. El que crea la sala es local y el que entra es visitante, sin elegir;
un tercero recibe "La sala ya está llena" (probado el 2026-12-01). Emiliano quiere jugar con más
amigos, con varios modos y con salas donde cada persona elige equipo y posición, como en los juegos de
fútbol online por equipos (decisiones *by Emiliano* en `knowledge-base/entrega/controles.md`).

## What Changes

- **Modos de juego:**
  - **1 vs 1:** una persona por equipo, compañeros manejados por la IA. Es el modo actual.
  - **3 vs 3:** 3 jugadores por equipo, arquero incluido, con formación propia.
  - **5 vs 5:** 5 por equipo, como el partido actual.

  Contra la IA se puede elegir 3 vs 3 o 5 vs 5 además de la cantidad normal.
- **Sala tipo lobby.** Muestra dos mapas de la cancha, uno por equipo, con un lugar por posición:
  - cada persona toca la posición que quiere en el equipo que quiere;
  - los lugares libres los juega la IA;
  - se puede cambiar de lugar o de equipo antes de empezar;
  - el que creó la sala elige modo, cancha, duración y escudos, y empieza el partido.
- **Cada persona controla su jugador.** Si elige arquero, lo maneja libremente.
- **Cambio de jugador:**
  - en 1 vs 1 y 3 vs 3, quien está solo en su equipo va cambiando entre sus compañeros de la IA;
  - en 3 vs 3, si los 3 de un equipo son personas, nadie cambia;
  - en 5 vs 5, cada persona puede cambiar a cualquier compañero de la IA, aunque haya otras
    personas en su equipo;
  - nunca se toma un jugador que maneja otra persona.
- **Cambiar de equipo desde el menú de pausa** durante el partido, si hay un lugar libre en el otro
  equipo y el modo lo permite. En 1 vs 1 no se permite. El jugador que deja pasa a la IA.
- **Entrar a mitad de partido.** Si una sala en juego tiene lugares de la IA, una persona puede
  entrar y tomar uno.
- **BREAKING (protocolo online):** los mensajes de sala cambian para soportar varios jugadores,
  equipos y lugares.

Fuera de alcance:
- Cuentas de usuario, ranking y chat de voz.
- Más de 10 personas por sala.
- Espectadores.

## Capabilities

### New Capabilities
- `match/game-modes`: modos 1 vs 1, 3 vs 3 y 5 vs 5 (formaciones, cantidad de jugadores) contra la IA y online.
- `online/team-lobby`: sala con lugares por equipo y posición, elección y cambio de lugar, configuración del anfitrión, entrada a mitad de partido.
- `match/player-control`: qué jugador controla cada persona, reglas de cambio de jugador según el modo y cambio de equipo durante el partido.

### Modified Capabilities
<!-- Las specs de controles-personalizables (match/pause-menu) aún no están archivadas; el cambio de equipo desde la pausa se especifica en match/player-control. -->

## Impact

- **Motor:** `src/game/engine.ts`, `types.ts` y `teams.ts`.
  - Formaciones por modo.
  - Equipos de 3 o 5.
  - Reemplazar `activeHomeId`/`activeAwayId` por un mapa jugador → controlador (persona o IA).
- **Servidor:** `server.ts`.
  - Salas de hasta 10 personas, lugares y protocolo nuevo.
  - Una entrada por persona.
- **Cliente:**
  - `onlineClient.ts`;
  - `TitleScreen.tsx`, con el lobby nuevo de dos mapas de cancha;
  - menú de pausa, para cambiar de equipo;
  - `renderer.ts`, para mostrar el nombre de cada persona sobre su jugador.
- **Diseño:** requiere maquetas aprobadas: selector de modo, lobby y cambio de equipo.
- **Orden:** depende de `controles-personalizables` (menú de pausa y nuevo `InputState`) y conviene
  hacerlo después de `ia-rival-colectiva` (IA para cualquier tamaño de equipo).

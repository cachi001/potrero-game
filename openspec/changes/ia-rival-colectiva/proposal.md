# Proposal: IA rival colectiva

## Why

Hoy solo presiona el jugador de la IA que está más cerca de la pelota. El resto vuelve a una posición
fija y se queda "dando vueltas" en su zona, sin presionar ni desmarcarse (observado *by Emiliano*,
2026-12-01). El partido se siente vacío y fácil de leer. Además, las decisiones al azar de la IA
dependen de los cuadros por segundo: en un monitor de 144 Hz remata y gambetea más seguido que en
uno de 60 Hz, y en el servidor online (30 Hz) mucho menos.

## What Changes

- **Roles tácticos por jugada.** En cada momento, cada jugador de la IA tiene un rol: presionar a quien
  tiene la pelota, cerrar la línea de pase más peligrosa, cubrir el espacio o marcar a un rival.
  Cuando su equipo ataca: apoyar al que lleva la pelota, picar al espacio o abrirse por la banda.
- **Presión según la dificultad.** En Campeones, la IA presiona más alto y con dos jugadores; en
  Amistoso, con menos intensidad.
- **Desmarques.** Los compañeros de quien tiene la pelota buscan espacios libres de rivales y líneas
  de pase limpias, en lugar de quedarse en una posición fija.
- **La IA usa las acciones nuevas** cuando estén disponibles: quite y pases largos o al vacío.
- **Decisiones independientes de los cuadros por segundo.** Las probabilidades de rematar, gambetear
  y pasar se expresan por segundo, así la IA se comporta igual a 30, 60 o 144 Hz.
- La IA de los compañeros del humano usa la misma lógica, así acompaña mejor.

Fuera de alcance: aprendizaje automático, estilos de juego distintos por equipo y formaciones para
3 vs 3 (las define `modos-y-salas-por-equipos`; esta IA debe funcionar con cualquier cantidad de jugadores).

## Capabilities

### New Capabilities
- `match/ai-teamplay`: comportamiento colectivo de los jugadores controlados por la IA (presión, coberturas, desmarques) y su independencia de los cuadros por segundo.

### Modified Capabilities
<!-- No hay specs previas en el proyecto. -->

## Impact

- `src/game/engine.ts`: `updateOutfieldAI` se reemplaza por asignación de roles por equipo + comportamiento por rol. Puede separarse en `src/game/ai.ts`.
- `tests/engine.test.ts` y tests nuevos de IA (sin navegador).
- Sin cambios de interfaz ni de protocolo online.
- Conviene aplicarlo después de `controles-personalizables` (usa el quite y los pases nuevos), pero no depende de él para funcionar.

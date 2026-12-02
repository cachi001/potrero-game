# Design: IA rival colectiva

## Context

Ver `proposal.md`. Hoy `updateOutfieldAI` (`src/game/engine.ts`) decide **por jugador**:
- si es el más cercano de su equipo a la pelota, va hacia ella;
- si no, vuelve a `homeX/homeY` corrido según dónde esté la pelota.

Los arqueros tienen su propia lógica (`updateGoalkeeperAI`), que no cambia. Las decisiones con azar
usan `Math.random() < p` en cada paso, por lo que dependen de los cuadros por segundo.

## Goals / Non-Goals

**Goals:** comportamiento colectivo legible, barato en CPU (corre en el servidor por sala), testeable
sin navegador y sin depender del tamaño del equipo.

**Non-Goals:** búsqueda de caminos, aprendizaje y estilos por equipo.

## Decisions

### 1. Asignación de roles por equipo, una vez por paso
Una función `assignRoles(sim, side)` reparte roles entre los jugadores de campo que controla la IA,
ordenados por costo (distancia al punto objetivo de cada rol).
- **Defendiendo:** `PRESS` al más cercano a quien lleva la pelota; `CUT_PASS` al siguiente (salvo
  en Amistoso); el resto `MARK` (al rival libre más peligroso) o `COVER` (espacio entre la pelota y
  el arco propio).
- **Atacando:** `SUPPORT` cerca de quien lleva la pelota; el resto `RUN` (al espacio delante de la
  línea de la pelota) o `WIDTH` (abrirse a la banda libre).

Los jugadores controlados por humanos quedan fuera del reparto.
- *Alternativa:* comportamiento individual con más reglas. Se descarta porque sin coordinar, varios
  jugadores toman la misma decisión y se amontonan, que es justo el problema actual.

### 2. Histéresis en los roles
Un jugador solo cambia de rol si el nuevo costo mejora un 20 % o pasaron 0,4 s, para que no "tiemble"
entre roles en cada paso.

### 3. Puntaje de espacios libres para desmarcarse
Para `RUN` y `WIDTH` se evalúan unos 8 puntos candidatos. Cada uno se puntúa por:
- distancia a los rivales;
- si la línea de pase desde la pelota está libre (distancia de cada rival al segmento);
- avance hacia el arco.

Cuesta poco: 8 puntos por jugador, con equipos de 5 como máximo.

### 4. Probabilidades por segundo
Cada decisión con azar pasa a `chance(ratePerSecond, dt) = 1 - exp(-rate · dt)`. Los valores actuales
se convierten tomando 60 Hz como referencia, así el comportamiento a 60 Hz casi no cambia.

### 5. Dificultad como parámetros
Un objeto por dificultad define:
- cuántos jugadores presionan;
- la altura de la presión (en qué parte de la cancha empiezan a presionar);
- la velocidad;
- las tasas de remate y gambeta.

Así se ajusta con datos y no con código.

### 6. Tests
Los tests son determinísticos, con `Math.random` sembrado como en `tests/engine.test.ts`:
- presión con dos jugadores en Barrial;
- todos los jugadores se mueven al cambiar la pelota de banda;
- desmarque con línea de pase libre;
- equipo de dos jugadores de campo;
- tasa de remates similar a 30 y 144 pasos por segundo, promediando muchas simulaciones cortas.

## UI Mockups

- Decision: no (no UI)

## Risks / Trade-offs

- **[La IA queda demasiado difícil]** → Los parámetros por dificultad se ajustan con Emiliano jugando. Amistoso conserva una sola presión.
- **[Costo en el servidor con muchas salas]** → El reparto es O(n²) con n ≤ 5 por equipo; se mide en el test de partido completo.
- **[Los compañeros del humano le "roban" la pelota]** → Con `SUPPORT` mantienen distancia mínima y nunca toman el rol `PRESS` sobre su propio compañero.

## Migration Plan

Reemplazo directo de `updateOutfieldAI`. Si no convence, se revierte la rama del cambio sin afectar al resto.

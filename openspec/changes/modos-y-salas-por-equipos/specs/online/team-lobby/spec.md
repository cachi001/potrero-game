# Spec Delta

## Purpose

Define la sala online donde varias personas se juntan antes de un partido: cómo eligen equipo y
posición en dos mapas de la cancha, qué configura el anfitrión y cómo se entra a una sala en juego.

## ADDED Requirements

### Requirement: Crear y entrar a una sala
Una persona SHALL poder crear una sala, que tiene un código para compartir, y otras SHALL poder entrar con ese código o desde la lista de salas abiertas, hasta el máximo de personas del modo.

#### Scenario: Entra una tercera persona en 3 vs 3
- **WHEN** una sala 3 vs 3 tiene 2 personas y entra una tercera con el código
- **THEN** la tercera persona queda dentro de la sala

#### Scenario: Sala completa
- **WHEN** una sala ya tiene a todas las personas que admite su modo y alguien intenta entrar
- **THEN** la sala le avisa que está completa

### Requirement: Dos mapas de cancha con lugares
La sala SHALL mostrar un mapa de la cancha por equipo, con un lugar por posición. Cada lugar SHALL indicar si está libre (lo juega la IA) o qué persona lo ocupa.

#### Scenario: Ver los lugares
- **WHEN** una persona entra a una sala 5 vs 5
- **THEN** ve dos mapas de cancha con 5 lugares cada uno: arquero y cuatro de campo, cada uno libre u ocupado

### Requirement: Elegir equipo y posición
Cada persona SHALL elegir un lugar libre de cualquier equipo tocándolo, y SHALL poder cambiar a otro lugar libre antes de que empiece el partido. Un lugar SHALL tener como máximo una persona.

#### Scenario: Elegir arquero del visitante
- **WHEN** una persona toca el lugar libre de arquero del equipo visitante
- **THEN** ese lugar pasa a estar ocupado por ella y todos lo ven actualizado

#### Scenario: Dos personas eligen el mismo lugar a la vez
- **WHEN** dos personas tocan el mismo lugar libre casi al mismo tiempo
- **THEN** lo obtiene solo la primera y la otra sigue en su lugar anterior

### Requirement: Lugar inicial al entrar
Al entrar a una sala, la persona SHALL quedar en un lugar libre del equipo con menos personas. Si no hay lugares libres, no SHALL poder entrar.

#### Scenario: Equipos parejos
- **WHEN** el local tiene 2 personas, el visitante 1 y entra alguien nuevo
- **THEN** queda en un lugar libre del visitante

### Requirement: Configuración del anfitrión
La persona que creó la sala SHALL elegir modo, cancha, duración y escudo de cada equipo, y SHALL ser la única que puede empezar el partido. Si el anfitrión sale, otra persona de la sala SHALL pasar a ser anfitrión.

#### Scenario: Cambio de modo con personas de más
- **WHEN** el anfitrión pasa de 5 vs 5 a 3 vs 3 y hay más personas que lugares
- **THEN** la sala no permite el cambio y explica por qué

#### Scenario: Se va el anfitrión
- **WHEN** el anfitrión sale de la sala
- **THEN** la persona que entró primero después de él pasa a ser anfitrión y la sala sigue abierta

### Requirement: Empezar con lugares vacíos
El anfitrión SHALL poder empezar el partido con al menos una persona por equipo en 1 vs 1 y con al menos una persona en total en 3 vs 3 y 5 vs 5. Los lugares vacíos SHALL ser jugados por la IA.

#### Scenario: 2 contra 1
- **WHEN** en 3 vs 3 hay 2 personas en el local y 1 en el visitante y el anfitrión empieza
- **THEN** el partido arranca y la IA juega los lugares vacíos de ambos equipos

### Requirement: Entrar a una sala en juego
Una persona SHALL poder entrar a una sala con el partido en curso si hay lugares de la IA libres, y SHALL tomar uno de ellos sin detener el partido.

#### Scenario: Entrar a mitad de partido
- **WHEN** una sala 5 vs 5 está jugando con 4 personas y entra una quinta
- **THEN** la nueva persona toma el control de un jugador de la IA y el partido sigue

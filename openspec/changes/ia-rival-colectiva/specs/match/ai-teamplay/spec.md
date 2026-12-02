# Spec Delta

## Purpose

Define cómo juegan en conjunto los jugadores que controla la IA, para que el rival presione, cubra
espacios y se desmarque como un equipo en lugar de esperar en posiciones fijas.

## ADDED Requirements

### Requirement: Presión con más de un jugador
Cuando el rival tiene la pelota, la IA SHALL mandar a un jugador a presionar a quien la lleva y a otro a cerrar la línea de pase más cercana. En dificultad Amistoso SHALL presionar un solo jugador.

#### Scenario: Presión en Barrial
- **WHEN** el humano lleva la pelota en su mitad en dificultad Barrial
- **THEN** un jugador rival va hacia él y otro se ubica entre él y su compañero más cercano

### Requirement: Ningún jugador queda quieto sin función
Mientras la pelota está en juego, cada jugador de campo de la IA SHALL tener un rol activo (presionar, cerrar pase, marcar, cubrir, apoyar o desmarcarse) y SHALL moverse cuando la jugada cambia.

#### Scenario: El equipo acompaña la jugada
- **WHEN** la pelota pasa de una banda a la otra
- **THEN** todos los jugadores de campo de la IA cambian de posición acompañando la jugada

### Requirement: Altura de la presión según dificultad
La IA SHALL presionar más arriba en la cancha cuanto mayor sea la dificultad.

#### Scenario: Presión alta en Campeones
- **WHEN** el arquero humano tiene la pelota en dificultad Campeones
- **THEN** al menos un rival se acerca a presionar dentro de la mitad del humano

### Requirement: Desmarque en ataque
Cuando un compañero de la IA tiene la pelota, los demás SHALL moverse hacia espacios sin rivales cercanos y con línea de pase libre.

#### Scenario: Opción de pase libre
- **WHEN** un jugador de la IA lleva la pelota y es presionado
- **THEN** al menos un compañero suyo tiene una línea de pase sin rivales en el medio

### Requirement: Comportamiento independiente de los cuadros por segundo
La frecuencia de remates, gambetas y pases de la IA SHALL ser la misma (con un margen estadístico) a 30, 60 y 144 pasos de simulación por segundo.

#### Scenario: Mismo partido a distinta frecuencia
- **WHEN** se simulan muchos partidos iguales a 30 y a 144 pasos por segundo
- **THEN** la cantidad media de remates por minuto de la IA es similar en ambos casos

### Requirement: Funciona con cualquier tamaño de equipo
La IA SHALL repartir roles entre los jugadores de campo que controle, sean uno o varios, sin depender de que el equipo tenga 5 jugadores.

#### Scenario: Equipo corto
- **WHEN** la IA controla solo dos jugadores de campo de un equipo
- **THEN** uno presiona o apoya y el otro cubre, sin dejar errores

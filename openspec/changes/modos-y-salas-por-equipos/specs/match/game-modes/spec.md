# Spec Delta

## Purpose

Define los modos de partido disponibles (1 vs 1, 3 vs 3 y 5 vs 5), cuántos jugadores tiene cada
equipo y cómo se elige el modo contra la IA y en una sala online.

## ADDED Requirements

### Requirement: Modos disponibles
El juego SHALL ofrecer los modos 1 vs 1, 3 vs 3 y 5 vs 5. En 3 vs 3 cada equipo SHALL tener 3 jugadores y en 1 vs 1 y 5 vs 5 SHALL tener 5. En todos los modos cada equipo SHALL tener un arquero.

#### Scenario: Partido 3 vs 3
- **WHEN** se empieza un partido en modo 3 vs 3
- **THEN** cada equipo tiene un arquero y dos jugadores de campo

#### Scenario: Partido 1 vs 1
- **WHEN** se empieza un partido en modo 1 vs 1
- **THEN** cada equipo tiene 5 jugadores y una sola persona por equipo

### Requirement: Personas por equipo según el modo
En 1 vs 1 cada equipo SHALL admitir una persona. En 3 vs 3 y 5 vs 5 cada equipo SHALL admitir hasta tantas personas como jugadores tenga.

#### Scenario: Cupo lleno en 1 vs 1
- **WHEN** un equipo de una sala 1 vs 1 ya tiene una persona y otra intenta sumarse a ese equipo
- **THEN** la sala no se lo permite e indica que ese equipo está completo

### Requirement: Formación por modo
Al empezar y después de cada gol, los jugadores SHALL ubicarse en la formación de su modo, con el arquero en su arco.

#### Scenario: Saque después de un gol en 3 vs 3
- **WHEN** se convierte un gol en un partido 3 vs 3
- **THEN** los 6 jugadores vuelven a la formación de 3 vs 3 para el saque del medio

### Requirement: Modo contra la IA
En el partido contra la IA, la persona SHALL poder elegir 1 vs 1, 3 vs 3 o 5 vs 5. La IA SHALL manejar a todos los jugadores que la persona no controla.

#### Scenario: Elegir 3 vs 3 contra la IA
- **WHEN** la persona elige 3 vs 3 en "Contra la IA" y empieza
- **THEN** juega un partido de 3 contra 3 donde la IA maneja a su compañero de campo, a su arquero y al rival

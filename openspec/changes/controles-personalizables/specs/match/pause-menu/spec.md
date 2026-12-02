# Spec Delta

## Purpose

Define el menú que se abre durante un partido y dónde se consultan los controles, de modo que la
pantalla de juego quede limpia y un partido online no se detenga por el menú de una persona.

## ADDED Requirements

### Requirement: Sin controles en pantalla durante el partido
En escritorio, la pantalla del partido SHALL mostrar solo el marcador y la cancha, sin una barra de controles.

#### Scenario: Partido en la compu
- **WHEN** una persona juega un partido en una pantalla de escritorio
- **THEN** no ve ninguna barra ni leyenda de controles debajo de la cancha

### Requirement: Abrir el menú
Durante un partido, la tecla Escape, el botón Start del joystick y el botón de menú del marcador SHALL abrir el menú de pausa, y volver a usarlos SHALL cerrarlo.

#### Scenario: Abrir y cerrar con Escape
- **WHEN** la persona aprieta Escape durante el partido y luego otra vez
- **THEN** el menú se abre y después se cierra

### Requirement: Opciones del menú
El menú SHALL ofrecer seguir, ver y cambiar los controles, y salir al menú principal. Contra la IA SHALL ofrecer además reiniciar el partido.

#### Scenario: Ver controles desde la pausa
- **WHEN** la persona elige "Controles" en el menú de pausa
- **THEN** ve la pantalla de controles y, al volver, regresa al menú de pausa

### Requirement: Pausa contra la IA
En un partido contra la IA, abrir el menú SHALL detener el reloj y el juego hasta cerrarlo.

#### Scenario: Pausa en partido contra la IA
- **WHEN** la persona abre el menú durante un partido contra la IA
- **THEN** el reloj y los jugadores quedan quietos hasta que lo cierra

### Requirement: Menú en online sin pausa
En un partido online, abrir el menú SHALL dejar el partido corriendo para todos. Mientras el menú esté abierto, el jugador de esa persona SHALL quedarse quieto y no hacer acciones.

#### Scenario: Menú abierto en online
- **WHEN** una persona abre el menú durante un partido online
- **THEN** el reloj sigue corriendo para los dos y el jugador de esa persona se detiene

#### Scenario: Volver al partido online
- **WHEN** la persona cierra el menú
- **THEN** vuelve a controlar a su jugador

### Requirement: Controles desde el menú principal
El menú principal SHALL tener una pantalla "Controles" que muestre qué tecla o botón hace cada acción con y sin pelota, con las mismas opciones de configuración que la pausa.

#### Scenario: Consultar controles antes de jugar
- **WHEN** la persona entra a "Controles" desde el menú principal
- **THEN** ve cada acción con su tecla o botón y su efecto con y sin pelota

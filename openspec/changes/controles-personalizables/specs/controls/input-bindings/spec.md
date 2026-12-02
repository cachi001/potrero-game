# Spec Delta

## Purpose

Permite que cada persona juegue cómoda: elegir una configuración por defecto, reasignar cualquier acción a teclado, mouse o joystick, y conservar
esa elección.

## ADDED Requirements

### Requirement: Configuraciones por defecto
El juego SHALL ofrecer estas configuraciones por defecto: Clásico (WASD), Flechas, Teclado y mouse, Joystick A y Joystick B. Cada una SHALL asignar todas las acciones del jugador. El juego no SHALL nombrar ni hacer referencia a otros juegos.

#### Scenario: Elegir una configuración
- **WHEN** la persona elige "Flechas" en la pantalla de controles
- **THEN** se mueve con las flechas y patea con X en el siguiente partido

### Requirement: Configuración inicial
La primera vez que alguien juega, el juego SHALL usar la configuración Clásico (WASD) para teclado y Joystick A para joystick.

#### Scenario: Primera vez
- **WHEN** una persona sin configuración guardada empieza un partido
- **THEN** el teclado usa la configuración Clásico (WASD)

### Requirement: Reasignar una acción
La persona SHALL poder asignar cualquier acción a otra tecla, botón del mouse o botón del joystick, desde la pantalla de controles.

#### Scenario: Cambiar la tecla de patear
- **WHEN** la persona elige la acción patear, toca "cambiar" y aprieta la tecla F
- **THEN** patear queda asignado a F

#### Scenario: Cancelar la reasignación
- **WHEN** la persona está esperando una tecla nueva y aprieta Escape
- **THEN** la asignación anterior no cambia

### Requirement: Teclas repetidas
Si una tecla nueva ya estaba asignada a otra acción que puede usarse al mismo tiempo, el juego SHALL avisarlo y SHALL dejar esa otra acción sin asignar en lugar de tener dos acciones en la misma tecla.

#### Scenario: Con y sin pelota pueden compartir tecla
- **WHEN** la persona asigna a la barrida la tecla de patear
- **THEN** patear conserva su tecla, porque una se usa con pelota y la otra sin pelota

#### Scenario: Tecla ocupada
- **WHEN** la persona asigna a pase la tecla que tenía patear
- **THEN** el juego muestra que patear quedó sin tecla

### Requirement: Volver a la configuración por defecto
La persona SHALL poder deshacer sus cambios y volver a la configuración por defecto elegida.

#### Scenario: Restablecer
- **WHEN** la persona toca "Restablecer"
- **THEN** todas las acciones vuelven a las teclas de la configuración elegida

### Requirement: Guardar la elección
La configuración elegida y las reasignaciones SHALL guardarse en el navegador y SHALL seguir vigentes al volver a abrir el juego. Si no se pueden guardar, el juego SHALL seguir funcionando con la configuración inicial.

#### Scenario: Volver otro día
- **WHEN** la persona cambia sus controles, cierra el juego y lo vuelve a abrir
- **THEN** sus controles siguen como los dejó

#### Scenario: Navegador sin almacenamiento
- **WHEN** el navegador no permite guardar datos
- **THEN** el juego arranca con la configuración inicial, sin errores

### Requirement: Joystick
El juego SHALL reconocer un joystick estándar (PlayStation o Xbox) conectado, moverse con el stick izquierdo y usar la configuración de joystick elegida para los botones.

#### Scenario: Conectar un joystick
- **WHEN** la persona conecta un joystick y mueve el stick izquierdo durante el partido
- **THEN** su jugador se mueve en esa dirección

### Requirement: Teclado y joystick a la vez
Teclado y joystick SHALL poder usarse en el mismo partido sin que uno anule al otro.

#### Scenario: Cambiar de dispositivo en el partido
- **WHEN** la persona se mueve con el teclado y después con el joystick
- **THEN** ambos mueven a su jugador

### Requirement: Controles táctiles
En pantallas táctiles, el juego SHALL mostrar un joystick y botones para las acciones principales. La asignación táctil no SHALL ser personalizable en este cambio.

#### Scenario: Jugar en el celular
- **WHEN** alguien juega desde un celular
- **THEN** ve el joystick y los botones de acción sobre la cancha

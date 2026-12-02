# Spec Delta

## Purpose

Define qué jugador controla cada persona durante el partido, cuándo puede pasar a controlar a otro
compañero según el modo y cómo cambia de equipo, sin quitarle nunca el control a otra persona.

## ADDED Requirements

### Requirement: Cada persona controla su propio jugador
Cada persona SHALL controlar un único jugador a la vez, empezando por el de la posición que eligió. El jugador de una persona SHALL responder solo a esa persona.

#### Scenario: Arquero humano
- **WHEN** una persona eligió el lugar de arquero
- **THEN** controla al arquero y puede moverlo libremente por la cancha

### Requirement: Nunca tomar un jugador de otra persona
Ninguna acción de cambio de jugador SHALL dar a una persona el control de un jugador que controla otra persona.

#### Scenario: Cambio con compañero humano cerca
- **WHEN** una persona cambia de jugador y el compañero más cercano a la pelota lo maneja otra persona
- **THEN** pasa al compañero de la IA más cercano a la pelota

### Requirement: Cambio de jugador en 1 vs 1 y 3 vs 3
En 1 vs 1 y 3 vs 3, una persona SHALL poder cambiar entre compañeros de la IA solo si es la única persona de su equipo.

#### Scenario: Solo en su equipo en 3 vs 3
- **WHEN** en 3 vs 3 una persona es la única de su equipo y cambia de jugador
- **THEN** pasa a controlar al compañero de la IA más cercano a la pelota

#### Scenario: Equipo completo de personas en 3 vs 3
- **WHEN** en 3 vs 3 los tres jugadores de un equipo son personas y una intenta cambiar de jugador
- **THEN** sigue controlando al mismo jugador

#### Scenario: Dos personas en el mismo equipo en 3 vs 3
- **WHEN** en 3 vs 3 hay dos personas en un equipo y una intenta cambiar de jugador
- **THEN** sigue controlando al mismo jugador

### Requirement: Cambio de jugador en 5 vs 5
En 5 vs 5, cualquier persona SHALL poder cambiar a un compañero de la IA, aunque haya otras personas en su equipo.

#### Scenario: Cambio en 5 vs 5 con compañeros humanos
- **WHEN** en 5 vs 5 un equipo tiene 3 personas y una cambia de jugador
- **THEN** pasa al compañero de la IA más cercano a la pelota

### Requirement: Recibir un pase cambia el control
Cuando una persona puede cambiar de jugador según las reglas de su modo y un compañero de la IA recibe su pase, esa persona SHALL pasar a controlar al receptor.

#### Scenario: Pase a un compañero de la IA
- **WHEN** una persona sola en su equipo pasa la pelota a un compañero de la IA
- **THEN** pasa a controlar al compañero que recibe

### Requirement: El jugador que se libera vuelve a la IA
Cuando una persona deja un jugador porque cambia de jugador, de equipo o sale de la sala, ese jugador SHALL pasar a ser controlado por la IA en el mismo momento.

#### Scenario: Una persona sale a mitad de partido
- **WHEN** una persona se desconecta durante el partido
- **THEN** su jugador sigue jugando manejado por la IA y el partido no se detiene

### Requirement: Cambiar de equipo durante el partido
En 3 vs 3 y 5 vs 5, una persona SHALL poder cambiar de equipo desde el menú de pausa si el otro equipo tiene un jugador manejado por la IA. En 1 vs 1 la opción no SHALL estar disponible.

#### Scenario: Cambio de equipo con lugar libre
- **WHEN** en 5 vs 5 una persona elige "Cambiar de equipo" y el otro equipo tiene jugadores de la IA
- **THEN** pasa a controlar uno de esos jugadores y su jugador anterior queda para la IA

#### Scenario: Otro equipo completo
- **WHEN** el otro equipo no tiene jugadores de la IA
- **THEN** la opción "Cambiar de equipo" aparece deshabilitada con el motivo

### Requirement: Identificar a cada persona en la cancha
Sobre cada jugador controlado por una persona SHALL verse su apodo. El propio jugador SHALL distinguirse del de las demás personas.

#### Scenario: Ver a los compañeros humanos
- **WHEN** en un partido 5 vs 5 hay tres personas en un equipo
- **THEN** cada una ve su propio jugador destacado y los apodos de las otras dos sobre sus jugadores

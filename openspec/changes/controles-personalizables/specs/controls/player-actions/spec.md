# Spec Delta

## Purpose

Define qué acciones tiene el jugador humano durante el partido y qué hace cada una con y sin la
pelota, sin importar en qué tecla o botón esté asignada.

## ADDED Requirements

### Requirement: Acciones disponibles
El juego SHALL ofrecer al jugador humano estas acciones: mover, correr, pase, pase largo, pase al vacío, patear, gambeta y sombrerito. Cada acción SHALL poder asignarse a un control y SHALL funcionar igual en partidos contra la IA y online.

#### Scenario: Misma acción en cualquier modo
- **WHEN** el jugador usa la acción patear con la pelota en un partido contra la IA y en uno online
- **THEN** en ambos casos su jugador remata hacia el arco rival

### Requirement: Acciones sin pelota con control propio
Sin la pelota, el jugador SHALL tener cuatro acciones propias, cada una con su tecla visible en la pantalla de controles: cambiar jugador, quitar, presionar y barrida. Por defecto comparten tecla con una acción con pelota (pase, patear, gambeta, sombrerito).

#### Scenario: Pase sin pelota cambia de jugador
- **WHEN** el jugador usa pase sin tener la pelota
- **THEN** pasa a controlar al compañero de campo más cercano a la pelota

#### Scenario: Patear sin pelota quita
- **WHEN** el jugador usa patear sin tener la pelota
- **THEN** su jugador hace un pique corto hacia la pelota

### Requirement: Patear con carga de potencia
Con la pelota, mantener patear SHALL cargar la potencia y soltar SHALL rematar hacia el arco rival. Un remate SHALL dispararse solo si la acción empezó con la pelota en los pies.

#### Scenario: Remate cargado
- **WHEN** el jugador mantiene patear con la pelota y lo suelta
- **THEN** remata hacia el arco rival con más potencia cuanto más tiempo mantuvo

#### Scenario: Robar con patear apretado no remata
- **WHEN** el jugador roba la pelota mientras mantiene patear y después lo suelta
- **THEN** no remata y conserva la pelota

### Requirement: Quite efectivo
Un quite o una barrida que llega a la pelota de un rival SHALL quitársela, salvo que el rival esté haciendo una gambeta en ese momento.

#### Scenario: Quite que llega
- **WHEN** el jugador quita y alcanza la pelota que lleva un rival que no está gambeteando
- **THEN** pasa a tener la pelota

#### Scenario: La gambeta protege
- **WHEN** el jugador quita a un rival que está en medio de una gambeta
- **THEN** el rival conserva la pelota

### Requirement: Barrida con riesgo
La barrida SHALL llegar más lejos que el quite. Si termina sin tocar la pelota, el jugador SHALL quedar en el piso un momento sin poder moverse.

#### Scenario: Barrida fallada
- **WHEN** la barrida termina sin alcanzar la pelota
- **THEN** el jugador queda sin control durante medio segundo aproximadamente

### Requirement: Espera entre quites
Después de un quite o una barrida, el jugador SHALL esperar un momento antes de poder hacer otro.

#### Scenario: Quite repetido
- **WHEN** el jugador intenta quitar de nuevo inmediatamente después de un quite
- **THEN** el segundo quite no se ejecuta hasta que termine la espera

### Requirement: Presionar
Mientras se mantiene presionar sin pelota, el jugador controlado SHALL ir solo hacia la pelota y SHALL dejar de hacerlo al soltar.

#### Scenario: Presión automática
- **WHEN** el jugador mantiene presionar sin pelota
- **THEN** su jugador se mueve hacia la pelota sin que tenga que dirigirlo

### Requirement: Gambeta según movimiento
Con la pelota, gambeta SHALL hacer bicicleta si el jugador se está moviendo y ruleta si está quieto.

#### Scenario: Gambeta en movimiento
- **WHEN** el jugador usa gambeta con la pelota mientras se mueve
- **THEN** hace una bicicleta

#### Scenario: Gambeta quieto
- **WHEN** el jugador usa gambeta con la pelota sin moverse
- **THEN** hace una ruleta

### Requirement: Pase largo
Con la pelota, pase largo SHALL mandar la pelota elevada a un compañero alejado en la dirección apuntada.

#### Scenario: Pase largo a un compañero lejano
- **WHEN** el jugador usa pase largo apuntando hacia un compañero alejado
- **THEN** la pelota viaja por el aire hacia ese compañero

### Requirement: Pase al vacío
Con la pelota, pase al vacío SHALL mandar la pelota por delante del compañero elegido, hacia donde corre.

#### Scenario: Pase al espacio
- **WHEN** el jugador usa pase al vacío hacia un compañero que corre al ataque
- **THEN** la pelota se dirige a un punto por delante de ese compañero

### Requirement: Apuntar con el mouse
En una configuración con mouse, patear, pase, pase largo y pase al vacío SHALL usar como dirección el punto de la cancha donde está el cursor.

#### Scenario: Remate apuntado con el mouse
- **WHEN** el jugador tiene la configuración de teclado + mouse y patea con el cursor sobre un costado del arco
- **THEN** el remate sale hacia ese punto

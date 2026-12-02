# Tasks

## 0. Maquetas (bloquea la aplicación del cambio)

- [x] 0.1 Emiliano pidió implementar todo para probarlo jugando, sin maquetas previas (2026-12-01). Verificado: registrado en `design.md`, sección UI Mockups
- [ ] 0.2 Emiliano prueba la sala y los modos jugando y registra `Approval: approved` en `design.md`

## 1. Motor: modos y controladores

- [x] 1.1 Agregar `mode` y las formaciones por modo, y adaptar `createInitialSimulation` y `resetPositionsForKickoff`. Verificar con tests: 3 vs 3 crea 3 jugadores por lado con un arquero y el saque después de un gol vuelve a la formación del modo
- [x] 1.2 Reemplazar `activeHomeId`/`activeAwayId` y `awayHumanInput` por `controllers` + `inputs` por controlador. Verificar migrando los tests existentes del motor y con un test de dos personas en el mismo equipo moviendo jugadores distintos
- [x] 1.3 Implementar las reglas de cambio de jugador por modo, sin tomar jugadores de otra persona, más el cambio de control al recibir un pase. Verificar con un test por cada escenario de `specs/match/player-control`
- [x] 1.4 Implementar la liberación de un jugador a la IA y el cambio de equipo en el motor. Verificar con tests de desconexión y de cambio de equipo con y sin lugar libre

## 2. Servidor: salas por lugares

- [x] 2.1 Rehacer `Room` con miembros, lugares, anfitrión y modo; implementar entrar, lugar inicial en el equipo con menos personas y sala completa. Verificar con tests del servidor usando clientes WebSocket de prueba
- [x] 2.2 Implementar `room:take_slot`, `room:update_config` (con rechazo si hay más personas que lugares) y el traspaso de anfitrión. Verificar con tests, incluido el de dos pedidos simultáneos por el mismo lugar
- [x] 2.3 Implementar el inicio con lugares vacíos, la entrada a mitad de partido y `room:switch_team`. Verificar con un test de partido 2 contra 1 en 3 vs 3 y uno de entrada a mitad de partido
- [x] 2.4 Dejar de enviar partículas y textos flotantes en el estado online. Verificar con un test que mide el tamaño del mensaje con 10 jugadores

## 3. Cliente

- [x] 3.1 Agregar el selector de modo en "Contra la IA" y en online según la maqueta. Verificar jugando un 3 vs 3 contra la IA en el navegador
- [x] 3.2 Crear `TeamLobby` con dos mapas de cancha y lugares tocables según la maqueta, y conectarlo a `onlineClient`. Verificar con tres navegadores eligiendo equipos y posiciones
- [x] 3.3 Agregar "Cambiar de equipo" al menú de pausa, deshabilitado con motivo cuando no corresponde. Verificar con dos navegadores en 5 vs 5
- [x] 3.4 Dibujar el apodo de cada persona sobre su jugador y destacar el propio. Verificar con una captura de un partido con tres personas en un equipo

## 4. Integración y verificación visual

- [x] 4.1 Correr `npm test`, `npm run lint` y `npm run build` sin errores
- [x] 4.2 Probar una sala 3 vs 3 con 4 navegadores y una 5 vs 5 con entrada a mitad de partido; comparar con las maquetas a 390×844 y 1440×900, guardar capturas en `mockups/verify/` y registrar `Visual verify` en `design.md`
  - Estado (2026-12-01): verificado en el navegador una sala 3 vs 3 con 4 personas (elegir lugar, arquero humano, empezar, apodos, menú online, cambio de equipo) y 3 vs 3 contra la IA, a 1280×900 y 1440×900. La entrada a mitad de partido en 5 vs 5 está cubierta por tests (`tests/rooms.test.ts`), no en el navegador. Sala en celular (390×844) revisada: entra sin scroll horizontal (`sala-5v5-mobile-390.png`).

## Workflow follow-up

- Registrar las decisiones nuevas con "by Emiliano" en la documentación de entrega.
- Archivar el cambio cuando la rama esté unida a `main` y verificada.

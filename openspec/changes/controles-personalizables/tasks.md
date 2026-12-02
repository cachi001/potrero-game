# Tasks

## 0. Maquetas

- [x] 0.1 Emiliano pidió saltear la maqueta de este cambio y probarlo jugando (2026-12-01). Verificado: el salteo quedó registrado en `design.md`, sección UI Mockups
- [ ] 0.2 Emiliano prueba el prototipo jugando, junto con la tabla de teclas (design, punto 8), y registra `Approval: approved` en `design.md`. Verificar que la aprobación quedó registrada con fecha

## 1. Acciones en el motor

- [x] 1.1 Crear `src/game/actions.ts` y cambiar `InputState` a `moveX/moveY`, `held`, `pressed`, `released` y `aim` opcional, adaptando `updateHumanPlayer`, `createEmptyInput` y `clearInputEdges`. Verificar con `npm run lint` y los tests actuales del motor migrados al nuevo formato
- [x] 1.2 Implementar pase largo y pase al vacío en el motor. Verificar con tests nuevos: el largo sale elevado hacia un compañero lejano y el pase al vacío apunta por delante del compañero
- [x] 1.3 Implementar el apuntado (`aim`) para remates y pases. Verificar con un test donde un remate con `aim` en un costado del arco sale en esa dirección
- [x] 1.4 Adaptar el servidor a validar el nuevo `player:input` (acciones conocidas, `move` en [-1, 1], `aim` dentro de la cancha). Verificar con un test que manda entradas mal formadas y comprueba que se ignoran sin romper la sala

## 2. Asignaciones y configuraciones

- [x] 2.1 Crear `src/game/bindings.ts` con las configuraciones por defecto del design (punto 8) y la resolución de perfil + cambios propios. Verificar con `tests/bindings.test.ts`: cada configuración asigna todas las acciones
- [x] 2.2 Implementar reasignación con tecla ocupada y restablecer. Verificar con tests: la acción anterior queda sin asignar y restablecer vuelve a la configuración por defecto
- [x] 2.3 Implementar el guardado en `localStorage` (`potrero5.controls.v1`) con `try/catch`. Verificar con tests de lectura de un guardado roto, de otra versión y sin almacenamiento disponible
- [ ] 2.4 Crear `src/game/inputManager.ts` (teclado, mouse con conversión a coordenadas de la cancha, joystick con mapeo `standard`, unión con OR y entrada neutra con menú abierto) y conectarlo en `App.tsx`, quitando las teclas fijas. Verificar jugando en el navegador con Navegador, Haxball (flechas + X) y un joystick, sin errores en la consola
  - Estado (2026-12-01): implementado; verificado en el navegador con Navegador y Haxball (flechas + X), sin errores. **Falta** probar con un joystick real y el apuntado con mouse de Pro Soccer Online (no hay joystick en la prueba automática): lo prueba Emiliano.

## 3. Menú de pausa y pantalla de controles

- [x] 3.1 Eliminar `ControlsFooter` de la pantalla de partido. Verificar con una captura a 1440×900: no hay barra debajo de la cancha
- [x] 3.2 Crear `ControlsScreen` (elegir configuración, ver acción con y sin pelota, reasignar, restablecer) según la maqueta aprobada y agregarla al menú principal. Verificar en el navegador que una reasignación se mantiene al recargar
- [x] 3.3 Implementar el menú de pausa (seguir, controles, reiniciar solo contra la IA, salir) con Escape, Start y el botón del marcador. Contra la IA detiene el reloj. Verificar en el navegador que el reloj queda quieto
- [x] 3.4 Implementar el menú en online sin pausa: el partido sigue y el jugador de quien abrió el menú queda quieto. Verificar con dos navegadores: el reloj sigue en ambos y el jugador se detiene
- [x] 3.5 Actualizar `HowToPlayModal` y los textos de ayuda a las acciones nuevas. Verificar que no queden referencias a I J K L ni a la barra inferior (`grep`)

## 4. Integración y verificación visual

- [x] 4.1 Correr `npm test`, `npm run lint` y `npm run build` sin errores
- [x] 4.2 Comparar cada pantalla con su maqueta aprobada a 390×844 y 1440×900 (contra la IA y online), guardar las capturas en `mockups/verify/` y registrar `Visual verify` en `design.md` con las diferencias por prioridad

## Workflow follow-up

- Registrar las decisiones nuevas con "by Emiliano" en `knowledge-base/entrega/controles.md`.
- Archivar el cambio cuando la rama esté unida a `main` y verificada.

# Tasks

## 1. Base

- [x] 1.1 Convertir las decisiones con azar a probabilidades por segundo (`chance(rate, dt)`). Verificar con un test que la tasa media de remates de la IA es similar a 30 y a 144 pasos por segundo
- [x] 1.2 Crear los parámetros por dificultad (cantidad de presionantes, altura de presión, velocidad, tasas). Verificar con `npm run lint` y que los tests actuales del motor siguen pasando

## 2. Roles colectivos

- [x] 2.1 Implementar `assignRoles` en defensa (`PRESS`, `CUT_PASS`, `MARK`, `COVER`) con histéresis, excluyendo a los jugadores humanos. Verificar con un test de presión con dos jugadores en Barrial y uno en Amistoso
- [x] 2.2 Implementar los roles en ataque (`SUPPORT`, `RUN`, `WIDTH`) con puntaje de espacios libres. Verificar con un test donde, ante presión, al menos un compañero tiene línea de pase libre
- [x] 2.3 Mover a cada jugador según su rol, reemplazando `updateOutfieldAI`. Verificar con un test donde todos los jugadores de campo de la IA se mueven al cambiar la pelota de banda
- [x] 2.4 Soportar equipos con uno o dos jugadores de campo controlados por la IA. Verificar con un test sin errores ni valores inválidos

## 3. Ajuste jugando

- [ ] 3.1 Jugar un partido por dificultad contra la IA en el navegador y ajustar parámetros con Emiliano. Verificar que el partido completo de los tests sigue sin valores inválidos y registrar los valores elegidos en `design.md`
- [x] 3.2 Correr `npm test`, `npm run lint` y `npm run build` sin errores

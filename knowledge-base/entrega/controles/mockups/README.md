# Maqueta — Controles nuevos (etapa 1)

Design system revision: 1
Decision: yes (2026-12-01)
Approval: pending (prototipo jugable en la rama feat/controles, pedido por el usuario para probarlo antes de aprobar)
Preview: rendered (2026-12-01, previews/controles-desktop-1440.png, previews/controles-mobile-390.png)

## Pantallas y estados

- `controles.html`: tabla de los 4 botones (con y sin pelota) y la pantalla de partido en dos estados: **con pelota** y **sin pelota**.
  - Escritorio (≥1024px): barra inferior con la leyenda de teclas según el contexto.
  - Celular (<1024px): joystick y rombo de 4 botones sobre la cancha.

## Fuentes

- Pedido del usuario: 4 botones estilo joystick de consola; sin pelota, patear pasa a quitar.
- Sistema de diseño aprobado: `design-system/tokens.css` (`--p5-btn-a/b/x/y`).
- Controles actuales: `src/components/MatchHud.tsx` (ControlsFooter), `src/components/MobileControls.tsx` y `src/App.tsx` (teclado).

## Cómo verla

Abrir `controles.html` en el navegador. Necesita `../../../../design-system/` (está en el mismo repo).

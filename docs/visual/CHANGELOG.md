# Historial de cambios visuales

## 26-12-2026 · V0 · Referencia previa

- Origen: `frontend/dist` ya disponible (`index-BEklzcyZ.js`, `index-CzZUISXJ.css`), rutas Playwright interceptadas. Chrome 159.0.8154.59, `es-ES`, escala 1, cinco tamaños. Versión identificada por hashes locales.
- `node artifacts/v0.mjs ensayo`: 98 muestras, sin excepciones de página. Se añadieron la corrección de reglas, el detalle de contraste y los intervalos de animación al script local.
- `node artifacts/v0.mjs antes`: 103 muestras, 206 capturas, 45 análisis axe, cinco mediciones de movimiento. Referencia `artifacts/visual/V0/antes/`. [Resultados](TEST_MATRIX.md) y [métricas](PERFORMANCE.md).
- Resultado: **FALLA** en navegación, lectura, contraste y dimensiones de algunos controles. Se documenta el estado previo; pendiente comparar con las correcciones y validar la integración.
- Revisión para publicación: **BLOQUEADO** el cotejo exacto con los 20 modificados y 3 nuevos comunicados, sin parche previo disponible en el encargo. [Riesgos y relevo](HANDOFF.md).

# Criterios de aceptación visual

Fuente: [referencia V0 y cierres por entrega](../PLAN_REDISENO_VISUAL.md). Las medidas son píxeles CSS al 100 %. Cualquier excepción exige justificación visual. Una captura estática no acredita interacción.

| ID | Comprobación para aceptar | Situación observada en V0 |
|---|---|---|
| AC-01 | A partir de 1200: lateral 208–232, margen 24, separación 16–24, plano 68–72 %, ficha 28–32 % y mínimo 300. Cabecera y resumen ≤152. A 1366×768: plano ≥420 de alto y acciones principales visibles. | Lateral 232; el visor mide 420 pero solo 415,4 quedan en pantalla. El resumen acaba cerca de y=213 contando la barra superior. Conversar y Encargar visibles. |
| AC-02 | 768–1199: lateral de iconos 64–72 con nombres accesibles; plano de ancho útil y ficha debajo o superpuesta. | Falla a 1024: lateral de 205 con texto. |
| AC-03 | Hasta 767: margen 12–16, barra 60–72 más área segura, acceso directo a Tareas, lista y selector disponibles. En 320×568 ≥240 de plano visibles. | Barra 64 y 250,2 de plano visibles a 320; margen exterior de la tarjeta 10, Tareas dentro de Más, rótulos truncados. |
| AC-04 | Sin desplazamiento horizontal de página, solapamientos ni controles tapados. Verificar centro pulsable sin scroll automático, foco visible y restaurado, Tab, Enter, Escape, zoom 200 % y acciones táctiles principales ≥44×44. | Sin desbordamiento de página en las muestras. Nuevo agente 44×40 a 320. Pendiente teclado completo, zoom y dispositivo real. |
| AC-05 | Contraste 4,5:1 en texto normal y 3:1 en controles y foco; cuerpo 14–16, nombres y metadatos ≥12. Diferenciar estados con texto o iconos. | Alertas axe de contraste en chat y cierre de sesión; revisar sobre el fondo efectivo. |
| AC-06 | Alta mínima, cancelar, duplicado corregible, formulario conservado tras dos refrescos. Sexto perfil seleccionable en sala 2 sin permiso implícito; chat privado; al autorizar, pasa a seis miembros. | Solo apertura del formulario en esta auditoría. |
| AC-07 | Cinco puestos, reunión y descanso identificables; perfiles distinguibles sin color. Misma ficha desde lista y personaje. Comprobar ocho salas con 31 especialistas únicos y Xip. | Nombres sobre muebles y abreviaturas en móvil. Pendiente recorrido completo. |
| AC-08 | Observar ida/vuelta de cada puesto, sin colisiones ni destinos compartidos. Tres ciclos zoom/centrar, pantalla completa y Escape. Pausa fuera de vista y sin animación continua con movimiento reducido. Reproducción aislada. | La medición temporal no confirma geometría ni semántica. |
| AC-09 | Conversar en una acción, conservar borrador dentro de su ámbito y eliminarlo al salir. Encargar, revisar desde contador, leer íntegramente, aprobar una vez y consultar decisión con ratón, teclado y móvil con teclado nativo. | Panel abierto; envío, aprobación y persistencia sin ensayar aquí. |
| AC-10 | Coherencia del retrato tras recarga, alta rápida, textos largos y vacíos en pantallas secundarias. Si existe tema oscuro, repetir contraste, foco y C-V2 en ambos temas. | Referencia clara con ejemplos breves. |

## Cierre de la integración V1–V10

Los hallazgos de la tabla anterior corresponden a `bb70e39`. Repetir las mediciones en la compilación final. La perspectiva de referencia para V1–V10 es la [ortogonal elegida](ART_DIRECTION.md).

| ID | Tareas | Comprobación pendiente de cierre |
|---|---|---|
| AC-11 | V1–V4 | Comprobar un único lienzo visible, escala uniforme 960×608, mismos anclajes y botones en Canvas y PixiJS. Cambiar sala sin duplicar figuras. Reconocer cinco puestos ocupables simultáneamente y la reserva, con etiquetas legibles en las tres paletas. |
| AC-12 | V5–V6 | Observar reserva de paso, visita de Xip solo dentro de la misma raíz activa y cancelación al cambiar de grupo. Probar reunión, descanso, regreso y bloqueo. La desconexión conserva las últimas posiciones; la reproducción usa su secuencia sin mezclar el directo. |
| AC-13 | V7 | Recorrer buscador con teclado, avisos del proyecto, barra compacta, navegación móvil y temas claro y oscuro. Probar propietario y usuario vinculado, sin ofrecer destinos ni acciones ajenos. |
| AC-14 | V8 | Solo el propietario edita. Probar vista previa, deshacer, cancelar y guardar. Recargar y cambiar de proyecto y sala; comprobar que no se mezclan diseños. Rechazar puestos duplicados, objetos fuera de lugar y versión obsoleta sin sobrescribir. Verificar persistencia restaurada. |
| AC-15 | V9 | Arranque silencioso, sonido por acción explícita y pausa al ocultar o reducir movimiento. La interfaz funciona sin Web Audio. La luz nocturna se controla por separado del tema de interfaz. |
| AC-16 | V10 | Revisar las 45 filas del informe, errores, capturas, clic, desbordamiento, movimiento normal y reducido y puestos por sala. Distinguir estrés sintético de 50 perfiles del límite de 32 miembros. |

Bloquean el cierre: errores JS no controlados, permisos o ámbitos incorrectos, pérdida de texto, inaccesibilidad, solapamiento impeditivo, simulación presentada como acción real, regresión relacionada o evidencia ausente. La ausencia de alertas automáticas no sustituye la revisión visual.

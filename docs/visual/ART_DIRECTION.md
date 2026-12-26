# V1 · Dirección de arte de la oficina

**Elección: taller cálido (`warm`).** La madera, las vistas al bosque y las lámparas de ámbar dan al lugar un carácter doméstico. La alfombra roja continua une las ocho puertas; la mesa con cinco sillas y el sofá se reconocen incluso sin rótulos. La reserva se identifica por el monitor apagado, la mesa despejada y la silla gris. El color de una habitación no representa el estado del agente.

## Comparación de prototipos

Capturas locales a 960 × 608, con los mismos cinco personajes de `characters.ts` y el mismo encuadre:

| Tema y archivo en `artifacts/` | Material, luz y contraste | Lectura a tamaño nativo |
|---|---|---|
| `prototype-warm.png` | Roble `#eab779`, tinta ciruela `#493544`, halo `#ffe994`, bosque | Los muebles oscuros y los personajes se separan de los suelos. La veta se mantiene por debajo del contraste de los contornos. |
| `prototype-modern.png` | Baldosa `#cbdad9`, pizarra `#263846`, marfil y ciudad diurna | El suelo más uniforme facilita seguir la cuadrícula. Las alfombras y el pasillo verde petróleo orientan mejor que los frentes claros de mesa. |
| `prototype-future.png` | Paneles `#393e61`, tinta `#161631`, cian `#65fbf6`, ciudad nocturna | Los umbrales luminosos dominan el recorrido; el reflejo lila sustituye al sol. Los muebles tienen menos contraste con el suelo. |

## Gramática del dibujo

- Vista cenital ortogonal con caras frontales abatidas. A diferencia del ensayo isométrico anterior, caminar una celda horizontal o vertical implica siempre 32 px en un único eje. Sin deformación independiente al ampliar.
- Siluetas escalonadas, filete exterior de 2 px, detalles de 1–2 px. Luz superior izquierda, brillos en los cantos superiores, dos niveles de sombra hacia la derecha y abajo. Reservar los degradados radiales para el halo de luz.
- Del fondo al frente: suelo, reflejos y textiles, arquitectura, objetos, personajes ordenados por los pies, interfaz. El fondo no incluye nombres, estados, controles ni personajes. Mantener el enfoque y las acciones accesibles fuera del dibujo.
- Las pantallas son motivos gráficos fijos; no muestran datos ni actividad de servicios. El puesto pertenece al plano y no determina los permisos ni la identidad del ocupante.

## Evidencia y alcance

Se empaquetaron `world.ts` y `characters.ts` con esbuild en memoria (`write: false`) y se dibujaron en Chrome mediante Playwright. Para repetir las tomas, usar `desks` en orden, trasladar el contexto a los pies, llamar a `drawPerson` en el fotograma 2 con `idle`, `look`, `type`, `think`, `read` respectivamente, mirando abajo salvo Infraestructura, que mira arriba. Restaurar el contexto entre figuras.

Revisión visual de los tres PNG: cinco figuras completas, pantalla de reserva libre, umbrales y dos salas comunes visibles. Esta prueba aislada no cubre etiquetas HTML, escala móvil ni movimiento simultáneo. Véase el [catálogo modular](ASSET_CATALOG.md).

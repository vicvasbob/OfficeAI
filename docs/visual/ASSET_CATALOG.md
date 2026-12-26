# V3 · Catálogo modular del plano

Fuente: [`frontend/src/office/world.ts`](../../frontend/src/office/world.ts). Dibujo original en Canvas2D, sin descargas, fuentes, texturas externas ni atlas. `drawWorld(ctx, theme)` pinta el fondo completo y restaura el contexto. Tema predeterminado: `warm`. La semilla local fija el grano, el paisaje y los detalles para evitar parpadeos.

| Módulo | Recursos | Huella y uso |
|---|---|---|
| `floor`, `rug` | Tablas de 96 × 16, losetas de 32 × 32, pasillo con rombos, alfombras con cenefa | Transitables. Pasillo en filas 8 y 9. |
| `wallFace`, `post` | Zócalo, jambas, cantoneras, dinteles y umbrales | Divisiones en columnas 7, 15, 22. Puertas de dos celdas que empiezan en 4, 11, 18, 25. |
| `windowBay`, `lamp`, `bloom` | Cuatro ventanales, árboles o edificios, reflejos, lámparas y halos | Decoración adosada; sin huella adicional. |
| `station`, `display`, `chair` | Seis puestos con teclado, ratón, monitor y silla. Casa, gráficas, candado, líneas de código o pantalla apagada | Mesa: tres celdas en la fila anterior a los pies. Silla accesible. |
| `plant`, `shelf` | Macetas de terracota, hojas y libros | Una y dos celdas respectivamente, según `planters` y `cabinets`. |
| Equipamiento fijo | Rack, cámara y mosaico de vigilancia, corchos y gráfica compartida | Rack en (16,3); el resto se apoya en muros. |
| `table`, `mug`, `cushion` | Mesa común, documentos, altavoz, tazas, sofá, cojines, cafetera | Mesa (17–19,13–14), sofá (24–26,15), barra (27–28,12), planta junto a barra (23,12). |

## Anclajes de navegación

Origen superior izquierdo `(0,0)`. Consultar `blocked[y][x]` en 19 filas de 30 columnas. `true` excluye los pies. Para un personaje de 32 × 48, trasladar el contexto a `(32*x+16, 32*y+16)`. Las tres paletas comparten geometría.

| Índice inicial | `desks` | `meeting` | `lounge` |
|---|---|---|---|
| 0 · Xip | (11,5) | (18,12) | (25,13) |
| 1 · Hogar | (4,5) | (16,14) | (23,15) |
| 2 · Infraestructura | (18,5) | (20,14) | (27,15) |
| 3 · Seguridad | (4,15) | (17,16) | (24,17) |
| 4 · Desarrollo | (11,15) | (19,16) | (26,17) |

`expansion = (25,5)` es la reserva física. Los índices expresan posiciones, no identificadores persistentes.

Validación aislada: TypeScript estricto sin emisión y recorrido en anchura desde (9,8) con cuatro vecinos. Se alcanzaron las 278 celdas libres. Los 16 destinos son distintos, tienen de dos a cuatro vecinos libres y cada uno sigue siendo accesible desde el pasillo al reservar los otros quince. Al mover mobiliario, actualizar su huella y repetir ambas comprobaciones antes de evaluar recorridos animados.

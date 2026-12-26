# V4 · Personajes de la oficina

`frontend/src/office/characters.ts` exporta `drawPerson(ctx, agent, action, direction, frame)`. El dibujo es determinista. La escena traslada el contexto al centro de los pies y decide posición, orientación, acción y tiempo. La función conserva el estado del contexto y dibuja su propia sombra.

```ts
ctx.save()
ctx.translate(Math.round(x), Math.round(y))
drawPerson(ctx, agent, action, direction, Math.floor(elapsedMs / 125) % 8)
ctx.restore()
```

La celda de 32 × 48 ocupa `[-16, 16) × [-48, 0)`. Para componer un atlas, trasladar a `(16, 48)` dentro de cada celda. Usar escala uniforme y `imageSmoothingEnabled = false` al copiarlo. Ordenar por la coordenada Y de los pies, incluso durante el salto.

## Poses y tiempos

Cada secuencia admite fotogramas 0–7 a 8 fps. Hay pausas intencionadas entre gestos. `down` muestra el frente, `up` la espalda y `left` y `right` los perfiles. En la vista posterior, la cabeza y el cuerpo ocultan parte de los gestos y objetos.

| Acción | Lectura y reproducción |
| --- | --- |
| `idle`, `blink`, `look` | Respiración, cierre de ojos en 3–4 y mirada lateral. Intercalar los gestos entre ciclos de reposo. |
| `walk`, `turn` | Paso alterno con máxima separación en 2 y 6. El giro recibe la dirección de **destino** y alinea la cabeza en 4. |
| `sit`, `stand` | Reproducir una vez, limitando el índice a 7. Para mantener la postura sentada usar `sit` en 7. |
| `type`, `mouse` | Trabajo sentado, pulsaciones alternas o desplazamiento de una mano. |
| `read`, `think`, `worry` | Libro abierto, mano en el mentón o en la frente. |
| `talk`, `listen`, `point` | Boca y brazo, mano al oído con asentimiento, índice extendido. |
| `coffee`, `stretch`, `celebrate`, `deliver` | Taza con vapor, elevación de brazos, salto o entrega de carpeta. |

Con movimiento reducido, elegir una pose fija representativa: 0 para reposo, 7 para transiciones completas y 3 para gestos. El desplazamiento y la pausa pertenecen al controlador de escena.

## Apariencia y comprobación

La chaqueta toma `agent.color`; `agent.appearance` define `hairstyle`, `hair_color` y `accessory`. Sin esos datos se aplican los valores por ID de `Avatar.tsx`. Las formas, los contornos y los reflejos se trazan con rectángulos de píxeles enteros.

Validación aislada con TypeScript estricto y esbuild en memoria, seguida de Playwright en Chrome local. Se inspeccionó el canal alfa alrededor de la celda para 19 acciones × 4 direcciones × 8 fotogramas × 4 peinados × 4 accesorios: **9.728 dibujos, 0 desbordamientos**. Lámina revisada a escala 2×: `artifacts/visual/v4-personas/poses.png`. Cada fila muestra una acción; los grupos son frente, derecha, espalda e izquierda, con fotogramas 0, 3, 4 y 6 en cada grupo. La integración con muebles, recorridos y tiempos de la escena requiere una comprobación conjunta.

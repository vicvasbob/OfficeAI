# Oficina IA · sistema de interfaz

La aplicación organiza el trabajo alrededor del proyecto activo. El nombre de la
vista y el selector de proyecto preceden a las acciones; los detalles, fuentes
y versiones se consultan bajo demanda. La iluminación del plano se controla
independientemente del tema de la interfaz.

## Color y jerarquía

`frontend/src/style.css` define los valores en `:root` y `:root[data-theme=dark]`.
Usar las variables por función para que un componente funcione en ambos temas.

| Función | Variable | Claro | Oscuro |
|---|---|---|---|
| Fondo de página | `--cream` | `#f6f5f0` | `#111a19` |
| Panel y diálogo | `--surface` | `#fffefa` | `#1a2624` |
| Zona secundaria | `--soft` | `#efefe8` | `#243330` |
| Títulos y cuerpo | `--ink` | `#202f2b` | `#f3f1e8` |
| Fecha, fuente y ayuda | `--muted` | `#586761` | `#bacac3` |
| Acción y vínculo | `--green` | `#165f49` | `#9ddfbc` |
| Selección o vigencia | `--tint` | `#e1eee6` | `#203e34` |
| Revisión | `--accent` sobre `--warm` | `#93551d` sobre `#faedd7` | `#ffcf91` sobre `#483422` |
| Error | `--danger` sobre `--negative` | `#952f2c` sobre `#fbe7e2` | `#ffb7ab` sobre `#482727` |
| Foco | `--focus` | `#126446` | `#fcd48d` |

- Sans del sistema. Título 24–28 px, sección 18–20 px, cuerpo 14–16 px,
  metadatos normalmente 12 px. En móvil se acortan rótulos conservando el
  nombre accesible. Evitar mayúsculas salvo identificadores y categorías.
- Espaciado de referencia: 4, 8, 12, 16, 24 y 32 px. Radio 8–10 px en controles
  y 12–16 px en paneles. `--line` separa zonas y `--field` delimita campos.
- Acción principal sólida, secundaria delineada, navegación contextual con
  texto e icono. Cada estado incluye texto. El color personal del agente es
  decorativo. Objetivos: contraste 4,5:1 en texto y 3:1 en foco y controles.
- Usar contenedores flexibles, `min-width:0` y corte de palabras largas para
  títulos, fuentes, nombres y resultados. Los diálogos tienen scroll interno.

## Navegación y controles

Por encima de 1000 px el menú lateral se puede plegar. De 768 a 1000 px se
reduce a iconos. Hasta 767 px la barra inferior respeta el área segura y
«Más» da acceso a Tareas y Actividad. Los iconos de la barra superior móvil
tienen una zona táctil de 44 px. La vista de tareas arranca en lista en móvil.

| Tecla | Acción |
|---|---|
| `Ctrl`/`⌘` + `K`, o `/` fuera de un campo | Abrir la búsqueda |
| `↑` / `↓`, `Tab` | Recorrer los resultados |
| `Intro` | Abrir el resultado enfocado o el primero desde el buscador |
| `Esc` | Cerrar el diálogo superior o el menú «Más» |
| `Ctrl`/`⌘` + `Intro` | Enviar desde el editor del chat; `Intro` inserta una línea |

El buscador se desactiva con un diálogo abierto o en pantalla completa. Busca
sin distinguir mayúsculas ni tildes entre secciones, proyectos autorizados,
miembros visibles y objetivos de tareas raíz del proyecto activo, y títulos
de reglas o decisiones globales o de ese proyecto. Excluye notas privadas,
mensajes y resultados. La campana muestra tareas raíz en revisión, bloqueadas
o fallidas. El contador de Tareas solo indica revisiones. Ambos se recalculan
con los datos de sesión ya recibidos de la API.

`office.dark` y `office.compact` guardan preferencias visuales locales (0/1).
La consulta y los borradores viven en memoria. Al salir se desmonta el espacio
de trabajo. Si falla la primera carga se muestra un reintento; tras cargar,
la desconexión conserva el último estado y el borrador, y bloquea el envío
del chat y el guardado de formularios hasta recuperar la red. Un conflicto de
alta permite corregir el nombre en el mismo formulario.

## Comprobación visual

Desde `frontend`, `vite build --outDir ../artifacts/ui-dist` permite probar
un paquete aislado. Usar Chromium con las rutas ficticias de `studio.test.mjs`
y servir los recursos desde esa salida. La revisión de interfaz en
`artifacts/visual/ui-v7/` incluye acceso, oficina, búsqueda, chat, tareas,
memoria, proyectos, actividad y alta con conflicto. Se comprobaron anchos
320, 390, 768, 1024, 1366 y 1440 px en muestras de estas vistas. El visor
de oficina dejó 252 px visibles a 320 × 568. Axe (WCAG 2 A/AA y 2.1 AA) no
detectó infracciones en las muestras corregidas. La emulación de tamaño de
ventana no valida el teclado virtual de un dispositivo físico.

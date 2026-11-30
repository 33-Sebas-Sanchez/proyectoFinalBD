# Guía de Diseño Frontend: Códice Pixelado Editorial

Este documento define las reglas visuales y técnicas estrictas para la construcción de la interfaz. Debe consultarse antes de crear o modificar cualquier componente o vista.

---

## 1. Paleta de Colores (`:root`)

Usa **únicamente** estas variables CSS en todo el proyecto. Prohibido inventar códigos hexadecimales fuera de esta lista.

```css
:root {
  /* Lienzos y tinta base */
  --bg: #F5F0E6;        /* Fondo general tipo pergamino claro */
  --surface: #EFE8D8;   /* Fondo de tarjetas, paneles y contenedores */
  --ink: #1E1B18;       /* Texto principal, bordes de alto contraste y sombras */

  /* Identidad y estructura (Opción 1) */
  --primary: #2E8B57;   /* Verde Rivendel: botones principales y acciones clave */
  --border: #8B4513;    /* Café Rohan: bordes de tarjetas y divisores estructurales */
  --accent: #BF930D;    /* Ocre Lothlórien: estados activos, pestañas y badges */
}
```

### Reglas de jerarquía de color
*   **60% Neutros (`--bg`, `--surface`, `--ink`):** Garantizan legibilidad y descanso visual.
*   **30% Estructura (`--border`, `--primary`):** Definen contenedores y llamadas a la acción.
*   **10% Resalte (`--accent`):** Reservado exclusivamente para elementos seleccionados, etiquetas destacadas o indicadores activos.
*   No mezcles más de 2 colores de acento dentro de un mismo componente.

---

## 2. Tipografía

Importar desde Google Fonts en el documento principal:
*   **Encabezados (`h1`, `h2`, `h3`, títulos de tarjetas):** `'Silkscreen'`, sans-serif.
*   **Cuerpo, botones, inputs y etiquetas:** `'IBM Plex Mono'`, monospace.

---

## 3. Geometría y Textura Pixel Art

Para lograr una estética pixel art auténtica y evitar el aspecto genérico:

1.  **Cero curvas y cero blur:**
    *   `border-radius: 0px;` en todos los elementos sin excepción.
    *   Prohibido usar `box-shadow` difuminados (`blur > 0`), degradados lineales o radiales complejos, y opacidades decorativas.
2.  **Fondo con trama sutil de píxeles:**
    ```css
    body {
      background-color: var(--bg);
      background-image: radial-gradient(rgba(30, 27, 24, 0.14) 1px, transparent 1px);
      background-size: 8px 8px;
    }
    ```
3.  **Tarjetas y contenedores:**
    *   Borde sólido: `border: 2px solid var(--border);`
    *   Sombra dura desplazada: `box-shadow: 4px 4px 0px var(--ink);`
    *   Para contenedores protagonistas o banners, se puede aplicar un borde escalonado de píxel con `box-shadow` múltiple de `4px` en `--border` y `--ink`.
4.  **Botones e interactividad:**
    *   Fondo `--primary`, texto `--bg` (o `--ink` si se usa fondo `--accent`), borde `2px solid var(--ink)` y sombra `3px 3px 0px var(--ink)`.
    *   **Movimiento seco:** Nada de transiciones largas (`ease-in-out`). Usa transiciones instantáneas o en pasos (`steps(2)` / `80ms`). Al hacer `:hover` o `:active`, desplaza el botón `transform: translate(2px, 2px);` y reduce su sombra a `1px 1px 0px var(--ink)`.

---

## 4. Iconografía y Detalles Visuales

*   **Prohibido:** Emojis modernos y librerías de íconos vectoriales suavizados (Lucide, FontAwesome, Material Icons, etc.).
*   **Permitido:**
    *   Caracteres ASCII y de bloque para controles e indicadores: `[>]`, `[+]`, `[*]`, `::`, `->`, `[■ ■ □ □]`.
    *   Micro-sprites en `<svg>` diseñados estrictamente en cuadrícula de `8x8` o `16x16` con el atributo `shape-rendering="crispEdges"`.
    *   Separadores de sección compuestos por bloques o rombos alternados en `--border` y `--accent`.
*   **Imágenes:** Si se incluyen sprites o ilustraciones, aplicar siempre `image-rendering: pixelated;`.

---

## 5. Flujo de Trabajo para el Agente

1.  **Paso 1 (Cascarón):** Construir primero únicamente el layout base (navegación, contenedor principal, tarjetas de ejemplo y botones) con texto de prueba para validar la estética antes de añadir lógica o datos reales.
2.  **Paso 2 (Consistencia):** Todas las vistas posteriores deben reutilizar exactamente las mismas clases de contenedores, botones, espaciados (múltiplos de `8px`) y variables definidas en este archivo.
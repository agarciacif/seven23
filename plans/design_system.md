# Design System: Seven23

> Inspirado en el lenguaje visual de Revolut, a partir de capturas de referencia. Nos inspiramos en el estilo pero no copiamos marca: nada de logo, nombres de producto, iconos propios ni fondos ilustrados de Revolut.

## Principios

1. **El negro es el lienzo.** Los grises dan estructura y el color solo aparece para dar sentido.
2. **El número manda.** Cada pantalla abre con una cifra grande, y debajo su delta y el periodo.
3. **Plano y en capas por tono.** Sin sombras ni bordes en las tarjetas; la profundidad sale de `background → paper → elevated → glass`.
4. **Todo lo que se pulsa es redondo**: píldora o círculo.
5. **Glow solo en los datos**: las líneas de las gráficas, el halo del donut y el degradado ambiental.

## Color

| Rol              | Token CSS                | Oscuro                                                      | Claro                          | Uso                                                    |
| ---------------- | ------------------------ | ----------------------------------------------------------- | ------------------------------ | ------------------------------------------------------ |
| Fondo            | `--background-color`     | `#000000`                                                   | `#F4F4F6`                      | body                                                   |
| Tarjeta          | `--paper-color`          | `#16171A`                                                   | `#FFFFFF`                      | tarjetas de lista y widgets                            |
| Elevado          | `--elevated-color`       | `#232428`                                                   | `#ECEDF0`                      | icono de fila, pestaña activa, tags de gráfica         |
| Cristal          | `--glass-color`          | `rgba(44,44,48,.72)` + `blur(20px)`                         | `rgba(255,255,255,.72)` + blur | botones circulares, barra inferior, control segmentado |
| Divisor          | `--divider-color`        | `rgba(255,255,255,.08)`                                     | `rgba(25,28,31,.08)`           | rejilla de gráficas (no hay divisores entre filas)     |
| Texto            | `--text-color`           | `#FFFFFF`                                                   | `#191C1F`                      | títulos, importes                                      |
| Texto secundario | `--text-secondary-color` | `#8E9099`                                                   | `#6B7079`                      | subtítulos, periodo, %                                 |
| Texto apagado    | `--text-tertiary-color`  | `#5C5E66`                                                   | `#A0A3AA`                      | opciones no disponibles (por ejemplo "5 a")            |
| CTA principal    | `--cta-color`            | `#FFFFFF` con texto `#000`                                  | `#191C1F` con texto `#FFF`     | botón primario                                         |
| Acento           | `--accent-color`         | `#7B9BFF`                                                   | `#494FDF`                      | enlaces y badges (fondo al 16%)                        |
| Ingreso / sube   | `--number-green-color`   | `#3DDBA4`                                                   | `#00A86B`                      | línea, barra, delta ▲                                  |
| Gasto / baja     | `--number-red-color`     | `#FF6B78`                                                   | `#E5484D`                      | línea, barra, delta ▼                                  |
| Categóricos      | `--cat-1…6`              | `#2AAEFC` `#6E8BFF` `#B05CF5` `#FF7A45` `#3DDBA4` `#FFC53D` | los mismos un 10% más oscuros  | donut, iconos de categoría con color                   |

**Ambiental:** degradado de la parte superior, que ocupa unos 40vh, del tinte de la sección al 20% hasta transparente. Gastos en verde `#1F5C46`, resumen en azul `#123A5C` y neutro en ninguno.

**Reglas:** en las listas, los gastos llevan `-` y van en `--text-color` (no en rojo). Los ingresos llevan `+` y van en blanco dentro de la lista, y en verde solo en la cabecera de resumen. El rojo y el verde se reservan para gráficas y deltas.

## Tipografía (Inter Variable, `font-variant-numeric: tabular-nums` en las cifras)

| Estilo       | Tamaño/alto de línea | Peso | Tracking | Uso                                                                                  |
| ------------ | -------------------- | ---- | -------- | ------------------------------------------------------------------------------------ |
| `display`    | 56/60                | 700  | -0.03em  | cifra principal; **los decimales y el símbolo al 55%** ("126,00 €")                  |
| `display-sm` | 40/44                | 700  | -0.02em  | cifra de widget ("42 €", "13.118 €")                                                 |
| `title`      | 22/28                | 500  | -0.01em  | título de sección ("Ingresos"), con total a la derecha en secundario                 |
| `subtitle`   | 18/24                | 500  | 0        | contexto de pantalla ("Gastos · **Personal**", con el segundo término en secundario) |
| `row`        | 17/22                | 500  | 0        | título de fila e importe                                                             |
| `row-sub`    | 15/20                | 400  | 0        | subtítulo de fila y % (secundario)                                                   |
| `label`      | 15/20                | 500  | 0        | delta, chips, periodos, botones                                                      |
| `tag`        | 13/16                | 500  | 0        | tags de máximo y mínimo, ejes                                                        |

**Línea de delta:** `[importe secundario] [▲/▼ y % en verde o rojo] · [periodo en secundario]`, por ejemplo `+0,38 € ▲ 0,30 % · Mes anterior`. En la versión de dos series: `● 88 € ● 42 € · Este mes`, con puntos de color.

## Forma, espaciado y movimiento

- Radios: `pill 9999` (botones, chips, tabs, barra inferior) · `circle` (botones de icono de 56, iconos de fila de 52) · `card 24` · `tag 8` · `bar 6` (solo la parte superior de las barras).
- Espaciado: rejilla de 4 y 8. Margen de pantalla de 20. Padding de tarjeta de 20 en horizontal y 8 en vertical (las filas llevan su propio padding). Hueco entre tarjetas de 16 y entre una sección y la siguiente de 32.
- Sin sombras. Las capas flotantes (barra inferior, botones y CTA fijos) usan cristal con `backdrop-filter: blur(20px) saturate(140%)`.
- Movimiento: 200ms `cubic-bezier(.2,.8,.2,1)`. La línea se dibuja en 600ms y las barras crecen en 400ms. Con `prefers-reduced-motion` no hay animación.

## Componentes

- **Botón de icono circular**: 56×56 en cristal, con icono blanco de 24. Se usa para volver, alertas, favorito y calendario.
- **Acción rápida**: círculo de 64 en cristal o con el acento al 30%, icono de 28 y etiqueta `label` debajo. Van en fila de 4 y repartidas.
- **CTA principal**: píldora de 56 de alto en `--cta-color`, texto `row` y ancho flexible. **CTA secundario**: lo mismo en cristal con texto blanco. Si hay dos, van en pareja fija sobre la barra inferior.
- **Control segmentado de iconos** (tipo de gráfica): contenedor píldora en cristal de 56 de alto con 3 opciones; la activa es un círculo `elevated` claro.
- **Selector de periodo**: texto `label` repartido (`1 s · 1 m · 6 m · 1 a · Máx`), con la opción activa en una píldora `paper` y un botón de icono circular al final (calendario o rango a medida).
- **Chips de pestaña**: fila con scroll horizontal; el activo es una píldora `elevated` con un borde de 1px al 10% de blanco, y los demás solo texto en secundario.
- **Tarjeta de lista**: `paper` con radio 24 y filas sin divisores.
- **Fila**: 76 de alto; icono circular de 52 (`elevated` con icono blanco, o el color categórico con icono blanco); título `row` y subtítulo `row-sub` ("2 transacciones", "Hoy, 20:12"); a la derecha, importe `row` y debajo % `row-sub`; chevron opcional en secundario.
- **Cabecera de sección**: `title` a la izquierda y el total opcional en `label` secundario a la derecha.
- **Badge**: píldora con el acento al 16%, texto de acento e icono opcional ("⚡ Sin comisiones").
- **Widget de métrica**: tarjeta con etiqueta en secundario, cifra `display-sm` y sparkline en la mitad derecha que se funde con la tarjeta.
- **Barra inferior**: píldora de cristal flotante a 16 del borde, con 4 iconos y el activo en una píldora `elevated`.
- **Búsqueda**: píldora de 56 en cristal con icono de lupa.
- **Hoja inferior / diálogo**: `paper` con radio 24 arriba (móvil) o en los cuatro lados (escritorio), y velo `rgba(0,0,0,.6)` con blur.

## Gráficas

- **Lienzo**: a sangre, de borde a borde y sin línea de eje. Rejilla de cuadrados de unos 48px en `--divider-color`, **teñida con el color de la serie** al 6%.
- **Línea**: 2px, sin suavizado agresivo (`curveMonotoneX`), glow `feGaussianBlur σ=3` fusionado con el trazo. Área en degradado del color de la serie, de una opacidad de .28 hasta 0 en la base.
- **Referencia**: línea horizontal punteada (`1,6`) en blanco al 40% sobre el valor inicial del periodo, con un punto blanco o de color en el inicio o el punto activo.
- **Tags de valor**: máximo, mínimo y referencia en tags `elevated` de radio 8 con texto `tag`, pegados al borde derecho (o izquierdo si chocan).
- **Eje X**: solo las fechas de los extremos ("1 dic" y "31 dic") en `tag` secundario.
- **Acumulado sin serie positiva/negativa**: la línea del periodo anterior va en blanco al 25% y la del actual en blanco sólido hasta hoy, con el punto marcado.
- **Barras**: pares de ingreso y gasto con 8 de separación, radio 6 arriba y relleno en degradado vertical del color (más claro abajo). La parte proyectada o pendiente va en el mismo color al 35% encima. La escala solo muestra máximo y 0 a la derecha.
- **Donut**: anillo de 10px con `stroke-linecap: round`, 3° de hueco entre segmentos y colores categóricos. En el centro, etiqueta en `subtitle` y total en `display-sm`. Detrás, un halo radial del color dominante al 15%.
- **Calendario**: celdas de radio 4, con los días vacíos en `elevated` e intensidad en 4 pasos de la serie.

## Hacer / No hacer

- ✅ Una cifra protagonista por pantalla · contexto con "A · B" (B en secundario) · cifras en tabular · contraste AA del texto secundario.
- ❌ Sombras · bordes en tarjetas (solo se permiten en la pestaña activa) · rojo o verde en las listas · glow en texto o botones · fondos ilustrados · marca de Revolut.

---

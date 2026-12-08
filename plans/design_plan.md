# Plan de diseño: Seven23 con lenguaje visual inspirado en Revolut

## Contexto

Esta es la Fase 1 de [plans/general_plan.md](plans/general_plan.md): un reskin que no toca la lógica de la app. Las referencias son 6 capturas de Revolut que pasó el usuario (detalle de un ETF con la línea en verde y en rojo, activos totales en donut, gastos acumulados, home, y movimientos netos en barras). Decisiones tomadas: **oscuro por defecto y claro opcional**, **un solo acento** e **Inter**.
Entregables: `plans/design_system.md` (el anexo de abajo) y la implementación descrita en las secciones 1 a 5.

**Fuera de alcance:** Seven23 **no tiene presupuestos** (grep `budget` sin resultados en la lógica) ni inversiones. Las vistas de las capturas se trasladan a lo que sí existe: Dashboard, Report, Category y Transactions. Si se quieren presupuestos, son una feature nueva que también necesita backend.

## 1. Tema: [themes/dark.js](src/app/themes/dark.js), [light.js](src/app/themes/light.js), [theme.js](src/app/theme.js)

- Paleta con los tokens del anexo. Las claves que ya lee theme.js se mantienen (`numbers`, `cardheader`, `transparent`, `animated`, `brand`).
- **Quitar el color por URL** (el bloque `url.startsWith…` y las claves `dashboard/transactions/...`). Antes, comprobar con grep que no hay más usos de `palette.<sección>`.
- Variables CSS nuevas: `--elevated-color`, `--text-secondary-color`, `--accent-color` y `--ambient-color` (este último es el tinte del degradado superior de cada pantalla, ver el anexo).
- Overrides de MUI, conservando los que ya existen para iOS: `MuiButton`, `MuiPaper`/`MuiCard` (elevación 0, `backgroundImage: none`), `MuiAppBar`, `MuiTabs`/`MuiTab`, `MuiOutlinedInput`, `MuiChip`, `MuiDialog` y `MuiListItemButton`, con los valores del anexo.
- `typography.fontFamily` Inter y `shape.borderRadius: 24`. El `theme-color` pasa a ser `background.default`.
- Oscuro por defecto: [app.reducer.js:15](src/app/reducers/app.reducer.js#L15) y los fallbacks `|| "light"` de theme.js. Los usuarios que ya tienen el estado guardado conservan su elección.
- Fuente: `npm i @fontsource-variable/inter` e importarla en [main.js](src/app/main.js). Cambiar la `font-family` en [index.scss:31](src/www/styles/index.scss#L31).

## 2. SCSS

`$radiusCorner: 24px` en [_variables.scss](src/www/styles/_variables.scss). En los 43 `.scss`, cambiar los colores fijos por variables y quitar `box-shadow`. Para encontrarlos: `grep -rn "#[0-9a-fA-F]\{3,6\}\|rgba\?(\|box-shadow" src/app src/www/styles`.

## 3. Gráficas (D3)

- [MonthLineGraph.js](src/app/components/charts/MonthLineGraph.js) (Dashboard): **barras emparejadas** de ingresos y gastos por mes, como en la captura de movimientos netos. Mantener la opción de verlo como línea con el glow y el degradado del anexo; los ejes se sustituyen por etiquetas de máximo y mínimo en tags.
- [LineGraph.js](src/app/components/charts/LineGraph.js) (Changes) y una nueva gráfica de gasto acumulado en [Category.js](src/app/components/categories/Category.js), si ya hay datos por día: si no los hay, se queda la gráfica actual.
- [PieGraph.js](src/app/components/charts/PieGraph.js) (Report): donut fino con huecos, el total en el centro y un glow radial detrás.
- [CalendarGraph.js](src/app/components/charts/CalendarGraph.js): celdas redondeadas sobre `elevated`.
- El id del filtro SVG va por instancia (`useId`) y el glow se aplica solo a las líneas.

## 4. Estructura

- [Layout.js](src/app/components/Layout.js) y [Navigation.js](src/app/components/Navigation.js): **barra inferior flotante de cristal** en móvil y barra lateral en escritorio. [MobileTopBar](src/app/components/layout/) con botones circulares de cristal (atrás y acciones).
- **Degradado ambiental** en la parte superior de cada pantalla, con su tinte por sección (verde en gastos, azul en el resumen). Es el único rastro de color por sección: se monta con `--ambient-color` y queda sutil.

## 5. Pantallas (en este orden)

1. **Dashboard** ([BalanceComponent](src/app/components/dashboard/), [TrendsComponent](src/app/components/dashboard/), [MonthLineWithControls](src/app/components/dashboard/MonthLineWithControls.js)): saldo centrado con una etiqueta encima ("Todas las cuentas" con el selector de cuenta), acciones rápidas circulares (Añadir transacción, Buscar, Convertidor, Más), tarjeta de "Últimas transacciones" con 3 filas y "Ver todo", widget "Gastado este mes" con sparkline al fondo, y la gráfica de ingresos y gastos con el selector de periodo.
2. **Transactions** ([TransactionList.js](src/app/components/transactions/TransactionList.js)): tarjetas agrupadas por día con filas del anexo.
3. **Report**: cabecera con el control segmentado de tipo de gráfica (línea, barras, donut), el total grande con su delta, y debajo los chips "Categorías · Transacciones" y la tarjeta con el desglose por categoría (importe y %).
4. **Category / Categories**: la misma plantilla de detalle (total, delta, gráfica, periodo y lista).
5. Settings y launcher/login: solo tema y componentes.

Es solo presentación: no se cambian props, selectores de Redux, rutas ni workers.

---

## Verificación

- `npm start`: recorrer todas las rutas de [routes.js](src/app/routes.js) en oscuro y claro, a 375px y en escritorio, y compararlas con las capturas de referencia lado a lado.
- Gráficas: probar con datos vacíos, con un solo mes y con varios años; dos gráficas en la misma página (ids únicos); CPU a 4x en las DevTools para el blur y el glow.
- Contraste AA del texto secundario y del acento sobre `#000` y `#16171A`.
- `npm test`, `npm run lint` y `npm run e2e` (actualizando los selectores de Cypress afectados). `npm run build` y `npm run serve:build`: la fuente tiene que cargar offline.

# Plan de vistas: Seven23 reducido a lo esencial

## Contexto

Después del reskin ([design_plan.md](design_plan.md), [design_system.md](design_system.md)), el usuario define las únicas vistas que necesita. Decisiones:

- **Una sola cuenta**: el saldo es el de la cuenta activa, sin agregar cuentas.
- **Ubicación y persona solo en cambios de divisa.**
- **Ubicación y persona como texto libre con sugerencias**, sin GPS.
- **Nada más**: el resto de secciones salen de la navegación. El código se queda, porque así es reversible y no toca la lógica.

## Navegación final

Barra inferior en móvil y lateral en escritorio: **Inicio · Gastos · Cambios**. Ajustes queda en el avatar, como ahora.
Salen del menú: Transactions (se llega desde "Ver todo"), Categories (se llega desde "Gestionar categorías" en Gastos), Report, Convertor, Search y Nomads. Las rutas siguen existiendo en [routes.js](../src/app/routes.js), así que no se rompe ningún enlace.

- Fichero: [Navigation.js](../src/app/components/Navigation.js) (el array de items). En móvil desaparece "Más".

## 1. Inicio (`/dashboard`)

Referencia: la home de Revolut ("Personal · Todas las cuentas").

1. **Hero**: etiqueta "Diciembre · Cuenta" y **saldo del mes = ingresos − gastos del mes** en `display`, con la línea `● +ingresos ● −gastos · Este mes`. El hero actual ([BalanceComponent](../src/app/components/dashboard/BalanceComponent.js) variant "hero") ya calcula esto: hay que comprobar que muestra el saldo del mes y no el acumulado.
2. **Acciones rápidas**: Añadir transacción (ya existe), **Añadir cambio** (abre `ChangeForm` con `AppActions.openModal`, igual que hace "Add" con `TransactionForm`), y quitar Search, Convert y Categories.
3. **Card "Últimos movimientos"**: las 5 transacciones más recientes de `state.transactions` (ya se lee en [Dashboard.js:55](../src/app/components/Dashboard.js#L55)), ordenadas por fecha descendente, con la fila de [TransactionList](../src/app/components/transactions/TransactionList.js): avatar, nombre, "Hoy, Ayer o fecha · categoría" e importe con signo. Al final, "Ver todo" lleva a `/transactions`. Hay que reutilizar la fila: extraerla a un componente `TransactionRow` si hoy está dentro de TransactionList.
4. **Widget "Gastado este mes"**: cifra `display-sm` con un sparkline del gasto acumulado al fondo (el mismo dato que la vista Gastos). Al pulsarlo, va a Gastos.
5. **Se elimina del Dashboard**: las tarjetas de año, 30 días y 7 días, Statistics, la gráfica de barras con su selector, Pending payments y el calendario.

## 2. Gastos (ruta nueva `/spending`, o reutilizando `/report`)

Referencia: la captura "Gastos · Personal 42 €".

1. **Cabecera**: "Gastos · **Cuenta**", total gastado en el periodo en `display`, y delta frente al periodo anterior (`▼ 21 € · Este mes`) si el dato se calcula barato; si no, se omite.
2. **Gráfica de gasto acumulado**: línea blanca con el acumulado día a día hasta hoy y línea tenue (blanco al 25%) del periodo anterior para comparar. Rejilla, tags de máximo y actual, y fechas en los extremos ("1 dic" y "31 dic"). Datos: los gastos por día que ya genera el worker (`stats.calendar` en [Statistics.worker.js:366](../src/app/workers/Statistics.worker.js#L366)), con la suma acumulada en el componente. Componente nuevo `CumulativeLineGraph` en `charts/`, con el estilo de línea de `LineGraph` (glow, ids únicos).
3. **Selector de periodo**: `1 s · 1 m · 6 m · 1 a · Máx`, más un botón de calendario para elegir un rango a medida (los From/To que ya tiene Report, dentro de una hoja inferior).
4. **Desglose por categoría**: chips "Categorías" (con un solo chip basta). Tarjeta con filas: avatar de color categórico, nombre, importe negativo y % del total. Datos: `perCategories` (lo que ya usa Report). Al pulsar una fila, va al detalle de la categoría, que ya existe.
5. **"Gestionar categorías"**: fila con icono de lápiz y chevron que lleva a `/categories`.
6. Opcional, ya hecho en Report: el control segmentado con línea y donut. Se deja si no estorba.

- Implementación: lo más barato es **convertir [Report.js](../src/app/components/Report.js) en esta vista**, porque ya tiene periodos, `perCategories`, donut y lista. Así no hace falta ruta nueva: basta con renombrar la etiqueta de navegación a "Gastos".

## 3. Cambios (`/changes`)

Referencia: listas de Revolut y la cabecera con cifra grande.

1. **Cabecera**: "Cambios · USD → EUR" (el par más usado, o un selector de par si hay varios), y la **tasa media ponderada** en `display` (`0,9234 €/$`) con la línea `Diste 1.200 $ · Recibiste 1.108 €`.
2. **Gráfica**: la tasa de cada cambio en el tiempo (`LineGraph`, que ya existe en Changes) con el nuevo estilo.
3. **Lista**: cada fila lleva avatar (las iniciales del lugar o un icono de intercambio), "Bangkok · Juan" como título (o el nombre si no hay lugar ni persona), la fecha como subtítulo y, a la derecha, `−200 $` y debajo `+184,60 €` en secundario. **La tasa en una línea `1 $ = 0,9230 €`.** Ya se calculan `obj.rate` y su inversa en [ChangeList.js:180-190](../src/app/components/changes/ChangeList.js#L180-L190).
4. **Ordenar y agrupar**: chips `Fecha · Lugar · Persona`.
   - **Fecha**: lista plana por fecha descendente (como ahora).
   - **Lugar** y **Persona**: grupos con cabecera (`Bangkok · 3 cambios · tasa media 0,921`) y sus filas dentro. Los grupos se ordenan por el total cambiado.
   - Un buscador opcional filtra por lugar o persona.
5. **Formulario** ([ChangeForm.js](../src/app/components/changes/ChangeForm.js)): dos campos nuevos, **Lugar** y **Persona**, ambos opcionales, con `Autocomplete freeSolo` de MUI que sugiere los valores distintos que ya existen en `state.changes`. Se muestra la tasa en vivo mientras se teclean los importes (`1 $ = X €`).

### Persistencia de lugar y persona (sin backend)

Cada cambio se guarda cifrado como un JSON opaco (`blob`):

- **Escritura**: añadir `blob.location = change.location` y `blob.person = change.person` en el create y en el update de [ChangeActions.js](../src/app/actions/ChangeActions.js) (líneas ~47 y ~130).
- **Lectura**: no hay que hacer nada. `Object.assign({}, obj, json)` ([ChangeActions.js:263](../src/app/actions/ChangeActions.js#L263)) ya copia todo el contenido del blob al objeto.
- **Comprobar**: que el worker [Changes.worker.js](../src/app/workers/Changes.worker.js) guarda el objeto completo en IndexedDB en cuentas locales, que export e import ([ImportExportSettings](../src/app/components/settings/ImportExportSettings.js)) conservan los campos, y que el re-cifrado al cambiar de clave (`Changes.worker.js:154-180`) mantiene el blob completo.
- **Compatibilidad**: los cambios antiguos no tienen esos campos. En la UI, `undefined` se muestra como "Sin lugar" o "Sin persona", agrupados al final.
- **Test**: un test unitario que haga encrypt y decrypt de un blob con `location` y `person`, y que compruebe que se conservan (patrón de [encryption.test.js](../src/app/encryption.test.js)).

## Fuera de alcance

Agregar varias cuentas, GPS o mapas, ubicación y persona en transacciones, presupuestos, e i18n (los textos siguen en inglés salvo que se decida otra cosa).

## Reparto en agentes (todos con Sonnet, cada uno con sus propios ficheros)

- **V1, Navegación e Inicio**: Navigation.js, Dashboard.js/.scss, dashboard/*, extraer `TransactionRow` de transactions/.
- **V2, Gastos**: Report.js/.scss y el nuevo `charts/CumulativeLineGraph.js`.
- **V3, Cambios**: Changes.js, changes/*, ChangeActions.js (solo los dos bloques del blob) y el test de cifrado.
  V1 y V2 tocan el sparkline del widget: V2 exporta `CumulativeLineGraph` y V1 lo usa en modo compacto, así que **V2 va primero o en paralelo, y V1 se integra al final**.

## Verificación

- `npm run lint`, `npx jest` (con el test nuevo de blob) y build.
- Capturas con el spec de Cypress (que está en el scratchpad): crear 3 transacciones con categorías y 3 cambios USD→EUR con lugar y persona; comprobar Inicio, Gastos y Cambios (agrupados por lugar y por persona) en móvil y en escritorio.
- Cuenta local: crear un cambio con lugar, recargar y comprobar que sigue ahí (IndexedDB). Con el backend propio: comprobar que sincroniza y que en el servidor solo se ve el blob cifrado.

# Añadir un gasto desde un Atajo de iOS

Con la app de **Atajos** (Shortcuts) puedes registrar un gasto en Seven23 en pocos segundos, sin abrir la app: el atajo te pregunta el nombre, el importe y la categoría, y abre una página de Seven23 que guarda el gasto automáticamente.

## Cómo funciona

El atajo abre una URL como esta en Safari:

```
https://<tu-dominio>/quick-add?name=Café&amount=3,50&category=Comida&save=1
```

Parámetros:

| Parámetro  | Obligatorio      | Descripción                                                              |
| ---------- | ---------------- | ------------------------------------------------------------------------ |
| `name`     | sí               | Nombre del gasto                                                         |
| `amount`   | sí               | Importe, con punto o coma (`3.5` o `3,5`)                                |
| `category` | sí para `save=1` | Nombre de una categoría existente (sin distinguir mayúsculas ni acentos) |
| `date`     | no               | Fecha `AAAA-MM-DD` (por defecto, hoy)                                    |
| `type`     | no               | `income` para un ingreso (por defecto, gasto)                            |
| `save`     | no               | `1` para guardar automáticamente al abrir                                |

Si falta algún dato o la categoría no existe, no se guarda nada: verás el formulario con los campos rellenados para corregirlos.

## Crear el atajo paso a paso

1. Abre la app **Atajos** y toca **+** para crear un atajo nuevo. Ponle un nombre, por ejemplo "Añadir gasto".
2. Añade la acción **Solicitar entrada** (_Ask for Input_):
   - Tipo de entrada: **Texto**
   - Pregunta: "¿Qué has comprado?"
   - Toca el resultado y renómbralo como **Nombre**.
3. Añade otra acción **Solicitar entrada**:
   - Tipo de entrada: **Número**
   - Pregunta: "¿Cuánto ha costado?"
   - Renombra el resultado como **Importe**.
4. Añade la acción **Elegir de la lista** (_Choose from List_) y escribe en ella los nombres de tus categorías, tal y como están en Seven23 (por ejemplo: Comida, Transporte, Ocio). Renombra el resultado como **Categoría**.
5. Para cada uno de los tres valores, añade una acción **Codificar URL** (_URL Encode_) con **Nombre**, **Importe** y **Categoría** como entrada. Así los espacios y los acentos no rompen la dirección.
6. Añade la acción **URL** y escribe:

   ```
   https://<tu-dominio>/quick-add?name=[Nombre]&amount=[Importe]&category=[Categoría]&save=1
   ```

   Sustituye cada `[...]` por el resultado de **Codificar URL** correspondiente (toca el texto y elige la variable "Texto codificado"), y `<tu-dominio>` por la dirección de tu Seven23.

7. Añade la acción **Abrir URLs** (_Open URLs_).
8. Prueba el atajo con el botón de reproducir.

## Lanzarlo rápido

- **Pantalla de inicio:** en los ajustes del atajo (icono de compartir) elige **Añadir a pantalla de inicio**.
- **Siri:** di el nombre del atajo ("Oye Siri, Añadir gasto").
- **Botón de acción** (iPhone 15 Pro y posteriores): Ajustes > Botón de acción > **Atajo** y elige el atajo.
- **Toque trasero** (_Back Tap_): Ajustes > Accesibilidad > Tocar > **Toque trasero** > Doble o triple toque > elige el atajo.

## Importante: se abre en Safari

La URL se abre en **Safari**, no en la app instalada en la pantalla de inicio: en iOS las apps web de la pantalla de inicio tienen un almacenamiento separado del de Safari. Por eso:

- La primera vez tendrás que **iniciar sesión en Seven23 desde Safari** (abre la dirección, entra con tu cuenta). Después la sesión se mantiene.
- Los datos viajan por el servidor: el gasto guardado en Safari se sincroniza y aparecerá en la app de la pantalla de inicio cuando sincronices.
- Si Safari no tiene sesión iniciada, tras entrar se pierden los parámetros de la URL: vuelve a lanzar el atajo.
- Las cuentas **locales** (sin servidor) no se comparten entre Safari y la app instalada.

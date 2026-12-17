# Diario de Nutrición Deportiva

App web para el móvil que registra comidas, bebida, suplementos y actividad en una hoja de Google Sheets, sin tener que abrir la hoja.

```
Móvil (app web instalada)  ──►  Google Apps Script  ──►  celda del día en el Sheet
     cola sin conexión            busca fila y columna      solo escribe el texto
```

## Qué hace

- **Registro rápido** por franja (desayuno, media mañana, comida, merienda, cena, alrededor del deporte y actividad), con la hora puesta sola.
- **Sugerencias** a partir de lo que has registrado otros días.
- **Bebida, suplementos y lugar** en apartados separados.
- **Plato Harvard:** indica si la comida lo cumple y qué falta (solo informativo).
- **Menú ideal:** compara lo registrado con el esquema de la hoja, por día y por semana.
- **¿Qué como?:** propone comidas para cumplir el menú ideal.
- **Planificador semanal:** propone comida y cena de la semana según el esquema y el tiempo que tienes, con receta paso a paso, adaptación para bebé y lista de la compra.
- **Recetas:** buscador por ingredientes (por ejemplo «garbanzos, bacalao») e ideas de plato Harvard filtradas por tiempo (≤5', ≤10', ≤20', ≤30'), comida o cena, proteína y aparato: Thermomix (recetas escritas para los mandos de la TM21, con Varoma) o freidora de aire.
- **Revisar un producto:** lee el código de barras (o los ingredientes) y avisa si lleva ingredientes a evitar o limitar, con datos de Open Food Facts.
- **Progreso:** líneas de color por comida y día (bien, regular, mal) por semana, mes o año.
- **Microbiota:** indicador aparte por día (probiótico y prebióticos en comida y cena), ideas en ¿Qué como? y consejos en cada receta.
- **Compra en Mercadona:** cada artículo de la lista con un producto de Mercadona (foto, precio aproximado y cuántos coger). La etiqueta se revisa con la lista de ingredientes a evitar: los malos se descartan. `python3 -I tools/mercadona.py` actualiza los productos y precios.
- **Pautas básicas:** si un día no cumple el menú ideal pero sí, más o menos, las pautas básicas, cuenta como bien. El planificador respeta los límites de mercurio del pescado.
- **Ajustes:** botones de comida y bebida, y diccionario de alimentos editables.
- **Sin conexión:** los registros esperan en el móvil y se envían al recuperar la red.

## Estructura

| Ruta | Qué es |
|---|---|
| raíz (`index.html`, `app.js`, `plan.js`, `recipes.js`, `weekplan.js`, `styles.css`, `sw.js`, `icons/`) | La app: web estática, sin compilar. GitHub Pages la publica desde `main`. |
| `apps-script/` | El script que se pega en el Sheet (`Code.gs` + `appsscript.json`). |
| `tests/` | Pruebas que se abren en el navegador, con un backend simulado. |

## Instalación

1. **Script:**
   - En el Sheet, ve a **Extensiones → Apps Script** y pega `apps-script/Code.gs` y `appsscript.json`.
   - Añade la propiedad de script `API_TOKEN` con una cadena larga aleatoria.
2. **Publicar el script:** **Implementar → Nueva implementación → Aplicación web**, con **Ejecutar como: Yo** y acceso **Cualquier usuario**. Copia la URL `/exec`.
3. **Instalar en el móvil:**
   - Abre la app publicada en Safari y pulsa **Compartir → Añadir a pantalla de inicio**.
   - En Ajustes, pega la URL y el token.

La app no contiene datos ni claves: la URL y el token se guardan solo en el móvil.

## Actualizar

- **App:** push a `main`.
- **Script:** pega el nuevo `Code.gs` y publica con **Implementar → Gestionar implementaciones → Nueva versión**.

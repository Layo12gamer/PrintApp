# Print App (v7.5.1)

**Print App** es un editor de documentos, herramienta de maquetación y centro de impresión local desarrollado por **layCO Software**.

<p align="center">
  <a href="https://github.com/Layo12gamer/PrintApp/releases/latest"><strong>⬇️ DESCARGAR PRINT APP</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Layo12gamer/PrintApp/releases">Todas las versiones</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Layo12gamer/PrintApp/issues">Soporte</a>
</p>

**Windows:** el flujo de publicación automática (`release-windows.yml`) genera el instalador `.exe` y el manifiesto `latest.yml` en **GitHub Releases** cuando se sube la versión a `main` o se ejecuta el workflow manualmente. Descarga únicamente los archivos desde la sección **Assets** de una publicación oficial.

## Novedades recientes (v3.0 → v7.5.1)

### Versión 7.5.1 (actual)
- **Propiedades remasterizadas, fuentes con vista previa y degradados:** buscador de tipografías con vista previa real (también en el menú contextual), tinta base negra (`#000000`) por defecto y degradados en letras corregidos.
- **Firmas cursivas, vista Plantilla / Normal y 7 plantillas de texto:** nuevas fuentes de firma manuscrita (`Great Vibes`, `Caveat`, `Dancing Script`), edición separada entre datos estructurados y formato normal en bloques compuestos, y 7 nuevos presets.
- **Encabezado, Pie y 36 numeradores:** nueva configuración en **Diseño** y **Propiedades** con 8 estilos automáticos de encabezado, 36 formatos de numeración, ubicación única por defecto (opción dual explícita), *"No contar esta hoja"*, número único y reglas de primera/pares/impares.
- **Helper IA mejorado:** redacta directamente en la hoja, aplica degradados, encabezados/pies, numeración, fondos y márgenes con contorno animado renovado y terminología actualizada (**Lazo**).
- **Más elementos vectoriales:** 13 nuevas formas, marcos y cuadros, +24 iconos SVG y 54 emojis/símbolos.
- **Inicio y Actualizaciones reorganizados:** separación clara entre **Hoja en blanco**, **Importar (PDF/DOCX/Respaldo)** y **Plantillas**, y modal dividido en **La App**, **Sobre Layo** y **Actualizaciones**.

### Versión 7.0.0
- **Cubeta siempre visible, conmutación directa y pintura en formas:** la barra rápida de dibujo permanece visible sobre el lienzo y fija en el panel **Dibujar**; volver a pulsar **Cubeta** regresa a **Seleccionar** sin salir del apartado, y un clic con cubeta pinta directamente formas vectoriales, líneas, marcos o el fondo de la hoja.
- **Deduplicación inteligente de Assets:** las imágenes repetidas se detectan por huella criptográfica (`SHA-256`) para evitar duplicados en tu librería local.
- **Convertir proyectos en plantillas:** guarda cualquier documento actual como plantilla reutilizable en **Mis plantillas**.
- **Estudio realista de plantillas y CVs renovados:** miniaturas renderizadas en vivo sobre hoja real, inspector lateral interactivo, personalización directa de colores de acento, títulos y formato, y cuatro currículums optimizados.
- **Precisión 1:1 exacta e Impresión rápida directa:** tipografía base unificada (`11 pt`), coincidencia milimétrica entre editor y salida impresa y despacho directo de impresión en un clic.

### Versión 6.5.0
- **Fidelidad 1:1 de impresión directa y PDF:** escalado uniforme sin distorsión ni desbordamiento en imágenes y elementos, respetando márgenes, recortes y tamaños exactos de hoja.
- **Edición de texto directa y menú contextual estable:** doble clic limpio sin saltos de posición ni arrastre accidental, menú contextual confiable sobre imágenes, formas, encabezados y pies de página, y pegado de imágenes flotantes (`in-front`, anclaje fijo en página).
- **Sistema completo de encabezados, pies y numeración:** configuración desde **Propiedades** con estilos de numeración (`1`, `1 / N`, `Pág. 1`), posición, exclusión de conteo por página (**No contar en numeración**), primera página / pares-impares distintos y encabezados/pies únicos.
- **Selector de color en vivo con matriz multi-tono:** rueda cromática + tonos preestablecidos de aplicación inmediata sin botón de confirmación.
- **Plantillas CV con retratos y asistentes guiados:** cuatro variantes de Currículum Vitae sin solapamientos (con retratos profesionales y variante minimalista sin foto), **Editor de contenido de etiquetas** con sincronización en cuadrícula, asistente guiado para **cuadrículas 3×3 y 6×1** (redimensionado sincronizado o individual con `Mayús`) y creador de **credenciales CR80 (`85.6 × 53.98 mm`)**.
- **Changelog estilo feed y catálogo de atajos:** nuevo tablero de novedades con banner y perfil de creador, reacciones y demos visuales animadas, además de la vista de **Ayuda** reorganizada por categorías de atajos de teclado.
- **Revisión Helper IA e Imagen a editable en nueva hoja:** barra flotante mejorada (**Aceptar**, **Re-editar**, **Contexto**, **Cancelar**), modal comparativo `HelperReviewModal` y reconstrucción por capas optimizada enviada automáticamente a una nueva página independiente.

### Versión 5.5.0
- **Pestaña Helper (Asistente IA en vivo):** al abrirse reemplaza el panel de **Propiedades** y añade accesos en la barra izquierda (**Helper IA**) con modos de chat especializados (*Doc & App*, *Edición IA*, *Tipografía*, *Audio*, *Capas*). Aplica cambios con contorno pulsante, escritura gradual en vivo y botones flotantes.
- **Dibujo vectorial avanzado:** **Pluma** con dobles manejadores Bézier en cualquier punto seleccionado, **Conectores rectos** (*Selección*, *Relleno* y *Vacío*), **Brocha de selección** libre, visor cuadrado redondeado en el **Gotero** y **Cubeta** *scanline* optimizada.
- **Texto con plantillas, Assets unificados y Capas visuales:** cajón de **Texto** con formas con texto y bloques prearmados, sección **Assets** unificada (**Fotos** + **Formas** persistentes en IndexedDB), auditoría de fuentes sin imágenes y transcripción de audio.

### Versión 4.5.2
- **Sección Changelog integrada:** nueva opción **Changelog** en la barra lateral izquierda (debajo de **Ayuda**).
- **Encabezados y pies de página únicos:** renderizado por hoja y opciones de clic derecho **«Personalizar encabezado único»** y **«Personalizar pie único»**.
- **Imágenes libres y anclaje al texto:** inserción libre al pegar o arrastrar y opción **«Anclar al texto»**.
- **Formato predeterminado:** tipografía inicial en **Arial, 20 pt, negro (`#000000`)**.

### Versiones 4.5.0 — 4.5.1
- **Pluma vectorial con suavizado:** curvas Bézier limpias sobre el lienzo.
- **Redondeo de esquinas estilo Word** y configuración base de empaquetado Windows (Electron + NSIS).

### Versión 4.0
- **Edición directa en página**, **importación DOCX/PDF**, **sistema de cursores personalizables** y **selección ampliada** por página o proyecto completo.

### Versión 3.0
- **Centro de Impresión y Cola local**, **plantillas inteligentes en cuadrícula** y **almacenamiento local en IndexedDB**.

## Versión web y servidor Helper

```bash
bun install
bun run dev
```

Compilación web: `bun run build` · Verificación de tipos: `bun run lint` · Producción: `npm start`.
Las funciones de **Helper IA** requieren configurar `GEMINI_API_KEY` en el entorno del servidor (`.env` o Settings > Secrets).

## Descargas

**[Descargar la última versión para Windows](https://github.com/Layo12gamer/PrintApp/releases/latest)**

Consulta [todas las versiones](https://github.com/Layo12gamer/PrintApp/releases). La publicación del instalador `v7.5.1` en GitHub Releases se genera mediante GitHub Actions tras subir los cambios de `package.json` (`7.5.1`) a la rama `main`.

## Desarrollo

Consulta el código fuente y utiliza [Issues](https://github.com/Layo12gamer/PrintApp/issues) para informar de errores o proponer mejoras.

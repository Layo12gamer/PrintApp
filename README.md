# Print App (v5.5.0)

**Print App** es un editor de documentos, herramienta de maquetación y centro de impresión local desarrollado por **layCO Software**.

<p align="center">
  <a href="https://github.com/Layo12gamer/PrintApp/releases/latest"><strong>⬇️ DESCARGAR PRINT APP</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Layo12gamer/PrintApp/releases">Todas las versiones</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Layo12gamer/PrintApp/issues">Soporte</a>
</p>

**Windows:** el flujo de publicación automática (`release-windows.yml`) genera el instalador `.exe` y el manifiesto `latest.yml` en **GitHub Releases** cuando se sube la versión a `main` o se ejecuta el workflow manualmente. Descarga únicamente los archivos desde la sección **Assets** de una publicación oficial.

## Novedades recientes (v3.0 → v5.5.0)

### Versión 5.5.0 (actual)
- **Pestaña Helper (Asistente IA en vivo):** al abrirse reemplaza el panel de **Propiedades** y añade accesos en la barra izquierda (**Helper IA**) con modos de chat especializados (*Doc & App*, *Edición IA*, *Tipografía*, *Audio*, *Capas*). Aplica cambios con contorno pulsante en el color de acento elegido, escritura gradual en vivo y botones flotantes (**Acelerar**, **Finalizar tarea**, **Pedir cambios** y **Descartar**).
- **Dibujo vectorial avanzado:** **Pluma** con dobles manejadores Bézier en cualquier punto seleccionado, **Conectores rectos** (*Selección*, *Relleno* y *Vacío*), **Brocha de selección** libre (para mover objetos sin texto, rellenar o recortar imágenes a PNG transparente), visor cuadrado redondeado en el **Gotero** y **Cubeta** *scanline* optimizada para PNG transparentes y polígonos.
- **Texto con plantillas, Assets unificados y Capas visuales:** cajón de **Texto** con formas con texto y bloques prearmados (*firma, dirección, carta, checklist*), sección **Assets** unificada (**Fotos** persistentes + **Formas** editadas guardadas en IndexedDB), nuevos elementos vectoriales y miniaturas reales en **Capas**.
- **Auditoría de fuentes (sin imágenes):** inspecciona familias tipográficas, tamaños en `pt` y colores únicamente sobre texto del documento y cuadros de texto.
- **Transcripción de audio:** convierte grabaciones `MP3`, `WAV`, `OGG`, `M4A`, `AAC`, `FLAC` y `WEBM` en párrafos editables insertables en la hoja.
- **Imagen a documento editable por capas:** descompone imágenes en formas vectoriales y cuadros de texto independientes ordenados del fondo al frente.
- **Wiki de Changelog completa:** reemplaza la vista simple por una wiki con métricas calculadas, buscador, filtros, notas técnicas (*Mecanismo → Impacto*) y matriz comparativa por versión.
- **Plantillas profesionales prellenadas:** incluye **Currículum Vitae**, **Carta Formal**, **Carta de Recomendación**, **Cotización / Presupuesto**, **Flyer Promocional** y **Portada de Informe** listas para editar.

### Versión 4.5.2
- **Sección Changelog integrada:** nueva opción **Changelog** en la barra lateral izquierda (debajo de **Ayuda**).
- **Encabezados y pies de página únicos:** renderizado por hoja y opciones de clic derecho **«Personalizar encabezado único»** y **«Personalizar pie único»**.
- **Imágenes libres y anclaje al texto:** inserción libre al pegar o arrastrar y opción **«Anclar al texto»**.
- **Formato predeterminado y rueda de color:** tipografía inicial en **Arial, 20 pt, negro (`#000000`)** y confirmación explícita de color.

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

Consulta [todas las versiones](https://github.com/Layo12gamer/PrintApp/releases). La publicación del instalador `v5.5.0` en GitHub Releases se genera mediante GitHub Actions tras subir los cambios de `package.json` (`5.5.0`) a la rama `main`.

## Desarrollo

Consulta el código fuente y utiliza [Issues](https://github.com/Layo12gamer/PrintApp/issues) para informar de errores o proponer mejoras.

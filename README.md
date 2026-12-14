# Print App — layCO Software (v4.0)

<p align="center">
  <strong>Espacio de trabajo profesional de escritorio para edición documental directa, diseño gráfico, maquetación editorial, importación inteligente de PDF/DOCX y gestión de impresión para centros de copiado, papelerías y estudios de diseño.</strong>
</p>

---

## 🌟 Novedades de la Versión 4.0 (Evolución desde v3.0)

### 1. Sistema de Edición Directa de Documentos (Estilo Procesador Real)
- **Escritura directa al hacer clic en cualquier página**: haz clic en el área de texto de la hoja para comenzar a escribir al instante sin necesidad de insertar cuadros de texto previos ni carteles superpuestos.
- **Edición completa y fluida**: creación de párrafos con `Enter`, retroceso y suprimir, selección múltiple de texto, atajos de teclado (`Ctrl+C`, `Ctrl+X`, `Ctrl+V`, `Ctrl+A`, `Ctrl+Z`, `Ctrl+Y`), navegación con teclas de dirección y formato enriquecido completo.
- **Tablas, imágenes en línea e hipervínculos**: inserta tablas editables desde la cinta o el menú contextual (selector visual 6×6), enlaces web y fotografías integradas dentro del flujo de texto.
- **Paginación automática y saltos manuales**: cuando el texto supera el margen inferior, el contenido excedente fluye automáticamente a la página siguiente; permite crear saltos manuales con `Ctrl + Enter` (o botón *Salto página*) y fusionar páginas al presionar `Retroceso` al inicio de una hoja.
- **Convivencia real con objetos flotantes**: los cuadros de texto independientes, imágenes, formas e iconos coexisten sin interferir con la escritura principal del documento.

### 2. Menú Contextual Inteligente Propio de Print App
- **Clic derecho nativo de la aplicación** adaptado automáticamente al contexto bajo el cursor:
  - **Página vacía**: Deshacer, Rehacer, Cortar, Copiar, Pegar, Seleccionar todo, Insertar texto, Cuadro de texto, Imagen, Forma, Tabla, Página y Opciones de página.
  - **Texto seleccionado**: Cortar, Copiar, Pegar, Seleccionar todo, Negrita, Cursiva, Subrayado, Color, Resaltado, Insertar enlace y Opciones de párrafo.
  - **Imagen seleccionada**: Reemplazar, Recortar, Ajuste de texto (6 modos), Posicionamiento, Voltear, Rotar 90°, Capas, Bloquear, Eliminar y Propiedades.
  - **Forma o dibujo seleccionado**: Relleno/contorno/opacidad, Voltear, Rotar 90°, Organizar capas, Agrupar/Desagrupar, Bloquear y Eliminar.
  - **Selección múltiple, Cuadrícula de plantilla y Miniaturas de página**.
- **Estados limpios**: las acciones no disponibles (como *Pegar* con el portapapeles vacío o *Deshacer/Rehacer* sin historial) se muestran desactivadas de forma clara sin alertas intrusivas.

### 3. Sistema Avanzado de Imágenes, Ajuste de Texto y Anclaje
- **6 modos de ajuste de texto**: *En línea con el texto*, *Cuadrado*, *Estrecho*, *Arriba y abajo*, *Detrás del texto* y *Delante del texto*, con reflujo real alrededor de imágenes flotantes tanto en edición como en renderizado.
- **3 modos de anclaje**: *En línea*, *Mover con el texto* y *Fijo en la página*.
- **Control total de transformación**: tiradores en esquinas y lados, bloqueo de proporción, recorte visual, reemplazo conservando posición, volteo horizontal/vertical y rotación rápida de 90°.

### 4. Galería Visual de Formas Vectoriales y Creación por Arrastre
- **28 formas vectoriales en 4 categorías** (*Básicas*, *Líneas y flechas*, *Diagramas* y *Decorativas*) mostradas con miniaturas SVG reales en lugar de listas de solo texto.
- **Dibujo interactivo al arrastrar**: selecciona una forma y trázala directamente sobre la hoja con vista previa en vivo (mantén `Shift` para mantener proporción 1:1 en cuadrados, círculos y polígonos).

### 5. Herramientas de Dibujo, Borrador Circular y Cuentagotas con Lupa
- **Control de trazo completo**: ajuste de grosor (`mm`), opacidad (`%`) y estilo de línea (*Sólido*, *Guiones* y *Puntos*) sincronizado entre el lienzo, las formas y la exportación a PDF.
- **Borrador vectorial de precisión**: recorte limpio de trazos por segmentos con cursor circular dinámico cuyo diámetro coincide exactamente con el grosor configurado y el nivel de zoom activo.
- **Cuentagotas no destructivo**: lupa cromática flotante que captura colores exactos de la página sin alterar la selección y restaura automáticamente la herramienta o forma armada previamente.

### 6. Importador Unificado de PDF (con Respaldo OCR) y Word (.docx)
- **Motor dual inteligente**:
  - **PDF (`.pdf`)** mediante `pdfjs-dist` con detección automática de texto, dimensiones físicas exactas, renderizado de alta fidelidad y respaldo **OCR en el navegador (`tesseract.js`)** para documentos escaneados.
  - **Microsoft Word (`.docx`)** mediante `JSZip` + parser OOXML estructurado con soporte de encabezados, párrafos, formato enriquecido, tablas, imágenes incrustadas y múltiples páginas.
- **Flujo inteligente según contexto**:
  - **Desde Inicio / Dashboard**: importa directamente todas las páginas del archivo en un nuevo proyecto listo para editar.
  - **Dentro de un proyecto abierto**: abre el **Selector Visual de Páginas** con miniaturas, selección individual o por rangos (`1-3, 5`), preservación estricta del orden original ascendente y elección de inserción (*Al final*, *Después de la página actual* o *Al principio*).

### 7. Sistema de Cursores SVG Dinámicos y Personalizables
- **Cursores vectoriales propios de Print App** para cada acción del estudio (selección, texto, movimiento, redimensionamiento rotacional, rotación, pluma, lápiz, pincel, borrador circular, cuentagotas, cubeta, recorte, mano y zoom).
- **Configuración dedicada en Ajustes (*Cursores y herramientas*)**:
  - Tamaño configurable: **Compacto (24 px)**, **Normal (28 px)** y **Grande (32 px)**.
  - Estilos visuales: **Print App (Violeta estudio)**, **Clásico (Tinta neutra)** y **Minimalista (Trazo fino)**.
  - Contraste **Estándar** o **Alto contraste**, toggle de indicadores visuales y **área interactiva de prueba de 9 herramientas** en tiempo real.

### 8. Panel de Inicio Renovado y Portapapeles Limpio
- **Nuevo Inicio y creación de proyectos**: accesos directos a *Documento en blanco*, *Importar PDF*, *Importar DOCX*, *Crear desde plantilla*, *Tamaño personalizado*, *Abrir proyecto existente* y *Proyectos recientes*.
- **Portapapeles unificado y silencioso**: copiar, cortar y pegar texto enriquecido, imágenes o elementos gráficos entre el sistema y el lienzo sin carteles molestos de error cuando el portapapeles está vacío.

---

## 🎨 Capacidades Base Conservadas (Desde v3.0)

- **Centro de Impresión Profesional Backstage (Imprimir)**: interfaz propia de Print App sin visores genéricos de navegador, selección de impresoras locales, copias, doble cara (duplex), intercalado, escala física exacta en milímetros y notificación de impresión integrada.
- **Visualizador Multipágina Continuo**: vista individual, doble página y cascada continua con reglas vivas en `mm`/`cm`, cuadrícula magnética y guías de margen.
- **Pluma Bézier Vectorial y Cubeta Flood Fill**: edición de nodos curvos, esquinas independientes por esquina y relleno inteligente con tolerancia ajustable.
- **Plantillas para Producción Masiva**: invitaciones doble cara, kits de branding/packaging, tarjetas de presentación, certificados y calendarios.
- **Almacenamiento 100% Local en IndexedDB**: persistencia privada en el navegador (`idb`) con autoguardado, historial de versiones por proyecto, cola de impresión y respaldos `.laycoprint.json`.

---

## 💻 Requisitos del Sistema

- **Sistema Operativo**: Windows 11 / Windows 10 (o macOS / Linux moderno).
- **Navegador**: Microsoft Edge o Google Chrome actualizados.
- **Node.js**: versión 20 LTS o superior.

---

## 🚀 Instalación y Puesta en Marcha

1. Abre **PowerShell** o **CMD** en la carpeta del proyecto:
   ```bash
   cd ruta/al/proyecto
   ```

2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo local:
   ```bash
   npm run dev
   ```

4. Abre la aplicación en tu navegador:
   ```text
   http://localhost:3000
   ```

### Compilación para Producción

```bash
npm run build
npm run preview
```

---

## 🖨️ Consejos para Impresión Exacta en Windows 11

1. Haz clic en **Imprimir** en la barra superior o presiona `Ctrl + P`.
2. Revisa la vista previa en escala real y selecciona tu impresora local (ej. EPSON L3250 Series).
3. En el diálogo de impresión final de Windows, selecciona **Escala: 100% (Tamaño real)** para respetar exactamente las dimensiones en milímetros del diseño.

---

## 📋 Registro de Cambios (Changelog v3.0 → v4.0)

### Versión 4.0
- **Editor documental directo**: clic directo para escribir en página, tablas, imágenes en línea, enlaces, auto-paginación por desbordamiento, `Ctrl+Enter` para saltos de página y `Retroceso` para unir páginas.
- **Menú contextual inteligente propio**: detección automática de página vacía, texto seleccionado, imagen, forma/dibujo, multiselección, cuadrícula y miniaturas de página.
- **Importador unificado PDF + OCR y DOCX**: conversión con `pdfjs-dist`, respaldo OCR (`tesseract.js`), parser `.docx` mejorado e `ImportPageSelectorModal` para importación selectiva dentro de proyectos abiertos.
- **Sistema de imágenes y formas avanzado**: 6 modos de ajuste de texto, 3 modos de anclaje, 28 formas SVG categorizadas con creación por arrastre (`Shift` 1:1) y soporte de trazos punteados (`dotted`) en lienzo y PDF.
- **Borrador circular, cuentagotas con lupa y cursores dinámicos**: tamaños `Compacto (24 px)`, `Normal (28 px)` y `Grande (32 px)`, 3 estilos visuales, alto contraste y banco de pruebas en Ajustes.
- **Inicio y portapapeles mejorados**: tarjetas directas para PDF/DOCX/En blanco y manejo limpio del portapapeles sin alertas intrusivas.

### Versión 3.0
- **Centro de Impresión Backstage propio** y **Visualizador Multipágina Continuo** estilo escritorio.
- **Resiliencia en IndexedDB (`withDb`)**, **Pluma Bézier vectorial**, **Cubeta Flood Fill**, **Plantillas masivas** e identidad visual oficial de Print App.

---

<p align="center">
  <strong>layCO Software</strong> — Desarrollado exclusivamente para Print App.
</p>


---

## 📦 Distribución pública y aplicación de Windows

**Estado de distribución:** la versión web es el producto disponible en este repositorio. El instalador de Windows (`.exe`) y las actualizaciones automáticas todavía están en preparación; no descargues instaladores de terceros ni asumas que existe una versión de escritorio publicada hasta que aparezca un archivo oficial en [Releases](https://github.com/Layo12gamer/PrintApp/releases).

- **Código fuente:** [GitHub — PrintApp](https://github.com/Layo12gamer/PrintApp)
- **Versiones y descargas oficiales:** [GitHub Releases](https://github.com/Layo12gamer/PrintApp/releases)
- **Estado de validación automática:** [GitHub Actions](https://github.com/Layo12gamer/PrintApp/actions)
- **Contexto compartido para asistentes de IA:** [AI_HANDOFF.md](./AI_HANDOFF.md)
- **Contexto técnico del proyecto:** [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md)
- **Historial de cambios asistidos:** [docs/AI_CHANGELOG.md](./docs/AI_CHANGELOG.md)

### Cómo se publicará la versión de Windows

La meta es distribuir un instalador NSIS `.exe` desde GitHub Releases y ofrecer actualizaciones automáticas mediante el mecanismo de actualización elegido para la aplicación de escritorio. Esto se anunciará como disponible únicamente después de probar una instalación limpia y una actualización real entre dos versiones.

### Aviso para colaboradores y asistentes de IA

Antes de modificar el proyecto, lee [AI_HANDOFF.md](./AI_HANDOFF.md) y [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md). Registra los cambios verificados y las pruebas realizadas en [docs/AI_CHANGELOG.md](./docs/AI_CHANGELOG.md). No publiques secretos, no afirmes que una compilación pasó si no la ejecutaste y no anuncies descargas que todavía no existan.

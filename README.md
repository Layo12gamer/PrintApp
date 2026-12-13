# Print App — layCO Software (v2.0)

Sistema web local profesional de preparación, maquetación inteligente y gestión de impresión para papelería, desarrollado para ejecutarse en navegadores modernos de Windows 11.

## Novedades principales (Versión 2.0)

- **Interfaz híbrida Word + Editor Gráfico**: barra superior unificada, cinta de herramientas por categorías (`Inicio`, `Insertar`, `Diseño`, `Imágenes`, `Formato`, `Organización`, `Vista`, `Impresión`) y paneles laterales colapsables.
- **Zoom y navegación del lienzo**: rueda del ratón, `Ctrl + rueda`, barra espaciadora + arrastrar, porcentaje en vivo, página completa, ancho de página y centrado automático sin alterar las medidas físicas (`mm` / `cm`).
- **Plantillas de impresión inteligentes**: 1, 2, 4, 6, 9 y 12 imágenes por página, credencial, etiquetas, pegatinas y plantillas personalizadas con paginación automática y edición grupal sincronizada (`Shift` edita una imagen individual).
- **Edición visual avanzada**: editor de recorte no destructivo, bordes sólidos/discontinuos, esquinas redondeadas, sombra suave, transparencia, ajustes visuales (brillo, contraste, saturación, temperatura, grises, blanco y negro) y aplicación de estilo a toda la plantilla.
- **Formas, dibujo libre, iconos y rueda de color**: rectángulos, círculos, estrellas, flechas, líneas de corte, lápiz, pincel, borrador, iconos vectoriales, símbolos/emojis y selector circular de color sólido o degradado.
- **Reglas, cuadrícula y personalización**: reglas en `mm`/`cm`, cuadrícula visual con ajuste magnético, menú contextual con clic derecho, modo claro/oscuro y colores de acento personalizables.

## Requisitos en Windows 11

- **Node.js 20 LTS o superior** (incluye `npm`).
- Navegador moderno en Windows 11 (**Microsoft Edge** o **Google Chrome**).

## Instalación y ejecución local

1. Abre **PowerShell** o **Símbolo del sistema (CMD)** en Windows 11 dentro de la carpeta del proyecto.
2. Instala las dependencias una sola vez:
   ```bash
   npm install
   ```
3. Inicia la aplicación en modo local:
   ```bash
   npm run dev
   ```
4. Abre en Microsoft Edge o Google Chrome la dirección mostrada en consola (`http://localhost:3000`).

### Modo producción local (opcional)

```bash
npm run build
npm run preview
```

## Consejos para precisión de impresión en Windows 11

- Al presionar **Imprimir ahora** en **Print App** de **layCO**, selecciona en el cuadro de impresión de Edge/Chrome:
  - **Más opciones → Escala: Tamaño real (100%)** (o **Predeterminado / 100%**).
  - **Tamaño del papel**: debe coincidir con el formato configurado en la hoja (`A4`, `Carta`, `Oficio`, `Legal` o `A3`).
- Todos los proyectos, plantillas personalizadas, imágenes originales intactas y trabajos de impresión se conservan localmente en **IndexedDB** del navegador sin servidores externos.

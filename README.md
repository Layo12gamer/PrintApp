# Print App — layCO Software (v3.0 Ultimate)

<p align="left">
  <img src="/assets/aistudio/AppIco_8f9019d8.jpeg" width="72" height="72" alt="Print App Icon" style="border-radius: 14px;" />
</p>

Sistema profesional de preparación, maquetación inteligente, diseño editorial y gestión de impresión para papelerías, centros de impresión y pequeños negocios, desarrollado para ejecutarse de forma local en navegadores modernos de Windows 11.

## Novedades principales (Versión 3.0)

- **Sistema de visualización multipágina avanzado**: visualización de una página, dos páginas o rejilla multipágina con zoom independiente de la rueda del desplazamiento (`Ctrl + rueda` para zoom, rueda normal para desplazamiento vertical/horizontal), reglas en vivo (`mm` / `cm`), guías de margen y centrado automático.
- **Invitaciones de doble cara (Frente y Reverso)**: plantillas específicas con gestión independiente y simultánea de ambas caras, volteo por borde largo o corto, y copiado de elementos entre caras.
- **Kits de Branding y Packaging**: paquetes profesionales para identidad visual corporativa, kits de cumpleaños, bodas, papelería personalizada y empaques con paletas de marca compartidas.
- **Biblioteca de plantillas profesionales**: invitaciones, tarjetas de presentación (8x), diplomas, certificados, calendarios, planners semanales, etiquetas y cuadrículas automáticas con paginación inteligente.
- **Centro de impresión y preparación profesional**: configuración de sangrado, marcas de corte, marcas de registro, márgenes de seguridad, selección de impresora, número de copias, modo folleto / libro, impresión a doble cara y vista previa de producción física.
- **Herramientas gráficas y vectoriales profesionales**: pluma vectorial con edición de nodos Bézier, esquinas individuales personalizables, herramienta cubeta de relleno con tolerancia sobre imágenes y formas, cuentagotas cromático y sistema integrado de cursores personalizados.
- **Almacenamiento local seguro en IndexedDB**: conservación íntegra de proyectos, versiones, imágenes originales en alta resolución y cola de trabajos de impresión.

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

- Al utilizar el **Centro de impresión** de **Print App (v3.0)** de **layCO**, selecciona:
  - **Escala: Tamaño real (100%)** (o **Predeterminado / 100%**).
  - **Tamaño del papel**: acorde al formato configurado (`A4`, `Carta`, `Oficio`, `Legal`, `A3` o personalizado).
- Todos los archivos y recursos se almacenan de forma local y privada en el navegador.

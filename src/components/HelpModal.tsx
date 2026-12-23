import React from 'react';
import { FileClock, HelpCircle, Keyboard, Layers, MousePointer2, Palette, Printer, X } from 'lucide-react';
import { LaycoCrownBadge, PrintAppBrandLogo } from './icons/PrintAppIcons';

interface HelpModalProps {
  onClose: () => void;
  onOpenChangelog?: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose, onOpenChangelog }) => {
  const [isClosing, setIsClosing] = React.useState(false);
  const requestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onClose(), 190);
  };
  const shortcutGroups = [
    {
      category: 'Archivo y General',
      items: [
        ['Ctrl + S', 'Guardar proyecto manualmente al instante en IndexedDB'],
        ['Ctrl + P', 'Abrir Centro de Impresión 1:1 y vista previa'],
        ['Ctrl + F', 'Buscar y reemplazar texto en todo el proyecto'],
        ['Ctrl + Z / Ctrl + Y', 'Deshacer y rehacer movimientos o cambios'],
      ],
    },
    {
      category: 'Selección, Edición y Cuadrículas',
      items: [
        ['Clic en hoja', 'Coloca el cursor directamente en la línea disponible más cercana'],
        ['Doble clic', 'Entrar en edición de un cuadro de texto sin moverlo'],
        ['Ctrl + C / Ctrl + V', 'Copiar o pegar imágenes libres aunque estés escribiendo'],
        ['Ctrl + D', 'Duplicar la selección actual'],
        ['Ctrl + G / Ctrl + Mayús + G', 'Agrupar o desagrupar objetos'],
        ['Clic derecho', 'Menú contextual en hoja, márgenes, texto, formas o encima de imágenes'],
      ],
    },
    {
      category: 'Navegación y Precisión en Lienzo',
      items: [
        ['Flechas / Mayús + Flechas', 'Mover elementos seleccionados 1 mm o 5 mm'],
        ['Espacio + Arrastrar', 'Desplazar el área de trabajo cómodamente'],
        ['Ctrl + Rueda del ratón', 'Acercar o alejar el zoom de la hoja'],
        ['Supr / Retroceso', 'Eliminar elementos seleccionados'],
      ],
    },
  ];

  const tips = [
    {
      icon: MousePointer2,
      title: 'Clic directo y recorte en la hoja',
      desc: 'Haz clic en la hoja para empezar a escribir al instante y usa Recortar directo sobre el lienzo sin ventanas extra ni saltos de caja.',
    },
    {
      icon: Palette,
      title: 'Degradados, Cuentagotas y Lazo',
      desc: 'Abre cualquier selector de color para elegir degradados predeterminados, activar el cuentagotas o usar Lazo sobre formas e imágenes.',
    },
    {
      icon: Layers,
      title: 'Tarjetas, Encabezados y Cuadrículas',
      desc: 'Edita una tarjeta individual o todas desde el menú contextual, añade campos o formas y actualiza cuadrículas en un clic.',
    },
    {
      icon: Printer,
      title: 'Impresión 1:1 y Cola local segura',
      desc: 'Impresión directa en formato Original 1:1 sin recortes inesperados, y cola de trabajos persistente página por página.',
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/72 backdrop-blur-sm flex items-center justify-center p-4 ${
        isClosing ? 'layco-modal-backdrop-out' : 'layco-modal-backdrop'
      }`}
      onClick={requestClose}
    >
      <div
        className={`layco-panel border rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh] ${
          isClosing ? 'layco-modal-panel-out' : 'layco-modal-panel'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#252531] flex items-center justify-between bg-[#F5F3FF]/70 dark:bg-[#121218]">
          <div className="flex items-center gap-3">
            <PrintAppBrandLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Centro de Ayuda y Atajos · Print App
                </h2>
                <LaycoCrownBadge />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Catálogo completo de atajos de teclado, herramientas e impresión 1:1.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Cerrar ayuda"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-[#191922] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tips.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  key={t.title}
                  className="p-3.5 rounded-xl border border-slate-200/80 dark:border-[#252531] bg-[#FAF9FF] dark:bg-[#121218] space-y-1.5"
                >
                  <div className="flex items-center gap-2 layco-accent-text font-semibold text-xs">
                    <Icon className="w-4 h-4" />
                    <span>{t.title}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {t.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            {shortcutGroups.map((group) => (
              <div
                key={group.category}
                className="rounded-xl border border-slate-200 dark:border-[#252531] overflow-hidden"
              >
                <div className="px-4 py-2 bg-slate-50 dark:bg-[#121218] border-b border-slate-200 dark:border-[#252531] flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Keyboard className="w-3.5 h-3.5 layco-accent-text" />
                  <span>{group.category}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-[#252531]">
                  {group.items.map(([keys, desc]) => (
                    <div
                      key={keys}
                      className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-300">{desc}</span>
                      <kbd className="px-2 py-0.5 rounded-md bg-[#F5F3FF] dark:bg-[#121218] border border-[#DDD6FE] dark:border-[#252531] layco-accent-text font-mono text-[11px] whitespace-nowrap shrink-0">
                        {keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#121218] px-4 py-2.5 rounded-xl border border-slate-200/70 dark:border-[#252531]">
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 layco-accent-text" />
              Todos tus proyectos, imágenes originales y colas de impresión permanecen guardados localmente en este equipo.
            </span>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#252531] flex items-center justify-between gap-3">
          {onOpenChangelog ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenChangelog();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#DDD6FE] dark:border-[#252531] text-xs font-medium layco-accent-text hover:bg-[#F5F3FF] dark:hover:bg-[#191922] cursor-pointer"
            >
              <FileClock className="w-3.5 h-3.5" />
              <span>Ver Novedades (v7.5.25)</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={requestClose}
            className="h-9 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

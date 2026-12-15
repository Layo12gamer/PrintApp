import React from 'react';
import { FileClock, HelpCircle, Keyboard, Layers, MousePointer2, Palette, Printer, X } from 'lucide-react';
import { LaycoCrownBadge, PrintAppBrandLogo } from './icons/PrintAppIcons';

interface HelpModalProps {
  onClose: () => void;
  onOpenChangelog?: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose, onOpenChangelog }) => {
  const shortcuts = [
    ['Ctrl + Z / Ctrl + Y', 'Deshacer y rehacer cambios'],
    ['Ctrl + C / Ctrl + X / Ctrl + V', 'Copiar, cortar y pegar elementos o imágenes'],
    ['Ctrl + D', 'Duplicar selección rápidamente'],
    ['Ctrl + G / Ctrl + Mayús + G', 'Agrupar o desagrupar elementos'],
    ['Ctrl + F', 'Buscar y reemplazar texto'],
    ['Ctrl + S', 'Guardar proyecto al instante en IndexedDB'],
    ['Ctrl + P', 'Abrir Centro de Impresión y vista previa'],
    ['Flechas / Mayús + Flechas', 'Mover elementos 1 mm o 5 mm'],
    ['Espacio + Arrastrar', 'Desplazar el lienzo cómodamente'],
    ['Clic derecho', 'Menú contextual inteligente por tipo de elemento'],
  ];

  const tips = [
    {
      icon: MousePointer2,
      title: 'Edición híbrida Word + Diseño',
      desc: 'Activa "Escribir en hoja" desde Inicio para redactar documentos largos o inserta cuadros de texto libres sobre formas e imágenes.',
    },
    {
      icon: Palette,
      title: 'Color, Cuentagotas y Cubeta',
      desc: 'El selector admite HEX, RGB, HSL, degradados lineales/radiales con múltiples paradas, paletas personalizadas, muestreo de píxeles y relleno por tolerancia.',
    },
    {
      icon: Layers,
      title: 'Pluma vectorial y Esquinas',
      desc: 'Traza nodos rectos o curvas Bézier con la herramienta Pluma, ajusta esquinas individuales y ordena capas al instante.',
    },
    {
      icon: Printer,
      title: 'Impresión y Cola local segura',
      desc: 'Configura copias, orientación, calidad y márgenes; confirma siempre manualmente las hojas impresas o reanuda trabajos interrumpidos.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#F5F3FF]/70 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <PrintAppBrandLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Centro de Ayuda · Print App
                </h2>
                <LaycoCrownBadge />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guía rápida de herramientas, maquetación e impresión local.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ayuda"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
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
                  className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-800/50 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-[#6D28D9] dark:text-violet-300 font-semibold text-xs">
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

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Keyboard className="w-4 h-4 text-[#6D28D9] dark:text-violet-400" />
              <span>Atajos de teclado esenciales</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {shortcuts.map(([keys, desc]) => (
                <div
                  key={keys}
                  className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-slate-600 dark:text-slate-300">{desc}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-[#F5F3FF] dark:bg-slate-800 border border-[#DDD6FE] dark:border-slate-700 text-[#5B21B6] dark:text-violet-300 font-mono text-[11px] whitespace-nowrap">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 px-4 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-[#6D28D9]" />
              Todos tus proyectos, imágenes originales y colas de impresión permanecen guardados localmente en este equipo.
            </span>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          {onOpenChangelog ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenChangelog();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#DDD6FE] dark:border-slate-700 text-xs font-medium text-[#6D28D9] dark:text-violet-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
            >
              <FileClock className="w-3.5 h-3.5" />
              <span>Ver Wiki Changelog (v5.5.0)</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

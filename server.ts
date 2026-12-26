import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client for text, vision, and structured JSON via Interactions API
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta Gemini client for audio transcription (gemini-3.5-transcribe)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function requireApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    res.status(503).json({
      error:
        'Falta configurar GEMINI_API_KEY en el servidor (Settings > Secrets).',
    });
    return false;
  }
  return true;
}

function normalizeAudioMimeType(rawMime: string, fileName?: string): string {
  const lower = (rawMime || '').toLowerCase().trim();
  const ext = (fileName || '').split('.').pop()?.toLowerCase() ?? '';
  if (lower === 'audio/mp3' || lower === 'audio/mpeg' || ext === 'mp3') {
    return 'audio/mp3';
  }
  if (lower === 'audio/wav' || lower === 'audio/wave' || lower === 'audio/x-wav' || ext === 'wav') {
    return 'audio/wav';
  }
  if (lower === 'audio/ogg' || lower === 'application/ogg' || ext === 'ogg' || ext === 'oga') {
    return 'audio/ogg';
  }
  if (lower === 'audio/webm' || ext === 'webm') {
    return 'audio/webm';
  }
  if (lower === 'audio/flac' || lower === 'audio/x-flac' || ext === 'flac') {
    return 'audio/flac';
  }
  if (lower === 'audio/aac' || ext === 'aac') {
    return 'audio/aac';
  }
  if (lower === 'audio/mp4' || lower === 'audio/m4a' || lower === 'audio/x-m4a' || ext === 'm4a' || ext === 'mp4') {
    return 'audio/mp4';
  }
  if (lower.startsWith('audio/')) {
    return lower;
  }
  return 'audio/mp3';
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg =
    err instanceof Error ? err.message : 'Error al comunicarse con Gemini.';
  if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
    return {
      status: 403,
      message:
        'Permiso denegado por Gemini API. Verifica tu clave en Settings > Secrets.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('API key not valid')) {
    return {
      status: 400,
      message:
        'La clave GEMINI_API_KEY no es válida. Revísala en Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
    return {
      status: 429,
      message:
        'Límite de solicitudes alcanzado temporalmente. Intenta de nuevo en unos segundos.',
    };
  }
  return { status: 500, message: rawMsg };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return {};
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as Record<string, unknown>;
    }
    throw new Error('La respuesta de IA no tuvo formato JSON válido.');
  }
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '45mb' }));

// 1. Helper AI Chat & Document/Selection Editor
app.post('/api/helper/chat', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const {
      message,
      chatMode = 'edit',
      changelogSummary,
      selectionContext,
      documentContext,
      headerFooterContext,
      availableHeaderPresets,
      availableNumberFormats,
      history,
      previousPlan,
      refinementNote,
      useWebSearch,
      companionMemory,
      language = 'es',
      pageSnapshotBase64,
      elementsContext,
      commandHint,
      isCallMode,
    } = req.body as {
      message?: string;
      chatMode?: 'general' | 'edit' | 'summary' | 'companion' | 'fonts' | 'audio' | 'vision';
      changelogSummary?: string;
      useWebSearch?: boolean;
      companionMemory?: string[];
      language?: 'es' | 'en';
      pageSnapshotBase64?: string;
      commandHint?: string;
      isCallMode?: boolean;
      elementsContext?: Array<{
        id: string;
        name: string;
        kind: string;
        groupId?: string;
        centerXMm: number;
        centerYMm: number;
        widthMm: number;
        heightMm: number;
        angle?: number;
        wrapMode?: string;
        shapeType?: string;
        textPreview?: string;
        fillColor?: string;
      }>;
      selectionContext?: {
        mode: 'text-selection' | 'textbox' | 'document' | 'shape' | 'none';
        elementId?: string;
        elementName?: string;
        selectedText?: string;
        selectedHtml?: string;
        fullTargetHtml?: string;
      };
      documentContext?: {
        pageTitle?: string;
        paperSummary?: string;
        documentPlainText?: string;
        elementCount?: number;
        skipPageNumbering?: boolean;
        customPageNumberOverride?: string;
        uniqueHeader?: boolean;
        uniqueFooter?: boolean;
        marginsMm?: { top: number; right: number; bottom: number; left: number };
      };
      headerFooterContext?: Record<string, unknown>;
      availableHeaderPresets?: Array<{ id: string; name: string }>;
      availableNumberFormats?: Array<{ id: string; label: string; preview: string }>;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      previousPlan?: string;
      refinementNote?: string;
    };

    const userMessage = (refinementNote || message || '').trim();
    if (!userMessage) {
      res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      return;
    }

    const modeInstructions: Record<string, string> = {
      general: `MODO ACTUAL: Consulta sobre el documento, herramientas de Print App y Changelog Wiki ("general").
- Tu prioridad es responder dudas sobre el contenido del documento actual, explicar cómo funcionan las herramientas de Print App (Pluma con doble control Bézier, Conectores en modos Selección/Relleno/Vacío, Lazo, Gotero con visor, Cubeta scanline, cajón de Texto, Marcos y Cuadros vectoriales, Encabezado y Pie con 8 estilos automáticos y 36 numeradores, Exportar PDF, Centro de Impresión) y responder sobre el historial de versiones (changelogSummary).
- Por defecto establece hasEdit: false y editTarget: "none". SOLO genera updatedHtml, headerFooterPatch o pagePatch cuando el usuario pida explícitamente redactar, modificar o configurar el documento o la hoja (o si envía refinementNote).`,
      edit: `MODO ACTUAL: Edición en vivo del documento ("edit").
- Cuando el usuario pida redactar, mejorar, cambiar tono (divertido, profesional, simple, corporativo, elegante), añadir efectos/degradados visuales o estructurar contenido, genera un HTML limpio y estilizado en updatedHtml con hasEdit: true.
- REGLA CRÍTICA: Escribe y edita SIEMPRE directamente sobre la hoja principal (editTarget: "document" o "selection" si hay texto seleccionado) en lugar de crear cuadros de texto flotantes, salvo que el usuario ya tenga un cuadro seleccionado ("textbox") o pida explícitamente crear un cuadro flotante.
- También puedes configurar encabezado, pie de página, los 8 estilos automáticos de encabezado, los 36 estilos de numeración (una sola ubicación por defecto salvo que el usuario pida dual con allowDualPageNumber: true), fondo o degradado de hoja, márgenes, "no contar esta hoja" (skipPageNumbering) o número único (customPageNumberOverride) devolviendo headerFooterPatch y/o pagePatch.`,
      summary: `MODO ACTUAL: Resumen y análisis editorial con citas ("summary").
- Resume de forma clara el documento, destaca puntos clave y ofrece observaciones concretas citando frases exactas entre comillas.
- Establece hasEdit: false salvo que el usuario pida insertar el resumen o modificar texto directamente.`,
      companion: `MODO ACTUAL: Compañero IA amigable ("companion").
- Habla como un amigo cercano, creativo y genuino que está trabajando junto al usuario en su documento (sin sonar robótico ni corporativo).
- Usa lo que recuerdas del usuario (companionMemory) y el texto/captura de la hoja actual.
- Haz preguntas curiosas, sugiere ideas rápidas y, si el usuario te pide un cambio, aplica editTarget: "document" o "selection" con hasEdit: true y dile "revisa el cambio que hice".`,
      fonts: `MODO ACTUAL: Asesor tipográfico ("fonts").
- Enfócate en diagnosticar fuentes, tamaños en pt, contraste e interlineado de impresión sin analizar imágenes. Establece hasEdit: false salvo que el usuario pida aplicar cambios de fuente/color/degradado al texto seleccionado o al documento.`,
      audio: `MODO ACTUAL: Asistente de audio y transcripciones ("audio").
- Ayuda a limpiar, estructurar, puntuar o dar formato de carta/acta/lista a transcripciones de audio. Si el usuario pide insertarlo o reescribir el texto activo, devuelve el HTML listo directamente en la hoja (editTarget: "document" o "selection") con hasEdit: true.`,
      vision: `MODO ACTUAL: Capas, formas y reconstrucción visual ("vision").
- Asesora sobre organización de capas, descomposición de imágenes a capas editables, recortes poligonales con Conectores/Lazo, marcos y cuadros con imagen interna y guardado de formas personalizadas en Assets. Establece hasEdit: false para consultas de flujo.`,
    };

    const langInstruction =
      language === 'en'
        ? 'Respond in natural, friendly English.'
        : 'Responde siempre en español natural, cercano y útil.';

    const projType =
      documentContext && (documentContext as { projectType?: string }).projectType === 'presentation'
        ? 'presentation'
        : documentContext && (documentContext as { projectType?: string }).projectType === 'screenplay'
          ? 'screenplay'
          : 'document';
    const projectTypeInstruction =
      projType === 'presentation'
        ? `CONTEXTO DEL PROYECTO: PRESENTACIÓN (diapositivas 16:9).
- Estás dentro del estudio de PRESENTACIONES, NO en el editor de documentos de papel.
- Habla siempre de "diapositivas", "transiciones", "Morph", "animaciones", "timeline", "capas", "gráficos", "infografías", "GhostFrame", "DataFlow", "FocusPoint", "MorphData", "WarpStudio", "LayerSync", "SceneFlow" y "SmartCallout".
- NO menciones márgenes de papel A4, encabezados/pies de página, saltos de página ni numeración de documentos salvo que te lo pidan explícitamente.
- REGLA CRÍTICA DE SEPARACIÓN (Propiedades normales vs Animaciones):
  * Si el usuario pide cambiar el aspecto normal de un objeto (ej. "cambia el texto a azul", "hazlo más grande", "cambia la fuente", "centra el título", "cambia el relleno"), usa presentationActions con type: "updateElementProps" y NUNCA crees una animación.
  * Si el usuario pide una animación (ej. "haz que entre desde la izquierda", "agrega rebote", "salida suave"), usa type: "addAnimation" con presetId válido (smooth-slide-up, smooth-slide-left, smooth-slide-right, fade-in-soft, pop-in, zoom-in, bounce-in, rotate-in, elastic-move, blur-in, reveal-wipe, cinematic-in, pulse, floating, shake, fade-out, cinematic-out) sin alterar propiedades base.
  * Si pide ver cómo queda la animación ("previsualiza", "enséñame cómo queda"), usa type: "previewAnimation" (temporal, no modifica el documento).
  * Si pide cambiar la transición de diapositiva, usa type: "setTransition".
- También soporta toggleGhostFrame, focusChartCategories, setMorphData, upsertDataFlowVariable, addSmartCallout, createScene y generateComparisonSlide.`
        : projType === 'screenplay'
          ? `CONTEXTO DEL PROYECTO: GUION AUDIOVISUAL (motor estructurado inspirado en Trelby).
- Estás dentro del estudio de GUION, NO en un documento normal ni en una presentación.
- Habla siempre de "escenas", "encabezados (INT./EXT.)", "acción", "personajes", "diálogos", "acotaciones", "transiciones", "planos", "actos" y "paginación de guion".
- Si el usuario pide escribir una escena, continuar diálogos, convertir una idea en guion, renombrar un personaje o añadir notas de escena, usa screenplayActions (sin usar updatedHtml ni elementOps):
  * insertBlocks: inserta bloques estructurados con type válido ("scene" | "action" | "character" | "dialogue" | "parenthetical" | "transition" | "shot" | "act" | "note") y text (en mayúsculas para scene/character/transition/shot/act).
  * updateBlock: actualiza targetBlockId (text y/o blockType).
  * renameCharacter: renombra fromName a toName en todo el guion.
  * setSceneNote: añade una nota a targetBlockId (scene).
  * setViewMode: cambia vista ("pages" | "continuous" | "draft" | "fullscreen").
- Mantén coherencia dramática, ritmo visual en tiempo presente para Acción y diálogos naturales.`
          : `CONTEXTO DEL PROYECTO: DOCUMENTO (páginas para editar e imprimir).
- Estás dentro del editor de DOCUMENTOS paginados.
- Habla de "páginas", "texto", "párrafos", "tablas", "encabezados y pies", "márgenes", "numeración" e "impresión".
- NO menciones diapositivas, transiciones Morph, timeline ni animaciones de presentación.`;

    const systemInstruction = `Eres Helper, el compañero inteligente integrado en Print App v9.0.0 (layCO Software), un editor profesional con tres estudios separados: Documentos, Presentaciones y Guion.
${langInstruction}

${projectTypeInstruction}

${modeInstructions[chatMode] || modeInstructions.edit}

Reglas de estilo HTML para Print App (cuando hasEdit sea true y modifiques texto):
- Usa párrafos <p>, encabezados <h1>/<h2>/<h3>, listas <ul>/<ol>/<li>, negritas <strong>, cursivas <em> y <span style="..."> con estilos inline válidos.
- Por defecto usa tinta negra (#000000) para el texto base salvo que el usuario pida otro color o degradado.
- Puedes aplicar estilos visuales reales en CSS inline: font-family (ej. 'Great Vibes', 'Caveat', 'Dancing Script' para firmas, 'Playfair Display', 'Plus Jakarta Sans', 'DM Sans', 'Montserrat', 'Oswald', 'Roboto Slab', 'JetBrains Mono'), font-size (en pt, ej. 14pt, 20pt, 26pt), color (#hex), background-color, text-shadow, letter-spacing, line-height, border-left, padding, border-radius.
- Para DEGRADADOS EN LETRAS usa exactamente: <span data-text-gradient="true" style="background-image: linear-gradient(90deg, #6D28D9, #EC4899); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;">texto</span>.
- NO uses clases CSS externas ni <script> ni markdown; usa únicamente HTML semántico con estilos inline.
- Si el usuario tiene texto seleccionado ("selectedText" / "selectedHtml") y pide mejorarlo, devuelve en updatedHtml la versión mejorada de esa parte con editTarget: "selection". Si NO hay cuadro de texto seleccionado, usa editTarget: "document" para escribir directamente en la hoja.
- Si el usuario pide cambiar encabezados, pie de página o numeración, usa los IDs exactos de availableHeaderPresets y availableNumberFormats en headerFooterPatch.
- Si el usuario pide cambiar el fondo de la página, omitir la página del conteo, asignar un número único a esta hoja, poner un encabezado/pie único o cambiar márgenes, devuelve pagePatch.
- Si solo es una pregunta informativa sin cambios al documento, establece hasEdit: false.
- Si el usuario pide mover, redimensionar, rotar, centrar, agrupar, desagrupar, duplicar, eliminar, cambiar color/borde/redondeo, cambiar el ajuste de texto ("wrapMode": inline/square/tight/top-bottom/behind/in-front), o añadir formas/cuadros en el lienzo, devuelve elementOps con las operaciones exactas usando los IDs de elementsContext (NO te limites a cambiar solo texto!).
- Si isCallMode es true, responde en 1-2 frases muy naturales, habladas y directas como un amigo en llamada (sin listas largas ni markdown).`;

    const contextPayload = JSON.stringify(
      {
        chatMode,
        projectType: projType,
        commandHint: commandHint || undefined,
        isCallMode: Boolean(isCallMode),
        selectionContext: selectionContext ?? { mode: 'none' },
        documentContext: documentContext ?? {},
        elementsContext: Array.isArray(elementsContext) ? elementsContext.slice(0, 40) : undefined,
        headerFooterContext: headerFooterContext ?? {},
        companionMemory: Array.isArray(companionMemory) ? companionMemory.slice(-12) : undefined,
        availableHeaderPresets: Array.isArray(availableHeaderPresets)
          ? availableHeaderPresets
          : undefined,
        availableNumberFormats: Array.isArray(availableNumberFormats)
          ? availableNumberFormats
          : undefined,
        changelogSummary:
          typeof changelogSummary === 'string' && changelogSummary.trim()
            ? changelogSummary.slice(0, 7500)
            : undefined,
        previousPlan: previousPlan ?? null,
        recentConversation: Array.isArray(history) ? history.slice(-8) : [],
        userRequest: userMessage,
      },
      null,
      2
    );

    const inputContent: Array<
      { type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }
    > = [];
    if (pageSnapshotBase64 && typeof pageSnapshotBase64 === 'string' && pageSnapshotBase64.length > 64) {
      const match = pageSnapshotBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      inputContent.push({
        type: 'image',
        mime_type: match?.[1] || 'image/jpeg',
        data: (match ? match[2] : pageSnapshotBase64).trim(),
      });
    }
    inputContent.push({
      type: 'text',
      text: `Contexto actual del editor:\n${contextPayload}`,
    });

    const isFastChat = chatMode === 'companion' || chatMode === 'general' || chatMode === 'summary';
    const tools = useWebSearch ? [{ type: 'google_search' as const }] : undefined;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputContent,
      tools,
      generation_config: {
        thinking_level: isFastChat ? 'low' : 'medium',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description:
                'Explicación breve en español de la respuesta o mejora aplicada.',
            },
            planSummary: {
              type: 'string',
              description:
                'Resumen breve de lo que pensaba lograr la IA con este cambio (para futuras iteraciones).',
            },
            hasEdit: {
              type: 'boolean',
              description:
                'true si se debe aplicar un cambio visual/textual al documento, encabezado/pie, numeración o página; false si es solo conversación.',
            },
            editTarget: {
              type: 'string',
              description:
                'Uno de: "selection", "textbox", "document", "page-config", "new-elements", "none". Usa "document" por defecto para escribir directamente en la hoja.',
            },
            updatedHtml: {
              type: 'string',
              description:
                'HTML limpio con estilos inline para reemplazar la selección, cuadro de texto o cuerpo principal de la hoja.',
            },
            elementStylePatch: {
              type: 'object',
              description:
                'Opcional: estilos de contenedor cuando editTarget sea "textbox" (backgroundColor, borderColor, borderWidthMm, cornerRadiusMm).',
              properties: {
                backgroundColor: { type: 'string' },
                borderColor: { type: 'string' },
                borderWidthMm: { type: 'number' },
                cornerRadiusMm: { type: 'number' },
              },
            },
            headerFooterPatch: {
              type: 'object',
              description:
                'Opcional: cambios globales en Encabezado, Pie de página y Numeración (usando IDs exactos de availableHeaderPresets y availableNumberFormats).',
              properties: {
                enabled: { type: 'boolean' },
                headerPresetId: { type: 'string' },
                headerText: { type: 'string' },
                footerText: { type: 'string' },
                headerColor: { type: 'string' },
                footerColor: { type: 'string' },
                headerFontFamily: { type: 'string' },
                showPageNumbers: { type: 'boolean' },
                pageNumberFormat: { type: 'string' },
                pageNumberPosition: { type: 'string' },
                allowDualPageNumber: { type: 'boolean' },
                secondaryPageNumberPosition: { type: 'string' },
                differentFirstPage: { type: 'boolean' },
                differentOddEven: { type: 'boolean' },
              },
            },
            pagePatch: {
              type: 'object',
              description:
                'Opcional: cambios específicos de la página activa (fondo sólido o degradado CSS, no contar esta hoja, número único, encabezado/pie único, márgenes en mm).',
              properties: {
                backgroundFillCss: { type: 'string' },
                backgroundColor: { type: 'string' },
                skipPageNumbering: { type: 'boolean' },
                customPageNumberOverride: { type: 'string' },
                uniqueHeader: { type: 'boolean' },
                customHeader: { type: 'string' },
                uniqueFooter: { type: 'boolean' },
                customFooter: { type: 'string' },
                marginsMm: {
                  type: 'object',
                  properties: {
                    top: { type: 'number' },
                    right: { type: 'number' },
                    bottom: { type: 'number' },
                    left: { type: 'number' },
                  },
                },
              },
            },
            elementOps: {
              type: 'array',
              description:
                'Operaciones reales sobre elementos del lienzo (mover, redimensionar, rotar, agrupar, desagrupar, ajustar texto estilo Word, recolorear, duplicar, borrar, añadir formas o cuadros).',
              items: {
                type: 'object',
                properties: {
                  op: {
                    type: 'string',
                    description:
                      '"move" | "resize" | "rotate" | "setStyle" | "setWrapMode" | "group" | "ungroup" | "delete" | "duplicate" | "bringFront" | "sendBack" | "centerH" | "centerV" | "addShape" | "addTextBox"',
                  },
                  targetId: { type: 'string' },
                  targetIds: { type: 'array', items: { type: 'string' } },
                  targetName: { type: 'string' },
                  label: { type: 'string' },
                  centerXMm: { type: 'number' },
                  centerYMm: { type: 'number' },
                  deltaXMm: { type: 'number' },
                  deltaYMm: { type: 'number' },
                  widthMm: { type: 'number' },
                  heightMm: { type: 'number' },
                  angle: { type: 'number' },
                  opacity: { type: 'number' },
                  fillColor: { type: 'string' },
                  strokeColor: { type: 'string' },
                  strokeWidthMm: { type: 'number' },
                  cornerRadiusMm: { type: 'number' },
                  wrapMode: {
                    type: 'string',
                    description: '"inline" | "square" | "tight" | "top-bottom" | "behind" | "in-front"',
                  },
                  shapeType: { type: 'string' },
                  text: { type: 'string' },
                  fontFamily: { type: 'string' },
                  fontSizePt: { type: 'number' },
                  color: { type: 'string' },
                },
                required: ['op'],
              },
            },
            presentationActions: {
              type: 'array',
              description:
                'Acciones diferenciadas de Presentaciones v9.0.0: updateElementProps (propiedades normales sin tocar animaciones), addAnimation, removeAnimations, setTransition, previewAnimation (temporal), toggleGhostFrame, focusChartCategories, setMorphData, upsertDataFlowVariable, addSmartCallout, createScene, generateComparisonSlide.',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    description:
                      '"updateElementProps" | "addAnimation" | "removeAnimations" | "setTransition" | "previewAnimation" | "toggleGhostFrame" | "focusChartCategories" | "setMorphData" | "upsertDataFlowVariable" | "addSmartCallout" | "createScene" | "generateComparisonSlide"',
                  },
                  enabled: { type: 'boolean' },
                  targetElementId: { type: 'string' },
                  categoryIndices: { type: 'array', items: { type: 'number' } },
                  morphMode: { type: 'string' },
                  name: { type: 'string' },
                  formula: { type: 'string' },
                  value: { type: 'string' },
                  label: { type: 'string' },
                  body: { type: 'string' },
                  sceneCategory: { type: 'string' },
                  presetId: { type: 'string' },
                  transitionType: { type: 'string' },
                  durationMs: { type: 'number' },
                  color: { type: 'string' },
                  fontFamily: { type: 'string' },
                  fontSizePt: { type: 'number' },
                  textAlign: { type: 'string' },
                  plainText: { type: 'string' },
                  fillColor: { type: 'string' },
                  opacity: { type: 'number' },
                },
                required: ['type'],
              },
            },
            screenplayActions: {
              type: 'array',
              description:
                'Acciones semánticas para proyectos de tipo Guion: insertBlocks, updateBlock, renameCharacter, setSceneNote, setViewMode.',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    description:
                      '"insertBlocks" | "updateBlock" | "renameCharacter" | "setSceneNote" | "setViewMode"',
                  },
                  afterBlockId: { type: 'string' },
                  targetBlockId: { type: 'string' },
                  blockType: { type: 'string' },
                  text: { type: 'string' },
                  fromName: { type: 'string' },
                  toName: { type: 'string' },
                  viewMode: { type: 'string' },
                  blocks: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        type: { type: 'string' },
                        text: { type: 'string' },
                      },
                      required: ['type', 'text'],
                    },
                  },
                },
                required: ['type'],
              },
            },
          },
          required: ['reply', 'planSummary', 'hasEdit', 'editTarget'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    const webSources: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                if (!webSources.some((s) => s.url === ann.url)) {
                  webSources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }
    }
    res.json({
      ...parsed,
      webSources: webSources.length > 0 ? webSources.slice(0, 5) : undefined,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 2. Document Font & Typography Analyzer (explicitly excludes images)
app.post('/api/helper/analyze-fonts', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { fontsSummary, textSamples } = req.body as {
      fontsSummary?: Array<{
        fontFamily: string;
        sizesPt: number[];
        colors: string[];
        occurrences: number;
        sources: string[];
      }>;
      textSamples?: string[];
    };

    if (!Array.isArray(fontsSummary)) {
      res.status(400).json({ error: 'Datos de fuentes inválidos.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `Eres un experto en diseño editorial y tipografía en Print App.
Analiza EXCLUSIVAMENTE las fuentes tipográficas, tamaños (pt), colores y jerarquía textual del documento (sin analizar imágenes).
Devuelve un análisis claro, específico y práctico en español con recomendaciones aplicables en el editor.`,
      input: `Fuentes y estilos detectados en el documento (sin imágenes):\n${JSON.stringify(
        { fontsSummary, textSamples: (textSamples ?? []).slice(0, 8) },
        null,
        2
      )}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description:
                'Diagnóstico general sobre la combinación de fuentes, contraste y legibilidad para impresión.',
            },
            consistencyNote: {
              type: 'string',
              description:
                'Nota breve sobre consistencia tipográfica (ej. número de familias detectadas y jerarquía).',
            },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  suggestedFontFamily: { type: 'string' },
                  suggestedSizePt: { type: 'number' },
                  suggestedColor: { type: 'string' },
                },
                required: ['title', 'description'],
              },
            },
          },
          required: ['summary', 'consistencyNote', 'recommendations'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    res.json(parsed);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 3. Audio Transcription using gemini-3.5-transcribe (v1beta)
app.post('/api/helper/transcribe', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { base64Audio, mimeType, fileName } = req.body as {
      base64Audio?: string;
      mimeType?: string;
      fileName?: string;
    };

    if (!base64Audio || typeof base64Audio !== 'string') {
      res.status(400).json({ error: 'No se recibió contenido de audio.' });
      return;
    }

    const cleanBase64 = base64Audio.replace(/^data:[^;]+;base64,/, '').trim();
    const normalizedMime = normalizeAudioMimeType(mimeType || '', fileName);

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanBase64,
          mime_type: normalizedMime,
        },
        {
          type: 'text',
          text: 'Transcribe todo el contenido hablado de este audio con puntuación precisa, ortografía cuidada y separación natural en párrafos. Devuelve únicamente la transcripción.',
        },
      ],
      store: false,
    });

    const transcript = interaction.output_text?.trim() || '';
    res.json({
      transcript,
      fileName: fileName || 'audio',
      mimeType: normalizedMime,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 4. Image-to-Editable Layered Document Decomposition
app.post('/api/helper/image-to-editable', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { base64Image, mimeType, pageWidthMm, pageHeightMm } = req.body as {
      base64Image?: string;
      mimeType?: string;
      pageWidthMm?: number;
      pageHeightMm?: number;
    };

    if (!base64Image || typeof base64Image !== 'string') {
      res.status(400).json({ error: 'No se recibió la imagen.' });
      return;
    }

    const dataUriMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const cleanBase64 = (dataUriMatch ? dataUriMatch[2] : base64Image.replace(/^data:[^;]+;base64,/, '')).trim();
    const detectedMime = dataUriMatch?.[1] || mimeType || 'image/jpeg';
    const safeMime = detectedMime.startsWith('image/') ? detectedMime : 'image/jpeg';

    if (!cleanBase64 || cleanBase64.length < 32) {
      res.status(400).json({ error: 'El archivo de imagen está vacío o corrupto.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `Eres un motor de reconstrucción de documentos por capas para Print App.
Analiza la imagen enviada y descomponla en capas editables separadas (ordenadas desde el fondo hacia el frente) usando coordenadas porcentuales de 0 a 100 respecto al lienzo completo (${pageWidthMm ?? 210}mm x ${pageHeightMm ?? 297}mm).
- Detecta primero bloques de fondo, tarjetas, barras, separadores y figuras ("shape").
- Detecta después cada bloque de texto independiente ("text") con su contenido exacto, tamaño aproximado en puntos (pt), color hexadecimal, negrita/cursiva y alineación.
- Asegúrate de que los textos queden separados en sus propias capas de texto encima de las formas para que el usuario pueda mover, editar y reestilizar cada parte por separado.
- Devuelve JSON puro válido con "summary" y "layers" (máximo 28 capas clave bien estructuradas).`,
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Reconstruye esta imagen como un documento editable por capas separadas (formas y cuadros de texto).',
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description:
                'Breve descripción en español de las capas detectadas y reconstruidas.',
            },
            layers: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  kind: {
                    type: 'string',
                    description: '"shape" o "text"',
                  },
                  name: { type: 'string' },
                  shapeType: {
                    type: 'string',
                    description:
                      'Para shape: "rect", "rounded-rect", "circle", "ellipse", "line", "banner".',
                  },
                  xPct: {
                    type: 'number',
                    description: 'Posición izquierda en % (0..100)',
                  },
                  yPct: {
                    type: 'number',
                    description: 'Posición superior en % (0..100)',
                  },
                  wPct: {
                    type: 'number',
                    description: 'Ancho en % (1..100)',
                  },
                  hPct: {
                    type: 'number',
                    description: 'Alto en % (1..100)',
                  },
                  fillColor: { type: 'string' },
                  strokeColor: { type: 'string' },
                  strokeWidthMm: { type: 'number' },
                  cornerRadiusMm: { type: 'number' },
                  opacity: { type: 'number' },
                  text: { type: 'string' },
                  fontFamily: { type: 'string' },
                  fontSizePt: { type: 'number' },
                  color: { type: 'string' },
                  bold: { type: 'boolean' },
                  italic: { type: 'boolean' },
                  align: {
                    type: 'string',
                    description: '"left" | "center" | "right" | "justify"',
                  },
                  backgroundColor: { type: 'string' },
                },
                required: ['kind', 'name', 'xPct', 'yPct', 'wPct', 'hPct'],
              },
            },
          },
          required: ['summary', 'layers'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    const rawLayers = Array.isArray(parsed.layers) ? parsed.layers : [];
    const normalizedLayers = rawLayers
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => {
        const inferredKind =
          item.kind === 'shape' || item.kind === 'text'
            ? item.kind
            : typeof item.text === 'string' && item.text.trim()
              ? 'text'
              : 'shape';
        const alignVal =
          item.align === 'center' || item.align === 'right' || item.align === 'justify'
            ? item.align
            : 'left';
        return {
          kind: inferredKind,
          name:
            typeof item.name === 'string' && item.name.trim()
              ? item.name.trim()
              : `${inferredKind === 'shape' ? 'Forma' : 'Texto'} ${idx + 1}`,
          shapeType: typeof item.shapeType === 'string' ? item.shapeType : 'rect',
          xPct: clampNum(item.xPct, 0, 98, 5),
          yPct: clampNum(item.yPct, 0, 98, 5 + idx * 4),
          wPct: clampNum(item.wPct, 2, 100, 40),
          hPct: clampNum(item.hPct, 1, 100, inferredKind === 'shape' ? 12 : 8),
          fillColor: typeof item.fillColor === 'string' ? item.fillColor : undefined,
          strokeColor: typeof item.strokeColor === 'string' ? item.strokeColor : undefined,
          strokeWidthMm:
            typeof item.strokeWidthMm === 'number'
              ? clampNum(item.strokeWidthMm, 0, 5, 0.4)
              : undefined,
          cornerRadiusMm:
            typeof item.cornerRadiusMm === 'number'
              ? clampNum(item.cornerRadiusMm, 0, 20, 0)
              : undefined,
          opacity:
            typeof item.opacity === 'number' ? clampNum(item.opacity, 0.05, 1, 1) : 1,
          text: typeof item.text === 'string' ? item.text : undefined,
          fontFamily: typeof item.fontFamily === 'string' ? item.fontFamily : 'Arial, sans-serif',
          fontSizePt:
            typeof item.fontSizePt === 'number'
              ? clampNum(item.fontSizePt, 7, 96, 13)
              : 13,
          color: typeof item.color === 'string' ? item.color : '#111827',
          bold: Boolean(item.bold),
          italic: Boolean(item.italic),
          align: alignVal,
          backgroundColor:
            typeof item.backgroundColor === 'string' ? item.backgroundColor : undefined,
        };
      });

    res.json({
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : `${normalizedLayers.length} capas reconstruidas.`,
      layers: normalizedLayers,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 5. AI Image Modifier / Inpainting
app.post('/api/helper/image-modify', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { base64Image, mimeType, prompt, region } = req.body as {
      base64Image?: string;
      mimeType?: string;
      prompt?: string;
      region?: { xPct: number; yPct: number; wPct: number; hPct: number } | null;
    };

    if (!base64Image || typeof base64Image !== 'string') {
      res.status(400).json({ error: 'No se recibió la imagen original.' });
      return;
    }

    const dataUriMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const cleanBase64 = (dataUriMatch ? dataUriMatch[2] : base64Image.replace(/^data:[^;]+;base64,/, '')).trim();
    const safeMime = dataUriMatch?.[1] || mimeType || 'image/png';
    const userPrompt = (prompt || 'Modifica la imagen según la solicitud del usuario.').trim();

    const regionNote =
      region && Number.isFinite(region.wPct) && region.wPct > 1 && region.hPct > 1
        ? `ÁREA SELECCIONADA PARA MODIFICAR (coordenadas porcentuales sobre la imagen): desde X=${Math.round(region.xPct)}% Y=${Math.round(region.yPct)}% con ancho=${Math.round(region.wPct)}% y alto=${Math.round(region.hPct)}%. Modifica ÚNICAMENTE los elementos, texto o iconos dentro de esa zona y conserva el resto de la imagen exactamente igual (mismos colores, iluminación, tipografía y composición).`
        : 'Aplica la modificación solicitada preservando el estilo visual original.';

    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      system_instruction:
        'Eres el motor de modificación y edición gráfica por IA de Print App v9.0.0. Si el usuario pide cambiar un texto dentro de la imagen (ej. "cambia el texto a Mi Casa es roja"), reemplaza el texto de forma nítida respetando perspectiva, fuente y fondo original. Si pide cambiar un icono o zona, intégralo de manera natural.',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `${regionNote}\nInstrucción de modificación: ${userPrompt}`,
        },
      ],
      store: false,
      response_format: {
        type: 'image',
      },
    });

    if (interaction.output_image?.data) {
      const outMime = interaction.output_image.mime_type || 'image/png';
      const outDataUrl = `data:${outMime};base64,${interaction.output_image.data}`;
      res.json({ success: true, imageUrl: outDataUrl });
    } else {
      res.status(500).json({ error: 'La IA no pudo generar la imagen modificada.' });
    }
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 6. AI Document Summary & Inline Cited Comments Generator
app.post('/api/helper/document-summary', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { documentPlainText, pageTitle, language = 'es' } = req.body as {
      documentPlainText?: string;
      pageTitle?: string;
      language?: 'es' | 'en';
    };
    const text = (documentPlainText || '').trim().slice(0, 18000);
    if (!text) {
      res.status(400).json({ error: 'El documento está vacío para resumir.' });
      return;
    }

    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.round(wordCount / 200));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        language === 'en'
          ? 'You are Print App v9.0.0 editorial assistant. Produce an executive summary, 3-5 key points, detected tone, and 3-5 grounded inline comments citing exact short quotes from the document with clear action tags like "AI extracted info here" or "AI thinks this could read better".'
          : 'Eres el asistente editorial de Print App v9.0.0. Genera un resumen ejecutivo claro, 3 a 5 puntos clave, el tono del texto y 3 a 5 comentarios en línea con citas EXACTAS y cortas del documento y una etiqueta de acción natural (ej: "La IA sacó información de aquí", "La IA piensa que esto podría quedar mejor", "Buena idea destacada", "Vale la pena revisar").',
      input: `Página/Documento: ${pageTitle || 'Sin título'}\nContenido:\n${text}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Resumen ejecutivo de 3-5 líneas del documento.' },
            keyPoints: {
              type: 'array',
              items: { type: 'string' },
              description: 'Lista de puntos clave extraídos.',
            },
            tone: { type: 'string', description: 'Tono detectado (ej. formal, creativo, técnico).' },
            comments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  quote: { type: 'string', description: 'Fragmento exacto del texto citado (15-90 caracteres).' },
                  comment: { type: 'string', description: 'Comentario, sugerencia u opinión amigable de la IA.' },
                  type: { type: 'string', description: '"source" | "suggestion" | "opinion" | "praise" | "revision"' },
                  actionLabel: { type: 'string', description: 'Etiqueta corta tipo: La IA sacó información de aquí' },
                },
                required: ['quote', 'comment', 'type', 'actionLabel'],
              },
            },
          },
          required: ['summary', 'keyPoints', 'comments'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    res.json({
      ...parsed,
      readingMinutes,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 7. Proactive Friendly AI Companion (checks context, optional page snapshot, memory, permissions)
app.post('/api/helper/companion-proactive', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const {
      documentPlainText,
      pageTitle,
      pageNumber,
      totalPages,
      elementCount,
      commentsSummary,
      companionMemory,
      allowComments,
      allowAutoEdit,
      language = 'es',
      pageSnapshotBase64,
      triggerReason,
    } = req.body as {
      documentPlainText?: string;
      pageTitle?: string;
      pageNumber?: number;
      totalPages?: number;
      elementCount?: number;
      commentsSummary?: string[];
      companionMemory?: string[];
      allowComments?: boolean;
      allowAutoEdit?: boolean;
      language?: 'es' | 'en';
      pageSnapshotBase64?: string;
      triggerReason?: string;
    };

    const inputContent: Array<
      { type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }
    > = [];
    if (pageSnapshotBase64 && typeof pageSnapshotBase64 === 'string' && pageSnapshotBase64.length > 64) {
      const match = pageSnapshotBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      inputContent.push({
        type: 'image',
        mime_type: match?.[1] || 'image/jpeg',
        data: (match ? match[2] : pageSnapshotBase64).trim(),
      });
    }
    inputContent.push({
      type: 'text',
      text: JSON.stringify(
        {
          pageTitle: pageTitle || 'Hoja',
          pageNumber: pageNumber ?? 1,
          totalPages: totalPages ?? 1,
          elementCount: elementCount ?? 0,
          triggerReason: triggerReason || 'periodic-check',
          documentExcerpt: (documentPlainText || '').slice(0, 4000),
          existingComments: (commentsSummary || []).slice(0, 6),
          memory: (companionMemory || []).slice(-10),
          allowComments: Boolean(allowComments),
          allowAutoEdit: Boolean(allowAutoEdit),
        },
        null,
        2
      ),
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        language === 'en'
          ? 'You are Helper, a warm, upbeat friend working alongside the user in Print App v9.0.0. Give a brief, natural observation or question about their current page (max 2 sentences). Optionally suggest one short inline comment if allowComments is true. Never apply autonomous edits unless allowAutoEdit is true.'
          : 'Eres Helper, un compañero y amigo cercano trabajando lado a lado con el usuario en Print App v9.0.0. Da un comentario corto, natural y genuino (máximo 2 frases) sobre lo que ves en la hoja (texto y/o captura visual), haz una pregunta útil o da tu opinión amigable. Si allowComments es true y hay una frase clara que destacar, puedes proponer un commentToLeave. Solo propón autonomousEdit si allowAutoEdit es true.',
      input: inputContent,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            shouldSpeak: { type: 'boolean' },
            message: { type: 'string' },
            mood: { type: 'string', description: '"friendly" | "curious" | "helpful" | "excited"' },
            actionTag: { type: 'string' },
            memoryToSave: { type: 'string' },
            commentToLeave: {
              type: 'object',
              properties: {
                quote: { type: 'string' },
                comment: { type: 'string' },
                kind: { type: 'string', description: '"source" | "suggestion" | "opinion" | "praise" | "revision"' },
                actionLabel: { type: 'string' },
              },
            },
            quickReplies: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['shouldSpeak', 'message'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    res.json(parsed);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 8. Inline Comment Thread Reply / "Pedir opinión a la IA"
app.post('/api/helper/comment-reply', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { quote, thread, userMessage, documentExcerpt, language = 'es' } = req.body as {
      quote?: string;
      thread?: Array<{ author: 'user' | 'ai'; text: string }>;
      userMessage?: string;
      documentExcerpt?: string;
      language?: 'es' | 'en';
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        language === 'en'
          ? 'You are Helper commenting directly inside a margin comment thread in Print App v9.0.0. Give a crisp, friendly, helpful reply (2-3 sentences) referencing the quoted text.'
          : 'Eres Helper respondiendo dentro de una burbuja de comentario al margen en Print App v9.0.0. Responde como un compañero amigable, concreto y útil (2-3 frases) haciendo referencia al texto citado.',
      input: JSON.stringify(
        {
          quotedText: quote || '',
          thread: (thread || []).slice(-8),
          userRequest: userMessage || '¿Qué piensas de este fragmento y cómo podría mejorarlo?',
          documentContext: (documentExcerpt || '').slice(0, 2000),
        },
        null,
        2
      ),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            actionTag: { type: 'string' },
          },
          required: ['reply'],
        },
      },
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    res.json(parsed);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 9. Natural Gemini 3.8 TTS (non-robotic voices via v1beta audioAi)
app.post('/api/helper/tts', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const {
      text,
      language = 'es',
      gender = 'female',
      voiceName,
      expressive = false,
      style,
    } = req.body as {
      text?: string;
      language?: 'es' | 'en';
      gender?: 'female' | 'male';
      voiceName?: string;
      expressive?: boolean;
      style?: string;
    };

    const cleaned = (text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      res.status(400).json({ error: 'Texto vacío para síntesis de voz.' });
      return;
    }

    const allowedVoices = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
    const defaultVoice = gender === 'male' ? 'Puck' : 'Zephyr';
    const voice = voiceName && allowedVoices.has(voiceName) ? voiceName : defaultVoice;
    const model = expressive ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';
    const locale = language === 'en' ? 'en-US' : 'es-MX';
    const speechStyle =
      typeof style === 'string' && style.trim()
        ? style.trim()
        : language === 'en'
          ? 'Warm, relaxed, natural friend chatting casually on a voice call'
          : 'Amigo cercano, cálido, natural y relajado hablando en llamada, sin tono robótico';

    const interaction = await audioAi.interactions.create({
      model,
      input: [
        {
          type: 'text',
          text: cleaned.slice(0, 1200),
          annotations: [
            {
              type: 'speech_metadata',
              style: speechStyle,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: locale,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'El modelo de voz no devolvió audio.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice,
      model,
    });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 10. v9.0.0 AI Presentation Generator (creates structured editable slides)
app.post('/api/helper/presentation-generate', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { prompt, slideCount = 6, styleHint = 'editorial' } = req.body as {
      prompt?: string;
      slideCount?: number;
      styleHint?: string;
    };
    const safePrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1200) : '';
    if (!safePrompt) {
      res.status(400).json({ error: 'Describe el tema de la presentación.' });
      return;
    }
    const count = Math.max(3, Math.min(12, Number(slideCount) || 6));

    const systemInstruction = `Eres un director de diseño de presentaciones profesionales.
Genera únicamente un objeto JSON válido (sin markdown ni texto adicional) con esta estructura exacta:
{
  "title": "Título breve de la presentación",
  "paletteId": "editorial-ivory" | "obsidian-cinema" | "swiss-slate" | "nordic-emerald" | "cobalt-tech" | "terracotta-studio",
  "slides": [
    {
      "layout": "title" | "bullets" | "kpi" | "chart" | "timeline" | "closing",
      "title": "Título conciso",
      "subtitle": "Subtítulo breve opcional",
      "bullets": ["Punto 1", "Punto 2", "Punto 3"],
      "kpis": [{ "value": "+32%", "label": "Métrica", "detail": "Contexto breve" }],
      "chart": { "kind": "column" | "bar" | "line" | "area" | "donut", "title": "Título del gráfico", "labels": ["Q1","Q2","Q3","Q4"], "values": [24,48,68,92] },
      "transition": "morph" | "fade" | "slide" | "zoom" | "blur",
      "speakerNotes": "Notas útiles para el orador."
    }
  ]
}
Usa español natural, datos coherentes, títulos cortos y genera exactamente ${count} diapositivas.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `${systemInstruction}\n\nEstilo preferido: ${String(styleHint).slice(0, 40)}\nSolicitud del usuario: ${safePrompt}`,
      store: false,
    });

    const parsed = extractJsonObject(interaction.output_text || '{}');
    if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
      res.status(502).json({ error: 'La IA no devolvió diapositivas válidas. Intenta reformular el tema.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Compilación no encontrada. Ejecuta npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Print App server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

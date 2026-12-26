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
    } = req.body as {
      message?: string;
      chatMode?: 'general' | 'edit' | 'fonts' | 'audio' | 'vision';
      changelogSummary?: string;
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
      fonts: `MODO ACTUAL: Asesor tipográfico ("fonts").
- Enfócate en diagnosticar fuentes, tamaños en pt, contraste e interlineado de impresión sin analizar imágenes. Establece hasEdit: false salvo que el usuario pida aplicar cambios de fuente/color/degradado al texto seleccionado o al documento.`,
      audio: `MODO ACTUAL: Asistente de audio y transcripciones ("audio").
- Ayuda a limpiar, estructurar, puntuar o dar formato de carta/acta/lista a transcripciones de audio. Si el usuario pide insertarlo o reescribir el texto activo, devuelve el HTML listo directamente en la hoja (editTarget: "document" o "selection") con hasEdit: true.`,
      vision: `MODO ACTUAL: Capas, formas y reconstrucción visual ("vision").
- Asesora sobre organización de capas, descomposición de imágenes a capas editables, recortes poligonales con Conectores/Lazo, marcos y cuadros con imagen interna y guardado de formas personalizadas en Assets. Establece hasEdit: false para consultas de flujo.`,
    };

    const systemInstruction = `Eres Helper, el asistente inteligente integrado en Print App v7.5.1 (layCO Software), un editor profesional de documentos y maquetación.
Responde siempre en español claro, cercano y útil.

${modeInstructions[chatMode] || modeInstructions.edit}

Reglas de estilo HTML para Print App (cuando hasEdit sea true y modifiques texto):
- Usa párrafos <p>, encabezados <h1>/<h2>/<h3>, listas <ul>/<ol>/<li>, negritas <strong>, cursivas <em> y <span style="..."> con estilos inline válidos.
- Por defecto usa tinta negra (#000000) para el texto base salvo que el usuario pida otro color o degradado.
- Puedes aplicar estilos visuales reales en CSS inline: font-family (ej. 'Great Vibes', 'Caveat', 'Dancing Script' para firmas, 'Playfair Display', 'Plus Jakarta Sans', 'DM Sans', 'Montserrat', 'Oswald', 'Roboto Slab', 'JetBrains Mono'), font-size (en pt, ej. 14pt, 20pt, 26pt), color (#hex), background-color, text-shadow, letter-spacing, line-height, border-left, padding, border-radius.
- Para DEGRADADOS EN LETRAS usa exactamente: <span data-text-gradient="true" style="background-image: linear-gradient(90deg, #6D28D9, #EC4899); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;">texto</span>.
- NO uses clases CSS externas ni <script> ni markdown; usa únicamente HTML semántico con estilos inline.
- Si el usuario tiene texto seleccionado ("selectedText" / "selectedHtml") y pide mejorarlo, devuelve en updatedHtml la versión mejorada de esa parte con editTarget: "selection". Si NO hay cuadro de texto seleccionado, usa editTarget: "document" para escribir directamente en la hoja.
- Si el usuario pide cambiar encabezados, pie de página o numeración, usa los IDs exactos de availableHeaderPresets y availableNumberFormats en headerFooterPatch (ej. headerPresetId, pageNumberFormat, pageNumberPosition: "header-left" | "header-center" | "header-right" | "footer-left" | "footer-center" | "footer-right"). Por defecto solo debe existir UNA ubicación de numerador (header O footer), salvo que el usuario pida mostrarlo en ambos (allowDualPageNumber: true + secondaryPageNumberPosition).
- Si el usuario pide cambiar el fondo de la página (color o degradado linear-gradient/radial-gradient), omitir la página del conteo, asignar un número único a esta hoja, poner un encabezado/pie único o cambiar márgenes, devuelve pagePatch.
- Si solo es una pregunta informativa sin cambios al documento, establece hasEdit: false.
- Si es un refinamiento ("refinementNote" con "previousPlan"), toma en cuenta tanto el texto original inicial como lo que estabas planeando hacer antes para ajustar exactamente lo que pidió el usuario.`;

    const contextPayload = JSON.stringify(
      {
        chatMode,
        selectionContext: selectionContext ?? { mode: 'none' },
        documentContext: documentContext ?? {},
        headerFooterContext: headerFooterContext ?? {},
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
        recentConversation: Array.isArray(history) ? history.slice(-6) : [],
        userRequest: userMessage,
      },
      null,
      2
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: `Contexto actual del editor:\n${contextPayload}`,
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
          },
          required: ['reply', 'planSummary', 'hasEdit', 'editTarget'],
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
    const { base64Image, mimeType, prompt } = req.body as {
      base64Image?: string;
      mimeType?: string;
      prompt?: string;
    };

    if (!base64Image || typeof base64Image !== 'string') {
      res.status(400).json({ error: 'No se recibió la imagen original.' });
      return;
    }

    const cleanBase64 = base64Image.replace(/^data:[^;]+;base64,/, '').trim();
    const safeMime = mimeType || 'image/png';
    const userPrompt = prompt || 'Modifica la imagen según la solicitud del usuario.';

    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      system_instruction: 'Eres el motor de modificación y edición gráfica por IA de Print App. Modifica la imagen aportada aplicando la instrucción del usuario y devuelve la imagen resultante.',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `Instrucción de modificación: ${userPrompt}`,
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

// 6. AI Document Summary & Comments Generator
app.post('/api/helper/document-summary', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;

  try {
    const { documentPlainText } = req.body as { documentPlainText?: string };
    const text = (documentPlainText || '').trim().slice(0, 15000);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'Eres el asistente editorial y corrector de Print App. Genera un resumen ejecutivo del documento y 3 comentarios/sugerencias constructivas con citas de texto.',
      input: `Contenido del documento:\n${text}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Resumen ejecutivo de 3-4 líneas del documento.' },
            comments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  quote: { type: 'string', description: 'Fragmento exacto del texto citado.' },
                  comment: { type: 'string', description: 'Comentario, sugerencia o análisis de la IA.' },
                  type: { type: 'string', description: '"suggestion" | "praise" | "revision"' },
                },
                required: ['quote', 'comment', 'type'],
              },
            },
          },
          required: ['summary', 'comments'],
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

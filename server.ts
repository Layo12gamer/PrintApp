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
      };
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
- Tu prioridad es responder dudas sobre el contenido del documento actual, explicar cómo funcionan las herramientas de Print App (Pluma con doble control Bézier, Conectores en modos Selección/Relleno/Vacío, Brocha de selección, Gotero con visor, Cubeta scanline, cajón de Texto, biblioteca Assets, Encabezados únicos, Exportar PDF, Centro de Impresión) y responder sobre el historial de versiones (changelogSummary).
- Por defecto establece hasEdit: false y editTarget: "none". SOLO genera updatedHtml con hasEdit: true si el usuario te pide explícitamente redactar, reescribir o modificar texto en el documento (o si envía refinementNote).`,
      edit: `MODO ACTUAL: Edición en vivo del documento ("edit").
- Cuando el usuario pida redactar, mejorar, cambiar tono (divertido, profesional, simple, corporativo, elegante), añadir efectos/detalles visuales o estructurar contenido, genera un HTML limpio y estilizado en updatedHtml con hasEdit: true.`,
      fonts: `MODO ACTUAL: Asesor tipográfico ("fonts").
- Enfócate en diagnosticar fuentes, tamaños en pt, contraste e interlineado de impresión sin analizar imágenes. Establece hasEdit: false salvo que el usuario pida aplicar cambios de fuente/color al texto seleccionado.`,
      audio: `MODO ACTUAL: Asistente de audio y transcripciones ("audio").
- Ayuda a limpiar, estructurar, puntuar o dar formato de carta/acta/lista a transcripciones de audio. Si el usuario pide insertarlo o reescribir el texto activo, devuelve el HTML listo con hasEdit: true.`,
      vision: `MODO ACTUAL: Capas, formas y reconstrucción visual ("vision").
- Asesora sobre organización de capas, descomposición de imágenes a capas editables, recortes poligonales con Conectores/Brocha de selección y guardado de formas personalizadas en Assets. Establece hasEdit: false para consultas de flujo.`,
    };

    const systemInstruction = `Eres Helper, el asistente inteligente integrado en Print App (layCO Software), un editor profesional de documentos y maquetación.
Responde siempre en español claro, cercano y útil.

${modeInstructions[chatMode] || modeInstructions.edit}

Reglas de estilo HTML para Print App (cuando hasEdit sea true):
- Usa párrafos <p>, encabezados <h1>/<h2>/<h3>, listas <ul>/<ol>/<li>, negritas <strong>, cursivas <em> y <span style="..."> con estilos inline válidos.
- Puedes aplicar estilos visuales reales en CSS inline: font-family, font-size (en pt, ej. 14pt, 20pt, 26pt), color (#hex), background-color, text-shadow (ej. 1px 1px 3px rgba(109,40,217,0.28)), letter-spacing, line-height, border-left, padding, border-radius.
- NO uses clases CSS externas ni <script> ni markdown; usa únicamente HTML semántico con estilos inline.
- Si el usuario tiene texto seleccionado ("selectedText" / "selectedHtml") y pide mejorarlo, devuelve en updatedHtml la versión mejorada de esa parte (o si pide mejorar todo el cuadro/documento, devuelve el HTML completo actualizado).
- Si es una pregunta informativa sin cambios al documento, establece hasEdit: false.
- Si es un refinamiento ("refinementNote" con "previousPlan"), toma en cuenta tanto el texto original inicial como lo que estabas planeando hacer antes para ajustar exactamente lo que pidió el usuario.`;

    const contextPayload = JSON.stringify(
      {
        chatMode,
        selectionContext: selectionContext ?? { mode: 'none' },
        documentContext: documentContext ?? {},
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
                'true si se debe aplicar un cambio visual/textual al documento o elemento; false si es solo conversación.',
            },
            editTarget: {
              type: 'string',
              description:
                'Uno de: "selection", "textbox", "document", "new-elements", "none".',
            },
            updatedHtml: {
              type: 'string',
              description:
                'HTML limpio con estilos inline para reemplazar la selección, cuadro de texto o cuerpo del documento.',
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
          },
          required: ['reply', 'planSummary', 'hasEdit', 'editTarget'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText);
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

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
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

    const cleanBase64 = base64Image.replace(/^data:[^;]+;base64,/, '').trim();
    const safeMime =
      mimeType && mimeType.startsWith('image/') ? mimeType : 'image/png';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `Eres un motor de reconstrucción de documentos por capas para Print App.
Analiza la imagen enviada y descomponla en capas editables separadas (ordenadas desde el fondo hacia el frente) usando coordenadas porcentuales de 0 a 100 respecto al lienzo completo (${pageWidthMm ?? 210}mm x ${pageHeightMm ?? 297}mm).
- Detecta primero bloques de fondo, tarjetas, barras, separadores y figuras ("shape").
- Detecta después cada bloque de texto independiente ("text") con su contenido exacto, tamaño aproximado en puntos (pt), color hexadecimal, negrita/cursiva y alineación.
- Asegúrate de que los textos queden separados en sus propias capas de texto encima de las formas para que el usuario pueda mover, editar y reestilizar cada parte por separado.`,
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

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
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

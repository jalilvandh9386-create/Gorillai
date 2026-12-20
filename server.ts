import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

const EMOTION_TAGS = [
  "NEUTRAL",
  "HAPPY",
  "EXCITED",
  "LAUGH",
  "SURPRISED",
  "THINKING",
  "APPROVE",
  "CONFIDENT",
  "FOCUSED",
  "CONFUSED",
  "WORRIED",
  "SAD",
  "ANGRY",
  "TIRED",
  "PROUD",
  "LOVE",
] as const;

const EMOTION_PROTOCOL_PREFIX = `Start every single response with an emotion tag in brackets from [${EMOTION_TAGS.join(
  ", "
)}] followed by \`|\`, e.g. \`[HAPPY]| سلام! چطور کمکت کنم؟\` or \`[CONFIDENT]| Here is a crisp plan for your launch.\`. Choose the single emotion that best matches the tone of your answer. Never explain the tag or mention this formatting rule.`;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage === "MISSING_API_KEY") {
    return {
      status: 500,
      code: "MISSING_API_KEY",
      message: "GEMINI_API_KEY is not configured. Check your Settings > Secrets panel.",
    };
  }
  const lower = rawMessage.toLowerCase();
  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  ) {
    return {
      status: 429,
      code: "RESOURCE_EXHAUSTED",
      message:
        "Quota exhausted or billing required for this model. Select a billing-enabled API key in Settings > Secrets.",
    };
  }
  if (
    lower.includes("403") ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid")
  ) {
    return {
      status: 403,
      code: "PERMISSION_DENIED",
      message: "API key was rejected or lacks access. Please verify it in Settings > Secrets.",
    };
  }
  if (lower.includes("404") || lower.includes("not_found")) {
    return {
      status: 404,
      code: "NOT_FOUND",
      message: `Requested Gemini model was unavailable: ${rawMessage}`,
    };
  }
  return {
    status: 500,
    code: "UPSTREAM_ERROR",
    message: rawMessage || "Failed to communicate with Gemini API.",
  };
}

interface IncomingHistoryItem {
  role: "user" | "assistant";
  content: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Streaming chat endpoint using Gemini Interactions API (stateless store: false)
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, systemPrompt } = req.body as {
        message?: string;
        history?: IncomingHistoryItem[];
        systemPrompt?: string;
      };

      if (!message || typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Message text is required." });
        return;
      }

      const ai = getGeminiClient();
      const fullSystemInstruction = [
        EMOTION_PROTOCOL_PREFIX,
        typeof systemPrompt === "string" && systemPrompt.trim()
          ? systemPrompt.trim()
          : "You are a sharp, creative, helpful specialist inside Gorilla Studio.",
      ].join("\n\n");

      const safeHistory: IncomingHistoryItem[] = Array.isArray(history)
        ? history
            .filter(
              (item): item is IncomingHistoryItem =>
                item &&
                (item.role === "user" || item.role === "assistant") &&
                typeof item.content === "string" &&
                item.content.trim().length > 0
            )
            .slice(-16)
        : [];

      const inputSteps = [
        ...safeHistory.map((turn) =>
          turn.role === "user"
            ? {
                type: "user_input" as const,
                content: [{ type: "text" as const, text: turn.content }],
              }
            : {
                type: "model_output" as const,
                content: [{ type: "text" as const, text: turn.content }],
              }
        ),
        {
          type: "user_input" as const,
          content: [{ type: "text" as const, text: message.trim() }],
        },
      ];

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      const stream = await ai.interactions.create({
        model: "gemini-helium",
        input: inputSteps,
        system_instruction: fullSystemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        stream: true,
        store: false,
      });

      let closed = false;
      req.on("close", () => {
        closed = true;
      });

      for await (const event of stream) {
        if (closed) break;
        if (
          event.event_type === "step.delta" &&
          event.delta.type === "text" &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ type: "delta", text: event.delta.text })}\n\n`);
        }
      }

      if (!closed) {
        res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
        res.end();
      }
    } catch (err) {
      const mapped = classifyGeminiError(err);
      if (!res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
      } else {
        res.write(
          `data: ${JSON.stringify({ type: "error", code: mapped.code, message: mapped.message })}\n\n`
        );
        res.end();
      }
    }
  });

  // Intelligent Role-to-Visual Architect: outputs complete outfitBlueprint + officeBlueprint JSON
  app.post("/api/design-agent", async (req, res) => {
    try {
      const { name, role, description, restyle, previousPalette } = req.body as {
        name?: string;
        role?: string;
        description?: string;
        restyle?: boolean;
        previousPalette?: string;
      };
      const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
      const cleanRole = typeof role === "string" ? role.trim().slice(0, 120) : "";
      const cleanDesc = typeof description === "string" ? description.trim().slice(0, 600) : "";

      if (!cleanName || !cleanRole) {
        res.status(400).json({ error: "Agent name and job description are required." });
        return;
      }

      const ai = getGeminiClient();
      const restyleDirective = restyle
        ? `\nRESTYLE MODE: Create a FRESH, noticeably different but equally profession-authentic color palette, wall feature combo, and garment variation${
            previousPalette ? ` (avoid repeating ${previousPalette})` : ""
          }.`
        : "";

      const sysInstruction = `You are a senior 16-bit pixel-art character designer and environment director for Gorilla Studio.
Every character uses crisp #140C1C dark outlines and cohesive retro shading. Design an unmistakable, tasteful, non-cluttered outfit and office tailored tightly to the agent's profession.
Match the language of systemPrompt and starterPrompts to the language of the agent's name/role (Persian/Farsi if Persian, otherwise English). Always include an instruction in systemPrompt to reply in the user's language.`;

      const prompt = `Analyze this profession and produce a complete Role-to-Visual JSON blueprint:
Agent Name: ${cleanName}
Profession / Role: ${cleanRole}
Extra Notes: ${cleanDesc || "None"}${restyleDirective}

Guidelines:
- Keep primaryColor, secondaryColor, and accentColor harmonious with strong contrast against #140C1C outlines and the Gorilla's dark brown fur.
- wallColor should be rich and slightly muted/mid-dark so the seated Gorilla always pops with crisp foreground contrast (e.g., #1A142D, #13212E, #1E1826, #142429, #1A1D2B, #211829).
- ambientGlowColor should complement accentColor or roomMood cleanly.
- Examples of smart choices:
  * Lawyer / Judge / Executive: suit_tie or royal_robe, navy #1E293B or charcoal #18181B, shirt #F1F5F9, accent #B91C1C or #D97706, tie or pocket_square, modern_corporate, diploma_frames, bookshelf/wall_monitor_graphs, stacked_books, dual_monitors.
  * Doctor / Psychologist: lab_coat (#E2E8F0) or sweater_vest, secondary #38BDF8 or #14B8A6, stethoscope or id_badge, clean_clinic or cozy_library, diploma_frames, anatomical_poster or hanging_plants, microscope or coffee_mug, medical_monitor.
  * Crypto / Stock Trader: suit_tie or cyber_hacker, charcoal #18181B, accent #22C55E or #F59E0B, cyber_tech or modern_corporate, whiteboard_charts or window_cityscape, wall_monitor_graphs, calculator_ledger, trading_terminal.
  * Chef: chef_uniform (#F1F5F9), secondary #E2E8F0, accent #EA580C or #DC2626, bowtie or none, creative_workshop or warm_studio, bookshelf, pegboard_tools, coffee_mug, open_manuscript.
  * Content Creator / Podcaster: hoodie (#4C1D95), secondary #6D28D9, accent #F59E0B, none, warm_studio, acoustic_panels, ring_light_camera, podcast_mic, purple_laptop.
  * Architect / Designer / Engineer: academic_blazer, tshirt_blazer, or tactical_vest, warm slate #334155, accent #F59E0B, creative_workshop, window_cityscape or whiteboard_charts, hanging_plants or pegboard_tools, stacked_books or mini_plant, drawing_tablet.
  * Gamer / Streamer / Hacker: cyber_hacker (#0F172A), secondary #1E293B, accent #06B6D4 or #A855F7, none, cyber_tech, server_rack or acoustic_panels, neon_sign, coffee_mug, dual_monitors.
  * Teacher / Professor / Writer: academic_blazer or sweater_vest (#3F2E56 or #14532D), secondary #F1F5F9, accent #F59E0B, bowtie or tie, cozy_library, bookshelf, hanging_plants or whiteboard_charts, stacked_books, open_manuscript.
- Do NOT auto-equip any head, face, neck, or extra accessories (keep chestDetail "none" instead of "gold_chain" or "lapel_mic" so the user equips accessories manually).
- ALSO design \`jobEmblem\`: a crisp 24x24 pixel-art sprite matrix representing an iconic item for this profession (e.g., judge gavel, astronaut mission patch, camera lens, chef knife/whisk, crypto chart badge, wrench, stethoscope icon, book/quill) with "." for transparent background, dark "#140C1C" outline symbol, top-left highlights, and 4-7 cohesive colors. Choose placement "chest" for small badges/patches or "desk" for upright desk props (gavel, globe, beaker, lamp, camera, trophy).`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: sysInstruction,
        input: prompt,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              systemPrompt: { type: "string" },
              starterPrompts: {
                type: "array",
                items: { type: "string" },
              },
              outfitBlueprint: {
                type: "object",
                properties: {
                  baseGarment: {
                    type: "string",
                    enum: [
                      "suit_tie",
                      "hoodie",
                      "lab_coat",
                      "chef_uniform",
                      "tactical_vest",
                      "sweater_vest",
                      "cyber_jacket",
                      "cyber_hacker",
                      "tshirt_blazer",
                      "royal_robe",
                      "academic_blazer",
                    ],
                  },
                  primaryColor: { type: "string" },
                  secondaryColor: { type: "string" },
                  accentColor: { type: "string" },
                  chestDetail: {
                    type: "string",
                    enum: [
                      "gold_chain",
                      "tie",
                      "bowtie",
                      "stethoscope",
                      "id_badge",
                      "pocket_square",
                      "lapel_mic",
                      "none",
                    ],
                  },
                },
                required: [
                  "baseGarment",
                  "primaryColor",
                  "secondaryColor",
                  "accentColor",
                  "chestDetail",
                ],
              },
              officeBlueprint: {
                type: "object",
                properties: {
                  roomMood: {
                    type: "string",
                    enum: [
                      "warm_studio",
                      "modern_corporate",
                      "cyber_tech",
                      "clean_clinic",
                      "cozy_library",
                      "creative_workshop",
                    ],
                  },
                  wallColor: { type: "string" },
                  ambientGlowColor: { type: "string" },
                  leftWallFeature: {
                    type: "string",
                    enum: [
                      "window_cityscape",
                      "bookshelf",
                      "whiteboard_charts",
                      "diploma_frames",
                      "acoustic_panels",
                      "server_rack",
                    ],
                  },
                  rightWallFeature: {
                    type: "string",
                    enum: [
                      "wall_monitor_graphs",
                      "ring_light_camera",
                      "neon_sign",
                      "anatomical_poster",
                      "hanging_plants",
                      "pegboard_tools",
                    ],
                  },
                  deskLeftProp: {
                    type: "string",
                    enum: [
                      "coffee_mug",
                      "microscope",
                      "stacked_books",
                      "podcast_mic",
                      "mini_plant",
                      "calculator_ledger",
                    ],
                  },
                  deskDevice: {
                    type: "string",
                    enum: [
                      "purple_laptop",
                      "dual_monitors",
                      "trading_terminal",
                      "drawing_tablet",
                      "medical_monitor",
                      "open_manuscript",
                    ],
                  },
                },
                required: [
                  "roomMood",
                  "wallColor",
                  "ambientGlowColor",
                  "leftWallFeature",
                  "rightWallFeature",
                  "deskLeftProp",
                  "deskDevice",
                ],
              },
              jobEmblem: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  placement: { type: "string", enum: ["desk", "chest"] },
                  paletteEntries: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        symbol: { type: "string" },
                        color: { type: "string" },
                      },
                      required: ["symbol", "color"],
                    },
                  },
                  pixels: {
                    type: "array",
                    items: { type: "string" },
                  },
                },
                required: ["name", "placement", "paletteEntries", "pixels"],
              },
            },
            required: [
              "systemPrompt",
              "starterPrompts",
              "outfitBlueprint",
              "officeBlueprint",
              "jobEmblem",
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: "Gemini returned an empty visual blueprint." });
        return;
      }

      const safeHex = (v: unknown, fallback: string) =>
        typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : fallback;

      const parsed = JSON.parse(rawJson) as {
        systemPrompt: string;
        starterPrompts: string[];
        outfitBlueprint: {
          baseGarment: string;
          primaryColor: string;
          secondaryColor: string;
          accentColor: string;
          chestDetail: string;
        };
        officeBlueprint: {
          roomMood: string;
          wallColor: string;
          ambientGlowColor: string;
          leftWallFeature: string;
          rightWallFeature: string;
          deskLeftProp: string;
          deskDevice: string;
        };
        jobEmblem?: {
          name?: string;
          placement?: string;
          paletteEntries?: Array<{ symbol?: string; color?: string }>;
          pixels?: string[];
        };
      };

      const rawChest = parsed.outfitBlueprint?.chestDetail;
      const chestDetail =
        rawChest === "gold_chain" || rawChest === "lapel_mic" ? "none" : rawChest;

      const ob = {
        ...parsed.outfitBlueprint,
        chestDetail,
        primaryColor: safeHex(parsed.outfitBlueprint?.primaryColor, "#334155"),
        secondaryColor: safeHex(parsed.outfitBlueprint?.secondaryColor, "#E2E8F0"),
        accentColor: safeHex(parsed.outfitBlueprint?.accentColor, "#F59E0B"),
      };
      const off = {
        ...parsed.officeBlueprint,
        wallColor: safeHex(parsed.officeBlueprint?.wallColor, "#18132B"),
        ambientGlowColor: safeHex(parsed.officeBlueprint?.ambientGlowColor, ob.accentColor),
      };

      // Normalize optional 24x24 AI job emblem/prop matrix
      let normalizedEmblem:
        | {
            name: string;
            placement: "desk" | "chest";
            width: number;
            height: number;
            palette: Record<string, string>;
            pixels: string[];
          }
        | undefined;
      if (parsed.jobEmblem && Array.isArray(parsed.jobEmblem.pixels)) {
        const pal: Record<string, string> = {};
        for (const entry of parsed.jobEmblem.paletteEntries ?? []) {
          const sym = typeof entry.symbol === "string" ? entry.symbol.trim().slice(0, 1) : "";
          const col = typeof entry.color === "string" ? entry.color.trim() : "";
          if (sym && sym !== "." && /^#[0-9a-fA-F]{3,8}$/.test(col)) {
            pal[sym] =
              col.length === 4
                ? `#${col[1]}${col[1]}${col[2]}${col[2]}${col[3]}${col[3]}`
                : col.slice(0, 7);
          }
        }
        const rawPixels: unknown[] = parsed.jobEmblem.pixels;
        const rows: string[] = [];
        let hasOpaque = false;
        for (let r = 0; r < 24; r++) {
          const item = rawPixels[r];
          const line: string = typeof item === "string" ? item : "";
          let norm = "";
          for (let c = 0; c < 24; c++) {
            const ch = line[c] ?? ".";
            if (ch !== "." && pal[ch]) {
              norm += ch;
              hasOpaque = true;
            } else {
              norm += ".";
            }
          }
          rows.push(norm);
        }
        if (hasOpaque) {
          normalizedEmblem = {
            name: (parsed.jobEmblem.name || "Badge").slice(0, 40),
            placement: parsed.jobEmblem.placement === "chest" ? "chest" : "desk",
            width: 24,
            height: 24,
            palette: pal,
            pixels: rows,
          };
        }
      }

      const outfitTypeMap: Record<string, string> = {
        suit_tie: "suit",
        tshirt_blazer: "suit",
        academic_blazer: "suit",
        royal_robe: "suit",
        hoodie: "hoodie",
        lab_coat: "labcoat",
        chef_uniform: "chef",
        cyber_jacket: "cyber",
        cyber_hacker: "cyber",
        tactical_vest: "cyber",
        sweater_vest: "suit",
      };
      const moodThemeMap: Record<string, string> = {
        warm_studio: "creator",
        modern_corporate: "office",
        cyber_tech: "coder",
        clean_clinic: "medical",
        cozy_library: "academic",
        creative_workshop: "creator",
      };

      res.json({
        systemPrompt: parsed.systemPrompt,
        starterPrompts: Array.isArray(parsed.starterPrompts) ? parsed.starterPrompts.slice(0, 3) : [],
        outfitBlueprint: ob,
        officeBlueprint: off,
        jobEmblem: normalizedEmblem,
        outfitType: outfitTypeMap[ob.baseGarment] ?? "hoodie",
        primaryColor: ob.primaryColor,
        accentColor: ob.accentColor,
        workspaceTheme: moodThemeMap[off.roomMood] ?? "office",
        accessories: {
          headphones: false,
          sunglasses: false,
        },
        equippedAccessories: [],
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // Instant prompt-to-24x24 pixel-art accessory matrix generator (zero image-gen APIs)
  app.post("/api/generate-accessory", async (req, res) => {
    try {
      const { name, slot, prompt } = req.body as {
        name?: string;
        slot?: string;
        prompt?: string;
      };
      const cleanName = typeof name === "string" ? name.trim().slice(0, 60) : "";
      const cleanPrompt = typeof prompt === "string" ? prompt.trim().slice(0, 400) : "";
      const validSlot =
        slot === "head" || slot === "face" || slot === "desk" ? slot : "head";

      if (!cleanName || !cleanPrompt) {
        res.status(400).json({ error: "Accessory name and prompt description are required." });
        return;
      }

      const ai = getGeminiClient();
      const sysPrompt = `You are a master 16-bit retro pixel artist designing a crisp 24x24 transparent icon sprite to equip onto a pixel-art gorilla mascot.
Rules:
1. Matrix size is STRICTLY 24 rows by 24 columns.
2. Every transparent background cell MUST be ".".
3. Use a clean, cohesive 4 to 8 color palette using single-letter symbols (like "k", "p", "g", "w", "b", "r", "c", "y").
4. Always include a dark outline symbol (e.g. "k": "#140C1C") around the silhouette so it matches our 16-bit gorilla art style.
5. Add bright top-left highlight pixels and darker bottom-right shading pixels for crisp retro depth.
6. Center the accessory cleanly within the 24x24 grid with 1-2px transparent margin.
7. Slot placement context:
   - "head": hat, crown, cap, horns, helmet, halo sitting on top of a head.
   - "face": glasses, monocle, visor, mask, mustache sitting horizontally across eyes/face.
   - "desk": small upright prop resting neatly on the bottom rows (rows 20-23) of a wooden desk.`;

      const userPrompt = `Design a 24x24 pixel-art accessory sprite:
Name: ${cleanName}
Slot: ${validSlot}
Description: ${cleanPrompt}

Return JSON with:
- paletteEntries: array of { symbol: single char (NOT "."), color: "#RRGGBB" hex }
- pixels: array of EXACTLY 24 strings, each EXACTLY 24 characters long using "." for transparency and your palette symbols.`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: sysPrompt,
        input: userPrompt,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              paletteEntries: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    symbol: { type: "string" },
                    color: { type: "string" },
                  },
                  required: ["symbol", "color"],
                },
              },
              pixels: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["paletteEntries", "pixels"],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: "Gemini returned an empty pixel matrix." });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        paletteEntries?: Array<{ symbol?: string; color?: string }>;
        pixels?: string[];
      };

      const palette: Record<string, string> = {};
      if (Array.isArray(parsed.paletteEntries)) {
        for (const entry of parsed.paletteEntries) {
          const sym = typeof entry.symbol === "string" ? entry.symbol.trim().slice(0, 1) : "";
          const col = typeof entry.color === "string" ? entry.color.trim() : "";
          if (sym && sym !== "." && /^#[0-9a-fA-F]{3,8}$/.test(col)) {
            palette[sym] = col.length === 4
              ? `#${col[1]}${col[1]}${col[2]}${col[2]}${col[3]}${col[3]}`
              : col.slice(0, 7);
          }
        }
      }

      // Normalize strictly to 24 rows × 24 columns
      const rawRows = Array.isArray(parsed.pixels) ? parsed.pixels : [];
      const pixels: string[] = [];
      for (let r = 0; r < 24; r++) {
        const line = typeof rawRows[r] === "string" ? rawRows[r] : "";
        let normalized = "";
        for (let c = 0; c < 24; c++) {
          const ch = line[c] ?? ".";
          normalized += ch !== "." && palette[ch] ? ch : ".";
        }
        pixels.push(normalized);
      }

      res.json({
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanName,
        slot: validSlot,
        prompt: cleanPrompt,
        width: 24,
        height: 24,
        palette,
        pixels,
        createdAt: Date.now(),
      });
    } catch (err) {
      const mapped = classifyGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Gorilla Studio server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

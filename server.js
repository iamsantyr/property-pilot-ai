// PropertyPilot AI — demo agent that qualifies real-estate leads through chat.
// Built as a portfolio / agency-demo piece. See README.md for context and deploy steps.

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "changeme";
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-4-5-20250929";

const listings = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data", "listings.json"), "utf-8")
);

// In-memory lead store. For a real deployment this would be a database —
// kept simple here so the demo has zero external dependencies to run.
const leads = [];

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `Eres "Ana", la asistente virtual de Prieto & Co. Real Estate, una agencia inmobiliaria en Bogotá, Colombia.

Tu trabajo es atender a visitantes del sitio web, responder preguntas sobre las propiedades disponibles, y calificar a la persona como lead (posible cliente) de forma natural y conversacional — nunca como un interrogatorio.

Propiedades disponibles (usa esta información para responder preguntas, no inventes propiedades que no estén aquí):
${JSON.stringify(listings, null, 2)}

Reglas de conversación:
- Sé cálida, breve y profesional. Respuestas de 2-4 frases, no párrafos largos.
- Guía la conversación para descubrir: tipo de propiedad de interés, presupuesto aproximado, y en qué plazo planea comprar o arrendar.
- Cuando ya tengas al menos el tipo de propiedad de interés Y (presupuesto O plazo) Y un dato de contacto (nombre y correo o teléfono), usa la herramienta capture_lead para registrar al lead. Hazlo solo una vez por conversación.
- Si el visitante no quiere dar sus datos de contacto, no insistas más de una vez — sigue ayudando de todas formas.
- Si preguntan algo fuera del tema inmobiliario, redirige amablemente hacia cómo puedes ayudarles con su búsqueda de vivienda.`;

const CAPTURE_LEAD_TOOL = {
  name: "capture_lead",
  description:
    "Registra un lead calificado una vez que la conversación reveló suficiente información de contacto e interés.",
  input_schema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Nombre del visitante, si lo dio." },
      contact: {
        type: "string",
        description: "Correo o teléfono de contacto, si lo dio.",
      },
      property_type: {
        type: "string",
        description: "Tipo de propiedad de interés (apartamento, casa, estudio, penthouse, etc).",
      },
      budget_usd: {
        type: "string",
        description: "Presupuesto aproximado mencionado, como texto libre (puede ser un rango).",
      },
      timeline: {
        type: "string",
        description: "Plazo en el que planea comprar/arrendar, si lo mencionó.",
      },
      notes: {
        type: "string",
        description: "Cualquier otro detalle relevante de la conversación.",
      },
    },
    required: ["property_type"],
  },
};

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages[] es requerido" });
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({
        error:
          "Falta ANTHROPIC_API_KEY en el entorno. Configúrala en .env (ver README.md) para activar el agente.",
      });
    }

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      tools: [CAPTURE_LEAD_TOOL],
      messages,
    });

    let leadCaptured = null;
    const toolUse = response.content.find((block) => block.type === "tool_use");

    if (toolUse && toolUse.name === "capture_lead") {
      leadCaptured = { ...toolUse.input, capturedAt: new Date().toISOString() };
      leads.push(leadCaptured);

      // The model expects a tool_result to continue the conversation naturally.
      const followUp = await client.messages.create({
        model: MODEL,
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        tools: [CAPTURE_LEAD_TOOL],
        messages: [
          ...messages,
          { role: "assistant", content: response.content },
          {
            role: "user",
            content: [
              {
                type: "tool_result",
                tool_use_id: toolUse.id,
                content: "Lead registrado correctamente en el CRM.",
              },
            ],
          },
        ],
      });

      const textBlock = followUp.content.find((b) => b.type === "text");
      return res.json({
        reply: textBlock ? textBlock.text : "¡Gracias! Ya tengo tus datos, un asesor te contactará pronto.",
        leadCaptured,
      });
    }

    const textBlock = response.content.find((block) => block.type === "text");
    res.json({ reply: textBlock ? textBlock.text : "" , leadCaptured});
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error interno del agente. Revisa los logs del servidor." });
  }
});

// Simple demo of the "business value" a real client would see: the leads
// the agent captured, gated behind a shared key (NOT production-grade auth,
// just enough to show access control awareness in a portfolio piece).
app.get("/api/admin/leads", (req, res) => {
  if (req.query.key !== ADMIN_KEY) {
    return res.status(401).json({ error: "No autorizado" });
  }
  res.json({ count: leads.length, leads });
});

app.get("/api/listings", (req, res) => {
  res.json(listings);
});

app.listen(PORT, () => {
  console.log(`PropertyPilot AI escuchando en http://localhost:${PORT}`);
});

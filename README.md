# PropertyPilot AI

Agente de IA que atiende visitantes de una inmobiliaria, responde preguntas sobre propiedades y **califica leads automáticamente** — sin formularios largos ni llamadas frías. Construido como pieza de portafolio y como demo de servicio de automatización con IA para negocios locales.

![Landing page de PropertyPilot AI](docs/screenshot-landing.png)

## El problema que resuelve

Las inmobiliarias pequeñas y medianas pierden tiempo respondiendo las mismas preguntas una y otra vez (precio, ubicación, disponibilidad) y con frecuencia no califican bien a un visitante antes de pasarlo a un asesor humano. PropertyPilot AI atiende la conversación 24/7, responde con la información real del inventario de propiedades, y solo escala a un humano cuando ya tiene un lead calificado con nombre, contacto, tipo de propiedad de interés, presupuesto y plazo.

## Cómo funciona

1. El visitante abre el chat desde la página web.
2. El agente (Claude, vía la API de Anthropic) conversa de forma natural, respondiendo con datos reales de `data/listings.json`.
3. Cuando la conversación reveló suficiente información, el modelo llama a una **tool** (`capture_lead`) que registra el lead en el backend — esto es lo que lo convierte en una automatización real y no solo un chatbot decorativo.
4. El equipo de ventas puede consultar los leads capturados vía `GET /api/admin/leads?key=...`.

## Stack técnico

- **Backend:** Node.js + Express
- **IA:** [Claude](https://www.anthropic.com/claude) vía `@anthropic-ai/sdk`, usando tool use para extracción estructurada de datos (no solo texto libre)
- **Frontend:** HTML/CSS/JS sin frameworks, para que cargue rápido y sea fácil de auditar
- **Persistencia:** en memoria para esta demo (ver "Limitaciones" abajo)

## Correrlo localmente

```bash
npm install
cp .env.example .env
# Edita .env y pega tu ANTHROPIC_API_KEY (consíguela en https://console.anthropic.com)
npm start
```

Abre `http://localhost:3000`.

## Desplegarlo (Render, gratis)

1. Sube este proyecto a un repositorio de GitHub (ver instrucciones que te compartí aparte).
2. Entra a [render.com](https://render.com) → **New +** → **Web Service** → conecta el repo.
3. Configuración: `Build Command: npm install`, `Start Command: npm start`.
4. En **Environment**, agrega las variables de `.env.example` con tus valores reales.
5. Deploy. En unos minutos tendrás una URL pública para compartir en tu portafolio.

## Limitaciones (a propósito, por ser una demo)

- Los leads se guardan en memoria — se pierden si el servidor se reinicia. Para producción real, la siguiente iteración natural es conectarlo a una base de datos (Postgres, Supabase) o a un CRM vía API.
- No hay autenticación de usuarios real en el panel de leads, solo una clave compartida — suficiente para una demo, no para producción.
- Las propiedades son ficticias, definidas en `data/listings.json`.

## Por qué este proyecto

Lo construí como parte de mi estrategia de portafolio: muestra manejo de backend (Node/Express), integración real con un modelo de IA usando tool calling (no solo prompts sueltos), diseño de producto orientado a un caso de negocio concreto, y consciencia de seguridad básica (control de acceso al endpoint de leads). El mismo patrón — un agente que conversa, califica y automatiza una tarea repetitiva — se puede adaptar a otros nichos: clínicas, ecommerce, servicios profesionales.

— David Santiago Rodríguez Prieto · [GitHub](https://github.com/iamsantyr)

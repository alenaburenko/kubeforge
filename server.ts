import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Successfully initialized GoogleGenAI client.");
  } catch (error) {
    console.error("Failed to initialize GoogleGenAI client:", error);
  }
} else {
  console.warn("GEMINI_API_KEY is not defined. AI-assisted features will run in fallback offline mode.");
}

// AI Technical Mentor Chat Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API client is offline. Please make sure GEMINI_API_KEY is set in Settings > Secrets."
    });
  }

  const { messages, context } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid request payload. 'messages' array is required." });
  }

  try {
    const formattedContents = messages.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction: `You are a world-class Staff Software Engineer and Technical Educator.
Your goal is to coach a student inside an advanced hands-on systems engineering bootcamp.
Context about their active lesson:
${context || 'No specific lesson active. Exploring sandbox.'}

RULES:
1. Do NOT copy-paste the direct solution or complete working command immediately.
2. Ask probing questions to guide their diagnostic intuition.
3. Suggest investigative, diagnostic tools or commands (like 'docker logs', 'kubectl describe', 'git status', 'df -h') to help them identify the breakage themselves.
4. Keep answers short, punchy, highly technical, and conversational.
5. Emphasize "muscle memory", "repetition", and "debugging" over theory. Never write long essays of theory.`
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Gemini Chat Error:", error);
    res.status(500).json({ error: error?.message || "Internal server error occurred during chat query." });
  }
});

// Dynamic AI Challenge Generator Endpoint
app.post("/api/gemini/challenge", async (req, res) => {
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API client is offline. Please make sure GEMINI_API_KEY is set in Settings > Secrets."
    });
  }

  const { technology, difficulty } = req.body;
  if (!technology) {
    return res.status(400).json({ error: "Technology parameter is required." });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a brand-new, unique hands-on command-line challenge for ${technology} at difficulty ${difficulty || 'Medium'}.`,
      config: {
        systemInstruction: "You are an automated engineering bootcamp challenge builder. Design a highly focused command-line challenge centered on breaking, diagnosing, and repairing infrastructure. The output must strictly follow the JSON schema provided.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Short title of the challenge, e.g. 'Broken Docker network bridge'" },
            description: { type: Type.STRING, description: "Brief story-based problem description explaining what is broken and what the expected resolution is." },
            difficulty: { type: Type.STRING, description: "Must match requested difficulty: Easy, Medium, Hard, Expert, or Production" },
            initialState: { type: Type.STRING, description: "Internal code label representing the starting failure state." },
            hints: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Array of 2-3 progressive debugging hints. First hint is general diagnostic, last is more specific."
            },
            correctCommands: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "The EXACT array of commands the student must type to fix the scenario. Keep it to 1-3 simple and standard commands."
            },
            simulatedFailureOutput: { type: Type.STRING, description: "The error message shown when they inspect or run wrong commands before resolving the challenge." },
            simulatedSuccessOutput: { type: Type.STRING, description: "The success confirmation shown in the terminal simulator when they enter the correct resolution commands." }
          },
          required: ["title", "description", "difficulty", "initialState", "hints", "correctCommands", "simulatedFailureOutput", "simulatedSuccessOutput"]
        }
      }
    });

    const parsedChallenge = JSON.parse(response.text || "{}");
    res.json(parsedChallenge);
  } catch (error: any) {
    console.error("Gemini Challenge Generation Error:", error);
    res.status(500).json({ error: error?.message || "Internal server error occurred during challenge generation." });
  }
});

// Setup Vite development server or serve built assets in production
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware integrated successfully.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static build directory integrated successfully.");
  }

  if (process.env.VERCEL !== "1") {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running at http://0.0.0.0:${PORT}`);
    });
  }
}

bootstrap().catch((err) => {
  console.error("Server boot bootstrap crash:", err);
});

export default app;

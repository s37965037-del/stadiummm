/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { getStadiumState, feedEventIntoSystem, updateTaskState, startStateSimulation, runSimulationCycle } from "./server/logic/state.ts";
import { streamAssistantResponse } from "./server/logic/assistant.ts";
import { streamOperationalDigest } from "./server/logic/digest.ts";
import { TokenBucketLimiter } from "./server/logic/rateLimiter.ts";
import { sanitizeStr, sanitizeVal } from "./src/utils/sanitize.ts";
import { ZoneId } from "./src/types.ts";

const app = express();
const PORT = 3000;

// Rate limiters: 20 per min for chat, 10 per min for incidents, 5 per min for digest
const chatLimiter = new TokenBucketLimiter(10, 20);
const incidentLimiter = new TokenBucketLimiter(10, 10);
const digestLimiter = new TokenBucketLimiter(5, 5);

// Keep track of assistant usage for digest metrics
let assistantQueriesCount = 0;

// Body parsing
app.use(express.json());

// Security Headers Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  // Set relaxed frame options to allow the developer workspace iframe to function
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://fonts.gstatic.com data: blob:; font-src 'self' https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; connect-src 'self' ws: wss: https:;"
  );
  next();
});

// --- API ENDPOINTS ---

/**
 * Retrieve current state
 */
app.get("/api/state", (req: Request, res: Response) => {
  res.json(getStadiumState());
});

/**
 * Report a new incident (Form Input Triage)
 */
app.post("/api/incidents", async (req: Request, res: Response): Promise<void> => {
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "anonymous") as string;
  if (!incidentLimiter.tryConsume(ip, 1)) {
    res.status(429).json({ error: "Too many incident reports. Please wait a moment." });
    return;
  }

  const { title, description, zone, type } = req.body;

  // Validate request body shape
  if (!title || !description || !zone) {
    res.status(400).json({ error: "Missing required fields: title, description, zone" });
    return;
  }

  // Sanitize values
  const cleanTitle = sanitizeStr(title, 80);
  const cleanDesc = sanitizeStr(description, 500);
  const cleanZone = sanitizeStr(zone, 20) as ZoneId;
  const cleanType = sanitizeStr(type, 20) as any;

  // Validate zone boundaries
  const validZones: ZoneId[] = ["Zone A", "Zone B", "Zone C", "Zone D", "Zone E"];
  if (!validZones.includes(cleanZone)) {
    res.status(400).json({ error: "Invalid zone selection" });
    return;
  }

  try {
    const newIncident = await feedEventIntoSystem({
      type: "incident_reported",
      title: cleanTitle,
      description: cleanDesc,
      zone: cleanZone,
      metadata: { manualType: cleanType },
    });
    res.status(201).json(newIncident);
  } catch (err) {
    console.error("Triage endpoint error:", err);
    res.status(500).json({ error: "An internal error occurred during triage classification." });
  }
});

/**
 * Update task status or assignee
 */
app.post("/api/tasks/:id/status", (req: Request, res: Response): void => {
  const taskId = req.params.id;
  const { status, assignee } = req.body;

  if (!taskId) {
    res.status(400).json({ error: "Missing task ID" });
    return;
  }

  const cleanStatus = status ? (sanitizeStr(status, 20) as any) : undefined;
  const cleanAssignee = assignee !== undefined ? (assignee ? sanitizeStr(assignee, 50) : null) : undefined;

  try {
    updateTaskState(taskId, cleanStatus, cleanAssignee);
    res.json({ success: true, state: getStadiumState() });
  } catch (err) {
    res.status(500).json({ error: "Could not update task state" });
  }
});

/**
 * Multilingual Assistant Chat (SSE Streaming Response)
 */
app.get("/api/chat", async (req: Request, res: Response): Promise<void> => {
  const query = req.query.query as string;
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "anonymous") as string;

  if (!query) {
    res.status(400).json({ error: "Missing query parameter" });
    return;
  }

  if (!chatLimiter.tryConsume(ip, 1)) {
    res.status(429).json({ error: "Rate limit exceeded. Please wait before asking again." });
    return;
  }

  const cleanQuery = sanitizeStr(query, 300);
  assistantQueriesCount++;

  // Configure SSE response headers
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
  });

  try {
    await streamAssistantResponse(cleanQuery, (chunk) => {
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    });
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Assistant endpoint streaming error:", err);
    res.write(`data: ${JSON.stringify({ error: "Streaming interrupted" })}\n\n`);
    res.end();
  }
});

/**
 * End-of-day AI Digest Generation (SSE Streaming Response)
 */
app.get("/api/digest/stream", async (req: Request, res: Response): Promise<void> => {
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "anonymous") as string;

  if (!digestLimiter.tryConsume(ip, 1)) {
    res.status(429).json({ error: "Too many digest requests. Please wait a moment." });
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
  });

  try {
    const currentState = getStadiumState();
    await streamOperationalDigest(currentState, assistantQueriesCount, (chunk) => {
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    });
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Digest stream endpoint error:", err);
    res.write(`data: ${JSON.stringify({ error: "Digest generation failed" })}\n\n`);
    res.end();
  }
});

/**
 * Trigger manual simulation cycle
 */
app.post("/api/simulation/cycle", async (req: Request, res: Response): Promise<void> => {
  try {
    await runSimulationCycle();
    res.json({ success: true, state: getStadiumState() });
  } catch (err) {
    res.status(500).json({ error: "Could not execute simulation cycle" });
  }
});

// --- STATE SIMULATION START ---
// Run every 8 seconds by default to simulate ongoing telemetry
startStateSimulation(8000);

// --- VITE MIDDLEWARE SETUP ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StadiumIQ Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

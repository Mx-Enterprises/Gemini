import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });
const PORT = 3000;

app.use(express.json());

// WebSocket Collaboration Logic
const clients = new Set<WebSocket>();

wss.on("connection", (ws) => {
  clients.add(ws);
  
  ws.on("message", (data) => {
    // Broadcast to all other clients
    const message = data.toString();
    clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  });

  ws.on("close", () => {
    clients.delete(ws);
  });
});

// Mock LSP State
let isInitialized = false;
let isShutdown = false;

// Core LSP Logic (Simplified for demonstration)
const lspLogic = {
  initialize: (params: InitializeParams): InitializeResult => {
    isInitialized = true;
    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        hoverProvider: true,
        completionProvider: {
          resolveProvider: true,
        },
      },
    };
  },
  shutdown: () => {
    isShutdown = true;
    return null;
  },
  exit: () => {
    process.exit(0);
  }
};

// API Endpoints to simulate LSP requests from the frontend "client"
app.post("/api/lsp/initialize", (req, res) => {
  const result = lspLogic.initialize(req.body);
  res.json({ jsonrpc: "2.0", id: req.body.id, result });
});

app.post("/api/lsp/shutdown", (req, res) => {
  const result = lspLogic.shutdown();
  res.json({ jsonrpc: "2.0", id: req.body.id, result });
});

app.get("/api/lsp/status", (req, res) => {
  res.json({ isInitialized, isShutdown });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

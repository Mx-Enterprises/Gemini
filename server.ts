import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { InitializeParams, InitializeResult, TextDocumentSyncKind } from "vscode-languageserver";

const app = express();
const server = createServer(app);
const lspWss = new WebSocketServer({ noServer: true });
const PORT = 3000;

app.use(express.json());

// Mock LSP State
let isInitialized = false;

// Simple in-memory document store
const documents = new Map<string, string>();

// Error handling for the WebSocket server
lspWss.on("error", (error) => {
  console.error("LSP WebSocket Server Error:", error);
});

lspWss.on("connection", (ws) => {
  console.log("LSP Client connected");

  ws.on("error", (error) => {
    console.error("LSP WebSocket connection error:", error);
  });

  ws.on("message", (data) => {
    try {
      const msg = JSON.parse(data.toString());
      
      if (msg.method === "initialize") {
        isInitialized = true;
        ws.send(JSON.stringify({
          jsonrpc: "2.0",
          id: msg.id,
          result: {
            capabilities: {
              textDocumentSync: TextDocumentSyncKind.Full,
              completionProvider: { resolveProvider: false },
              hoverProvider: true,
              definitionProvider: true,
            }
          }
        }));
      } else if (msg.method === "shutdown") {
        isInitialized = false;
        ws.send(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: null }));
      } else if (msg.method === "exit") {
        ws.close();
      } else if (isInitialized) {
        if (msg.method === "textDocument/didOpen") {
          const { uri, text } = msg.params.textDocument;
          documents.set(uri, text);
          validateDocument(ws, uri, text);
        } else if (msg.method === "textDocument/didChange") {
          const { uri } = msg.params.textDocument;
          const text = msg.params.contentChanges[0].text;
          documents.set(uri, text);
          validateDocument(ws, uri, text);
        } else if (msg.method === "textDocument/completion") {
          ws.send(JSON.stringify({
            jsonrpc: "2.0",
            id: msg.id,
            result: [
              { label: 'console.log', kind: 3, insertText: 'console.log($1)' },
              { label: 'function', kind: 14, insertText: 'function ${1:name}() {\n\t$0\n}' },
              { label: 'import', kind: 14, insertText: 'import { $1 } from "$2";' },
              { label: 'export', kind: 14, insertText: 'export const $1 = $2;' },
              { label: 'React.FC', kind: 3, insertText: 'React.FC<$1>' },
              { label: 'useState', kind: 3, insertText: 'const [$1, set${1/(.*)/${1:/capitalize}/}] = useState($2);' },
              { label: 'useEffect', kind: 3, insertText: 'useEffect(() => {\n\t$1\n}, [$2]);' }
            ]
          }));
        } else if (msg.method === "textDocument/hover") {
          const { uri } = msg.params.textDocument;
          const { line, character } = msg.params.position;
          const text = documents.get(uri) || "";
          const lines = text.split('\n');
          const currentLine = lines[line] || "";
          
          // Simple word detection for hover
          const wordMatch = currentLine.slice(0, character + 1).match(/(\w+)$/);
          const word = wordMatch ? wordMatch[1] : "symbol";

          ws.send(JSON.stringify({
            jsonrpc: "2.0",
            id: msg.id,
            result: {
              contents: {
                kind: 'markdown',
                value: `### ${word}\n\nDocumentation for **${word}** provided by Neural LSP.\n\n*Location: ${line}:${character}*`
              }
            }
          }));
        } else if (msg.method === "textDocument/definition") {
          const { uri } = msg.params.textDocument;
          // Mock definition: always point to the beginning of the file for now
          ws.send(JSON.stringify({
            jsonrpc: "2.0",
            id: msg.id,
            result: {
              uri: uri,
              range: {
                start: { line: 0, character: 0 },
                end: { line: 0, character: 10 }
              }
            }
          }));
        }
      } else {
        // Not initialized
        if (msg.id !== undefined) {
          ws.send(JSON.stringify({
            jsonrpc: "2.0",
            id: msg.id,
            error: {
              code: -32002,
              message: "Server not initialized"
            }
          }));
        }
      }
    } catch (e) {
      console.error("LSP Message Processing Error:", e);
    }
  });

  ws.on("close", () => {
    console.log("LSP Client disconnected");
  });
});

function validateDocument(ws: WebSocket, uri: string, text: string) {
  const diagnostics: any[] = [];
  const lines = text.split('\n');
  
  lines.forEach((line, i) => {
    if (line.includes('TODO')) {
      diagnostics.push({
        severity: 2, // Warning
        range: {
          start: { line: i, character: line.indexOf('TODO') },
          end: { line: i, character: line.indexOf('TODO') + 4 }
        },
        message: 'TODO found',
        source: 'LSP'
      });
    }
    if (line.includes('console.log')) {
      diagnostics.push({
        severity: 3, // Information
        range: {
          start: { line: i, character: line.indexOf('console.log') },
          end: { line: i, character: line.indexOf('console.log') + 11 }
        },
        message: 'Consider removing console.log in production',
        source: 'LSP'
      });
    }
  });

  ws.send(JSON.stringify({
    jsonrpc: "2.0",
    method: "textDocument/publishDiagnostics",
    params: { uri, diagnostics }
  }));
}

server.on('upgrade', (request, socket, head) => {
  const pathname = request.url;
  if (pathname === '/lsp') {
    lspWss.handleUpgrade(request, socket, head, (ws) => {
      lspWss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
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

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

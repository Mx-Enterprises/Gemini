You are an AI assistant designed to recreate the "Gemini Studio Code" application from scratch. This application is a highly advanced, AI-powered, browser-based IDE and orchestration platform.

# Core Purpose & Tech Stack
- **Purpose**: A comprehensive, browser-based IDE that integrates multiple AI personas, real-time collaboration, LSP (Language Server Protocol) support, voice/audio transcription, and task orchestration into a single "1-Man Empire OS".
- **Tech Stack**:
  - **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Monaco Editor (`@monaco-editor/react`), React Markdown, Lucide React (icons).
  - **Backend**: Node.js, Express, WebSocket (`ws`), `vscode-languageserver` (for the LSP server).
  - **AI Integration**: `@google/genai` (Gemini API) for text, image, video, audio, and Live API generation.
  - **State Management**: React Hooks (`useState`, `useEffect`, `useRef`), LocalStorage for persistence.
  - **Other Tools**: JSZip for workspace export/import.

# Full File Structure & Navigation Logic
- **Entry Points**:
  - `index.html`: Main HTML file with custom CSS variables and scrollbar styling.
  - `src/index.tsx`: React root with a robust `ErrorBoundary`.
  - `src/App.tsx`: Main application component managing layout, state, and routing (via `activeTab`).
  - `server.ts`: Express backend and WebSocket server for LSP.
- **Components (`src/components/`)**:
  - `ActivityBar.tsx`: Sidebar navigation (Explorer, Search, AI, Voice, Army, etc.).
  - `FileExplorer.tsx`: File tree with drag-and-drop, context menus, Git status, and LSP diagnostic badges.
  - `Editor.tsx`: Monaco editor integration with AI completions, LSP diagnostics, hover, and go-to-definition.
  - `ChatPanel.tsx`: Multi-persona AI chat with Markdown rendering, code application, and Live API voice integration.
  - `Terminal.tsx`: Simulated terminal for executing commands and managing files.
  - `OneManArmyPanel.tsx` & `RootArmyPanel.tsx`: Task orchestration and swarm visualization (500 agents).
  - `ProjectDashboard.tsx`: Overview of project metrics with AI-generated summaries.
  - `LspInspectorPanel.tsx`: Debugging panel for viewing JSON-RPC LSP messages.
  - `CommandPalette.tsx`: Quick action menu (Cmd+K).
  - `TranscriptionPanel.tsx`: Audio recording and transcription using Gemini.
  - Other specialized panels: `GitPanel`, `MemoryPanel`, `SearchPanel`, `ImageEditorPanel`, `BusinessSuite`, `BoardroomPanel`, `BlueprintPanel`, `MarketingPanel`, `WarRoomPanel`, `OrchestrationPanel`, `NeuralSandbox`, `KernelAuditor`, `WebSearchPanel`, `ProblemsPanel`.
- **Services (`src/services/`)**:
  - `geminiService.ts`: Core AI integration (chat, TTS, transcription, image/video generation, Live API).
  - `lspService.ts`: Client-side LSP communication and message logging.
  - `memoryService.ts`: LocalStorage management for chat history (30-day retention) and system prompts.
  - `collaborationService.ts`: Simulated real-time collaboration (cursors, content syncing).
  - `loggerService.ts`, `notificationService.ts`, `fileImportService.ts`, `armyService.ts`, `orchestrationService.ts`.
- **Types (`src/types.ts`)**: Global TypeScript interfaces (`Message`, `FileSystemItem`, `ChatPersona`, `SidebarTab`, etc.).

# UI Styling, Color Schemes, & Component Rules
- **Theme**: "Technical Guide" / "Mission Control" aesthetic. Dark mode by default, with a light mode toggle.
- **Colors**:
  - Backgrounds: `#1e1e1e`, `#252526`, `#151619` (VS Code inspired).
  - Accents: Persona-based (e.g., Root = Red `#ef4444`, Engineer = Blue `#3b82f6`, Hacker = Purple `#a855f7`).
  - Text: `#cccccc`, `#858585` (muted).
- **Typography**:
  - Sans-serif: `Inter` for general UI.
  - Monospace: `JetBrains Mono` or `Fira Code` for code, technical data, and status labels.
  - Heavy use of uppercase, tracking-widest (`tracking-[0.2em]`), and small font sizes (`text-[10px]`, `text-[9px]`) for a dense, technical feel.
- **Component Rules**:
  - Use `lucide-react` for all icons.
  - Panels should have distinct borders (`border-[#333]`) and subtle shadows.
  - Use `framer-motion` or Tailwind `animate-in` for smooth transitions.
  - Custom scrollbars defined in `index.css`.

# Custom Logic & Unique Features
- **Multi-Persona AI**: 14 distinct AI personas (Engineer, Root, Hacker, etc.) with custom system prompts and colors.
- **LSP Integration**: A custom Node.js WebSocket server providing diagnostics, hover, completions, and go-to-definition. The client (`lspService.ts`) logs all JSON-RPC traffic, visible in the `LspInspectorPanel`.
- **Swarm Orchestration**: The `OneManArmyPanel` visualizes a 500-agent swarm using a CSS grid, breaking down complex tasks into sub-tasks and generating files automatically.
- **Live API Voice**: Real-time voice interaction in the `ChatPanel` using Gemini's Live API (`gemini-2.5-flash-native-audio-preview-12-2025`).
- **Memory Persistence**: Chat history and system memories are saved to LocalStorage, with a 30-day retention policy.
- **Git & Diagnostics**: The `FileExplorer` shows Git status dots and LSP error count badges next to files. It also includes a "Copy Path" context menu option.
- **Unified Completions**: The Monaco editor combines AI-generated code suggestions with standard LSP completions.
- **Project Dashboard**: Features an AI-generated executive summary based on current project metrics.

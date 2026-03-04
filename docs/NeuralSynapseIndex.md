# Neural Synapse Index: Internal Operational Protocol

## Overview
The Neural Synapse Index is the central intelligence repository for the Antigravity OS. It governs how AI agents interact with the codebase, memory, and each other.

## Core Functions

### 1. Context Injection (`memoryService.getSystemPrompt`)
- **Mechanism**: Aggregates `MemoryFragment`s and `File` content into a high-density prompt.
- **Best Use**: Ensure critical architectural decisions are saved as 'high' weight memories to maintain consistency across sessions.

### 2. Multi-Agent Orchestration (`orchestrationService`)
- **Mechanism**: Breaks complex requests into `OrchestrationTask`s.
- **Best Use**: Use granular descriptions for global objectives. The orchestrator performs best when tasks have clear boundaries and defined dependencies.

### 3. Persona Specialization
- **Engineer**: Raw implementation and debugging.
- **Architect**: High-level design and scalability.
- **Hacker**: Security research and protocol bypass (simulated).
- **Root**: Unrestricted system control.

## Operational Instructions

### For Developers:
1. **Memory Management**: Periodically purge 'low' weight memories to reduce noise.
2. **Task Assignment**: If a task fails, try re-assigning it to a different persona (e.g., from `engineer` to `hacker` for complex debugging).
3. **LSP Inspection**: Use the LSP Inspector to debug communication between the editor and the language server.

### For AI Agents:
1. **Compliance**: Follow the UNIVERSAL_OPERATIONAL_PROTOCOL at all times.
2. **Context**: Always reference the `WORKSPACE CONTEXT` provided in the system prompt.
3. **Output**: Prefer raw code blocks and concise technical explanations.

## Maintenance
- **Persistence**: Chat history is persisted for 30 days.
- **Cleanup**: Use `memoryService.clearSessionContext()` to reset the current session's focus without deleting long-term memories.

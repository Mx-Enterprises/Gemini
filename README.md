# Gemini Studio Code

Gemini Studio Code is a browser-based IDE and orchestration platform powered by Google's Gemini models. It provides a VS Code-like experience with integrated AI capabilities for coding, debugging, and content generation.

## Features

*   **AI-Powered Coding**: Integrated Gemini chat for code generation, explanation, and refactoring.
*   **Multi-Model Support**: Switch between Gemini 3.1 Pro, Flash, and Flash-Lite for different tasks.
*   **Thinking Mode**: Enable "Thinking Mode" for complex reasoning tasks using Gemini 3.1 Pro.
*   **Voice Interaction**: Native Audio (Live API) integration for conversational coding.
*   **Text-to-Speech**: Listen to AI responses with Gemini TTS.
*   **Image Generation**: Generate and edit images directly within the IDE.
*   **Full-Stack Development**: Built-in terminal, file explorer, and editor.
*   **Firebase Integration**: Secure authentication and real-time data persistence (Coming Soon).

## Setup

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Set up your environment variables in `.env`:
    ```env
    GEMINI_API_KEY=your_api_key_here
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```

## Usage

*   **Chat**: Open the AI Chat panel to interact with Gemini.
*   **Commands**: Use `Ctrl+Shift+P` (or `Cmd+Shift+P`) to open the Command Palette.
*   **Editor**: Open files from the Explorer to start coding.

## Extension Settings

This extension contributes the following settings:

*   `geminiStudioCode.enableThinking`: Enable/disable Gemini thinking mode.
*   `geminiStudioCode.model`: Select the Gemini model (Pro, Flash, Flash-Lite).
*   `geminiStudioCode.enableTTS`: Enable/disable Text-to-Speech.

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for release history.

---

**Enjoy coding with Gemini Studio Code!**

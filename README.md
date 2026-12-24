# J.A.R.V.I.S. — Personal AI

A text-only, browser-based AI assistant with a futuristic interface. It uses [WebLLM](https://github.com/mlc-ai/web-llm) to run an open model locally in a compatible browser.

## Features
- Browser-based local AI inference (no paid API key)
- Streaming responses
- Local conversation history
- Responsive dark JARVIS-inspired interface
- GitHub Pages compatible

## Run locally
Because `script.js` uses JavaScript modules, serve this folder over HTTP rather than opening `index.html` directly.

For example, with Python installed:
```bash
python -m http.server 8000
```
Then open http://localhost:8000.

## Publish with GitHub Pages
1. Push `index.html`, `style.css`, `script.js`, and `README.md` to the repository root.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then Save.
5. Wait for GitHub Pages to publish the site.

Your website URL will be:
`https://aavishswashthic-prog.github.io/Jarvis/`

## AI requirements and notes
- Use a current Chrome or Edge browser with WebGPU support and a compatible GPU.
- The first initialization downloads the model files; this can take time and use substantial storage and memory.
- The selected model is `Qwen2.5-1.5B-Instruct-q4f16_1-MLC`.
- AI generation runs in the browser. Conversation history is stored in that browser's local storage.
- Clearing browser site data can remove the saved conversation history and cached model files.
- This project does not have access to your computer's private files or control your operating system.

## Troubleshooting
If WebGPU is unavailable, update your browser and graphics drivers or try another compatible device. If the model fails to load, close other heavy tabs and retry.

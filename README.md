# CodePlay — In-browser HTML/CSS/JS Playground

## What
A lightweight, static, client-side code playground that runs entirely in the browser. It includes:
- Three editors: HTML, CSS, JavaScript (vanilla textareas).  
- Live preview using a **sandboxed iframe** (`sandbox="allow-scripts"`). Scripts run but can't access the parent page.  
- Console capture: `console.log` and runtime errors from the preview are forwarded to the parent and shown in a console area.  
- Persistent saved snippets via `localStorage`.  
- Shareable URL (encodes snippet to the hash), Export HTML file download, and Autosave toggle.

## Files
- `index.html` — UI and editors
- `css/styles.css` — styling
- `js/app.js` — main logic (vanilla JS)

## Run locally
Because the app uses module features in some browsers and to avoid `file://` restrictions, run a tiny static server, e.g.:

### Python 3
```bash
python3 -m http.server 8000
# open http://localhost:8000 in a browser
```

### Deploy to GitHub Pages
1. Create a new GitHub repository (public).  
2. Upload the project files to the repository root (`index.html`, `css/`, `js/`).  
3. In the repo settings, go to **Pages** and set **Branch** to `main` and **Folder** to `/ (root)`. Save.  
4. Your site will be available at `https://<username>.github.io/<repo>/` within a minute.

## Security notes
- The preview iframe uses `sandbox="allow-scripts"`, which runs scripts in a unique origin and prevents access to the parent. However, be cautious about executing untrusted third-party code—it's sandboxed but may still perform network requests from the sandboxed context.
- The console forwarding uses `postMessage` for safe communication between the iframe and the parent.

Enjoy! Want enhancements like syntax highlighting (CodeMirror), multiple layout themes, or Cloud-saved snippets? Reply with what you'd like next.

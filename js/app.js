// app.js - CodePlay logic (vanilla JS)
const editorHtml = document.getElementById('editor-html');
const editorCss = document.getElementById('editor-css');
const editorJs = document.getElementById('editor-js');
const preview = document.getElementById('preview');
const runBtn = document.getElementById('run-btn');
const saveBtn = document.getElementById('save-btn');
const savedSelect = document.getElementById('saved-select');
const deleteBtn = document.getElementById('delete-btn');
const exportBtn = document.getElementById('export-html');
const shareBtn = document.getElementById('share-btn');
const autosaveCheckbox = document.getElementById('autosave');
const consoleEl = document.getElementById('console');
const showConsoleCheckbox = document.getElementById('show-console');

const STORAGE_KEY = 'codeplay_snippets_v1';
let autosave = false;
let liveTimeout = null;

// Tabs
document.querySelectorAll('.tab').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const lang = btn.dataset.lang;
    document.querySelectorAll('.editor').forEach(e=>e.style.display='none');
    document.getElementById('editor-'+lang).style.display='block';
  });
});
// show HTML editor by default
document.getElementById('editor-css').style.display='none';
document.getElementById('editor-js').style.display='none';

// Utilities
function getCombinedSrc(){
  const html = editorHtml.value || '';
  const css = '<style>' + (editorCss.value || '') + '</style>';
  // Wrap user JS and forward console messages/errors to parent via postMessage
  const js = `
  <script>
    (function(){
      // forward console
      const origLog = console.log, origError = console.error;
      console.log = function(...args){ window.parent.postMessage({type:'console',level:'log',args:args}, '*'); origLog.apply(console,args); };
      console.error = function(...args){ window.parent.postMessage({type:'console',level:'error',args:args}, '*'); origError.apply(console,args); };
      window.addEventListener('error', function(e){ window.parent.postMessage({type:'console',level:'error',args:[e.message + ' (line ' + e.lineno + ')']}, '*'); });
    })();
  <\/script>
  ` + '\n' + '<script>' + (editorJs.value || '') + '<\/script>';
  // If user's HTML already contains <head> or <body>, we will inject CSS into head and JS before body end.
  // Simplest approach: build a full document
  const src = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}</head><body>${html}${js}</body></html>`;
  return src;
}

function updatePreview(){
  const src = getCombinedSrc();
  preview.srcdoc = src; // sandboxed iframe runs scripts but cannot access parent
}

// Console message handling from iframe
window.addEventListener('message', (ev)=>{
  if(!ev.data) return;
  if(ev.data.type === 'console'){
    const level = ev.data.level || 'log';
    const args = ev.data.args || [];
    const el = document.createElement('div');
    el.className = 'console-line ' + level;
    el.textContent = args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
    if(showConsoleCheckbox.checked){
      consoleEl.appendChild(el);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }
  }
});

// Debounced live preview
function scheduleLiveUpdate(){
  if(liveTimeout) clearTimeout(liveTimeout);
  liveTimeout = setTimeout(()=>{ updatePreview(); if(autosave) saveCurrentSnippet('__autosave__'); }, 450);
}

// Event listeners for editors
[editorHtml, editorCss, editorJs].forEach(e=>{
  e.addEventListener('input', ()=>{ scheduleLiveUpdate(); });
});

runBtn.addEventListener('click', ()=>{ updatePreview(); });

// Snippet storage
function loadSnippets(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return {};
    return JSON.parse(raw);
  }catch(e){ return {}; }
}
function saveSnippets(obj){ localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); }

function saveCurrentSnippet(name){
  const snippets = loadSnippets();
  const key = name || prompt('Name this snippet:','snippet-'+new Date().toISOString().slice(0,19));
  if(!key) return;
  snippets[key] = { html: editorHtml.value, css: editorCss.value, js: editorJs.value, created: Date.now() };
  saveSnippets(snippets);
  rebuildSavedList();
  alert('Saved as: ' + key);
}

function rebuildSavedList(){
  const snippets = loadSnippets();
  // clear select and re-add
  savedSelect.innerHTML = '<option value="">— Load saved —</option>';
  Object.keys(snippets).forEach(k=>{
    const opt = document.createElement('option');
    opt.value = k; opt.textContent = k;
    savedSelect.appendChild(opt);
  });
}
rebuildSavedList();

saveBtn.addEventListener('click', ()=>{ saveCurrentSnippet(); });
savedSelect.addEventListener('change', ()=>{
  const key = savedSelect.value;
  if(!key) return;
  const snippets = loadSnippets();
  if(snippets[key]){
    editorHtml.value = snippets[key].html || '';
    editorCss.value = snippets[key].css || '';
    editorJs.value = snippets[key].js || '';
    updatePreview();
  }
});
deleteBtn.addEventListener('click', ()=>{
  const key = savedSelect.value;
  if(!key) { alert('Select a snippet to delete'); return; }
  if(!confirm('Delete snippet "'+key+'"?')) return;
  const s = loadSnippets(); delete s[key]; saveSnippets(s); rebuildSavedList();
  alert('Deleted');
});

// Export assembled HTML file
exportBtn.addEventListener('click', ()=>{
  const src = getCombinedSrc();
  const blob = new Blob([src], {type: 'text/html'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'preview.html'; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 2000);
});

// Share URL (encode current snippet into URL hash)
shareBtn.addEventListener('click', ()=>{
  const payload = {html: editorHtml.value, css: editorCss.value, js: editorJs.value};
  try{
    const enc = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const url = location.origin + location.pathname + '#snippet=' + enc;
    navigator.clipboard.writeText(url).then(()=>{ alert('Share URL copied to clipboard'); }, ()=>{ prompt('Copy this URL', url); });
  }catch(e){ alert('Failed to create share URL'); }
});

// Load from URL hash if present
function loadFromHash(){
  const h = location.hash || '';
  if(!h.includes('snippet=')) return false;
  try{
    const enc = h.split('snippet=')[1];
    const jsonStr = decodeURIComponent(escape(atob(enc)));
    const obj = JSON.parse(jsonStr);
    editorHtml.value = obj.html || ''; editorCss.value = obj.css || ''; editorJs.value = obj.js || '';
    updatePreview();
    return true;
  }catch(e){ console.warn('Failed to load snippet from URL', e); return false; }
}
loadFromHash();

// Autosave toggle
autosaveCheckbox.addEventListener('change', (e)=>{ autosave = !!e.target.checked; });

// initial preview
updatePreview();

// Show/hide console
showConsoleCheckbox.addEventListener('change', ()=>{
  if(showConsoleCheckbox.checked) consoleEl.style.display = 'block'; else consoleEl.style.display = 'none';
});

// Keyboard shortcuts: Ctrl/Cmd+S to save current snippet, Ctrl/Cmd+Enter to run
window.addEventListener('keydown', (e)=>{
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's'){ e.preventDefault(); saveCurrentSnippet(); }
  if((e.ctrlKey || e.metaKey) && e.key === 'Enter'){ e.preventDefault(); updatePreview(); }
});

import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

const MODEL_ID = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
const SYSTEM_PROMPT = `You are JARVIS, a capable, thoughtful, polished personal AI assistant inspired by a high-tech cinematic assistant. Address the user as Operator occasionally, not in every message. Be clear, helpful, calm, and concise. You are text-only. Never claim to control the user's computer, access live data, or perform actions unless the website actually provides that capability. If you do not know something, say so.`;

const $ = (id) => document.getElementById(id);
const initializeBtn = $("initializeBtn");
const sendBtn = $("sendBtn");
const input = $("messageInput");
const messagesEl = $("messages");
const welcome = $("welcomeScreen");
const progressFill = $("progressFill");
const progressText = $("progressText");
const engineTitle = $("engineTitle");
const engineDescription = $("engineDescription");
const connectionLabel = $("connectionLabel");
const historyList = $("historyList");
let engine = null;
let busy = false;
let conversations = loadConversations();
let currentId = null;
let currentMessages = [];

function loadConversations() {
  try { return JSON.parse(localStorage.getItem("jarvis-conversations") || "[]"); }
  catch { return []; }
}
function saveConversations() {
  localStorage.setItem("jarvis-conversations", JSON.stringify(conversations.slice(0, 30)));
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}
function setStatus(text) { connectionLabel.textContent = text; }
function setProgress(progress, text) {
  progressFill.style.width = `${Math.max(0, Math.min(100, progress * 100))}%`;
  progressText.textContent = text;
}
function newConversation() {
  currentId = crypto.randomUUID();
  currentMessages = [];
  messagesEl.innerHTML = "";
  welcome.hidden = false;
  renderHistory();
}
function saveCurrentConversation() {
  if (!currentMessages.length) return;
  const firstUser = currentMessages.find(m => m.role === "user");
  const title = (firstUser?.content || "New conversation").slice(0, 34);
  const existing = conversations.find(c => c.id === currentId);
  if (existing) { existing.messages = currentMessages; existing.title = title; }
  else conversations.unshift({ id: currentId, title, messages: currentMessages });
  conversations = conversations.slice(0, 30);
  saveConversations(); renderHistory();
}
function renderHistory() {
  historyList.innerHTML = "";
  conversations.forEach(c => {
    const b = document.createElement("button");
    b.className = `history-item ${c.id === currentId ? "selected" : ""}`;
    b.textContent = c.title;
    b.title = c.title;
    b.addEventListener("click", () => openConversation(c.id));
    historyList.appendChild(b);
  });
}
function openConversation(id) {
  const c = conversations.find(item => item.id === id);
  if (!c) return;
  currentId = c.id; currentMessages = [...c.messages];
  messagesEl.innerHTML = ""; welcome.hidden = currentMessages.length > 0;
  currentMessages.forEach(m => addMessage(m.role, m.content));
  renderHistory();
}
function addMessage(role, content) {
  welcome.hidden = true;
  const row = document.createElement("div");
  row.className = `message ${role === "user" ? "user" : "assistant"}`;
  const avatar = document.createElement("div"); avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "U" : "J";
  const body = document.createElement("div"); body.className = "message-body";
  const meta = document.createElement("div"); meta.className = "message-meta";
  meta.textContent = role === "user" ? "OPERATOR" : "J.A.R.V.I.S.";
  const text = document.createElement("div"); text.className = "message-text"; text.textContent = content;
  body.append(meta, text); row.append(avatar, body); messagesEl.appendChild(row);
  $("chatWindow").scrollTop = $("chatWindow").scrollHeight;
  return text;
}
async function initializeAI() {
  if (engine || busy) return;
  if (!("gpu" in navigator)) {
    toast("WebGPU is not available in this browser. Try an updated Chrome or Edge browser.");
    engineDescription.textContent = "This browser does not expose WebGPU. Try the latest Chrome or Edge on a compatible device.";
    return;
  }
  busy = true; initializeBtn.disabled = true; initializeBtn.textContent = "Loading...";
  engineTitle.textContent = "Preparing JARVIS AI";
  engineDescription.textContent = "Downloading and preparing the local model. Keep this tab open.";
  setStatus("INITIALIZING");
  try {
    engine = await CreateMLCEngine(MODEL_ID, {
      initProgressCallback: (report) => {
        const p = report.progress ?? 0;
        setProgress(p, report.text || `${Math.round(p * 100)}%`);
        engineDescription.textContent = report.text || "Preparing local model...";
      }
    });
    setProgress(1, "MODEL READY");
    engineTitle.textContent = "JARVIS is online";
    engineDescription.textContent = "The AI model is ready. Your prompts are processed locally in this browser.";
    initializeBtn.textContent = "AI Online ✓";
    setStatus("AI ENGINE ONLINE");
    sendBtn.disabled = false;
    toast("JARVIS is online.");
  } catch (error) {
    console.error(error);
    engine = null;
    engineTitle.textContent = "Initialization failed";
    engineDescription.textContent = error?.message || "Could not load the model. Check your browser and available memory, then try again.";
    initializeBtn.disabled = false; initializeBtn.textContent = "Try again ↗";
    setStatus("ENGINE OFFLINE");
    toast("Could not initialize the AI model.");
  } finally { busy = false; }
}
async function sendMessage(text) {
  const content = text.trim();
  if (!content || !engine || busy) return;
  if (!currentId) newConversation();
  busy = true; sendBtn.disabled = true; input.disabled = true;
  currentMessages.push({ role: "user", content });
  addMessage("user", content);
  const responseEl = addMessage("assistant", "Thinking...");
  currentMessages.push({ role: "assistant", content: "" });
  try {
    const history = [
      { role: "system", content: SYSTEM_PROMPT },
      ...currentMessages.slice(-16).map(m => ({ role: m.role, content: m.content }))
    ];
    const chunks = await engine.chat.completions.create({
      messages: history,
      temperature: 0.7,
      max_tokens: 700,
      stream: true
    });
    let answer = "";
    for await (const chunk of chunks) {
      answer += chunk.choices?.[0]?.delta?.content || "";
      responseEl.textContent = answer || "Thinking...";
      $("chatWindow").scrollTop = $("chatWindow").scrollHeight;
    }
    if (!answer.trim()) answer = "I couldn't generate a response. Please try again.";
    responseEl.textContent = answer;
    currentMessages[currentMessages.length - 1].content = answer;
    saveCurrentConversation();
  } catch (error) {
    console.error(error);
    responseEl.textContent = "I ran into an error while generating a response. Please try again.";
    currentMessages.pop();
    toast("Response generation failed.");
  } finally {
    busy = false; input.disabled = false; sendBtn.disabled = false; input.focus();
  }
}
initializeBtn.addEventListener("click", initializeAI);
$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value; input.value = ""; input.style.height = "auto";
  await sendMessage(text);
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 110)}px`;
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault(); $("chatForm").requestSubmit();
  }
});
$("newChatBtn").addEventListener("click", newConversation);
$("clearChatBtn").addEventListener("click", () => {
  currentMessages = []; messagesEl.innerHTML = ""; welcome.hidden = false;
  const old = conversations.find(c => c.id === currentId);
  if (old) { conversations = conversations.filter(c => c.id !== currentId); saveConversations(); }
  currentId = null; renderHistory(); toast("Conversation cleared.");
});
$("systemInfoBtn").addEventListener("click", () => {
  const gpu = "gpu" in navigator ? "WebGPU API available" : "WebGPU API unavailable";
  const memory = navigator.deviceMemory ? `${navigator.deviceMemory} GB (approx.)` : "Not reported by browser";
  toast(`${gpu} · Device memory: ${memory}`);
});
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    input.value = button.textContent; input.focus();
    input.dispatchEvent(new Event("input"));
  });
});
renderHistory();
if (conversations.length) openConversation(conversations[0].id);

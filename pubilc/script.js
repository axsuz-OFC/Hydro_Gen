// ================= DOM ELEMENTS =================
const chatBox = document.getElementById('chatBox');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const stopBtn = document.getElementById('stopBtn');
const newChatBtn = document.getElementById('newChatBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menuBtn');
const loaderScreen = document.getElementById('loaderScreen');
const systemPromptInput = document.getElementById('systemPromptInput');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const toggleThemeBtn = document.getElementById('toggleThemeBtn');
const appContainer = document.getElementById('appContainer');
const currentAILabel = document.getElementById('currentAILabel');

// Custom Confirm Elements
const customConfirm = document.getElementById('customConfirm');
const confirmMessage = document.getElementById('confirmMessage');
const confirmOkBtn = document.getElementById('confirmOkBtn');
let confirmCallback = null;

let chatHistory = [];
let currentAbortController = null;
let isGenerating = false;
let selectedModel = 'deepseek'; // Default

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', () => {
  // 1. තෝරාගත්ත AI එක බලන්න
  const savedAI = localStorage.getItem('selectedAI');
  if (savedAI) {
    selectedModel = savedAI;
  }
  
  // Label එක update කරන්න
  const modelNames = {
    'deepseek': 'DeepSeek', 'gemini': 'Google Gemini', 'chatgpt': 'ChatGPT',
    'groq': 'Groq (Llama 3)', 'openrouter': 'OpenRouter', 'mistral': 'Mistral AI'
  };
  if (currentAILabel) currentAILabel.innerText = modelNames[selectedModel] || 'DeepSeek';

  // 2. ලෝඩින් ස්ක්‍රීන් එක හංගන්න
  setTimeout(() => {
    if (loaderScreen) loaderScreen.classList.add('hide');
  }, 1500);
  
  // 3. Settings Load කරන්න
  const settings = JSON.parse(localStorage.getItem('hydroGenSettings')) || {};
  if (settings.fontSize) document.documentElement.style.setProperty('--chat-font-size', `${settings.fontSize}px`);
  if (settings.mainColor) document.documentElement.style.setProperty('--accent', settings.mainColor);

  // 4. Chat එක Load කරන්න
  loadChat();
});

// ================= UI TOGGLES =================
if (menuBtn) {
  menuBtn.addEventListener('click', () => sidebar.classList.toggle('show'));
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', () => {
    appContainer.classList.toggle('fullscreen');
    if (window.innerWidth <= 768) sidebar.classList.remove('show');
  });
}

if (toggleThemeBtn) {
  toggleThemeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
  });
}

// ================= CUSTOM CONFIRM LOGIC =================
window.showCustomConfirm = function(message, callback) {
  confirmMessage.innerText = message;
  confirmCallback = callback;
  customConfirm.style.display = 'flex';
};

window.closeConfirm = function() {
  customConfirm.style.display = 'none';
  confirmCallback = null;
};

if (confirmOkBtn) {
  confirmOkBtn.addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeConfirm();
  });
}

// ================= CHAT LOGIC =================
function saveChat() {
  localStorage.setItem('hydroGenUltimate', JSON.stringify({
    history: chatHistory,
    systemPrompt: systemPromptInput.value
  }));
}

function loadChat() {
  const saved = localStorage.getItem('hydroGenUltimate');
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed.history && parsed.history.length > 0) {
      chatHistory = parsed.history;
      systemPromptInput.value = parsed.systemPrompt || "You are HydroGen.";
      chatBox.innerHTML = '';
      chatHistory.forEach(msg => {
        if (msg.role === 'user') appendMessage('user', msg.content);
        if (msg.role === 'assistant') appendMessage('ai', msg.content);
      });
      return;
    }
  }
  appendMessage('ai', 'Welcome to HydroGen Ultimate. How can I help you?');
}

if (stopBtn) {
  stopBtn.addEventListener('click', () => {
    if (currentAbortController) currentAbortController.abort();
  });
}

async function sendMessage() {
  if (isGenerating) return;
  const text = userInput.value.trim();
  if (!text) return;

  userInput.value = '';
  appendMessage('user', text);
  
  const systemPrompt = systemPromptInput.value;

  chatHistory = [{ role: "system", content: systemPrompt }];
  const saved = JSON.parse(localStorage.getItem('hydroGenUltimate'))?.history || [];
  chatHistory = chatHistory.concat(saved.slice(-4));
  chatHistory.push({ role: "user", content: text });
  saveChat();

  isGenerating = true;
  sendBtn.style.display = 'none';
  stopBtn.style.display = 'flex';
  
  const loadingMsg = appendMessage('ai', '... thinking ...');
  currentAbortController = new AbortController();

  try {
    // 🌟 මෙතනදි අපි අපේම Server එකට (server.js) කතා කරනවා
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: selectedModel,
        messages: chatHistory,
        systemPrompt: systemPrompt
      }),
      signal: currentAbortController.signal
    });

    const data = await response.json();
    loadingMsg.remove();

    if (data.error) {
      appendMessage('ai', `Error: ${data.error}`);
    } else if (data.reply) {
      chatHistory.push({ role: "assistant", content: data.reply });
      saveChat();
      typeWriterEffect('ai', data.reply);
    } else {
      appendMessage('ai', "No response from AI.");
    }

  } catch (error) {
    loadingMsg.remove();
    if (error.name !== 'AbortError') appendMessage('ai', `Error: ${error.message}`);
  } finally {
    isGenerating = false;
    currentAbortController = null;
    stopBtn.style.display = 'none';
    sendBtn.style.display = 'flex';
  }
}

// ================= UI HELPERS =================
function typeWriterEffect(sender, fullText) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender === 'user' ? 'user-message' : 'ai-message'}`;
  msgDiv.innerHTML = `<div class="msg-icon">ΛI</div><div class="msg-content-wrapper"><div class="msg-content"></div></div>`;
  chatBox.appendChild(msgDiv);
  
  const contentDiv = msgDiv.querySelector('.msg-content');
  let i = 0;
  function type() {
    if (i < fullText.length) {
      contentDiv.innerHTML = fullText.substring(0, i + 1).replace(/\n/g, '<br>');
      chatBox.scrollTop = chatBox.scrollHeight;
      i += 5;
      setTimeout(type, 10);
    } else {
      contentDiv.innerHTML = marked.parse(fullText);
    }
  }
  type();
}

function appendMessage(sender, text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender === 'user' ? 'user-message' : 'ai-message'}`;
  const userIconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
  msgDiv.innerHTML = `<div class="msg-icon">${sender === 'user' ? userIconSvg : 'ΛI'}</div><div class="msg-content">${text.replace(/\n/g, '<br>')}</div>`;
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
sendBtn.addEventListener('click', sendMessage);

clearBtn.addEventListener('click', () => {
  showCustomConfirm("Clear entire chat?", () => {
    chatBox.innerHTML = '';
    chatHistory = [];
    localStorage.removeItem('hydroGenUltimate');
    appendMessage('ai', 'Chat cleared. How can I help you?');
  });
});
newChatBtn.addEventListener('click', () => clearBtn.click());

exportBtn.addEventListener('click', () => {
  if (chatHistory.length <= 1) return alert("No chat to export!");
  let chatText = "=== HydroGen AI Chat History ===\n\n";
  chatHistory.forEach(msg => {
    if (msg.role !== 'system') chatText += `${msg.role.toUpperCase()}: ${msg.content}\n\n`;
  });
  const blob = new Blob([chatText], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `HydroGen_Chat_${Date.now()}.txt`; a.click();
  URL.revokeObjectURL(url);
});

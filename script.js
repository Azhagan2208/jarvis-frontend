const API_URL = 'https://jarvis-backend-n4b7.onrender.com';
let currentConversationId = null;
let authToken = localStorage.getItem('token');
let currentUser = localStorage.getItem('username');

// DOM Elements
const chatContainer = document.getElementById('chatContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const voiceBtn = document.getElementById('voiceBtn');
const newChatBtn = document.getElementById('newChatBtn');
const historyList = document.getElementById('historyList');
const welcomeScreen = document.getElementById('welcomeScreen');
const voiceOverlay = document.getElementById('voiceOverlay');
const sidebar = document.querySelector('.sidebar');
const imageInput = document.getElementById('imageInput');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const imagePreview = document.getElementById('imagePreview');
const attachmentMenu = document.getElementById('attachmentMenu'); // New

// Sidebar Toggle Logic
function toggleSidebar() {
    const isActive = sidebar.classList.toggle('active');

    // Toggle ALL menu icons (both sidebar and header)
    const icons = document.querySelectorAll('.menu-btn i');
    icons.forEach(icon => {
        if (isActive) {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-xmark');
        } else {
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    });
}
// Export to window for inline onclick
window.toggleSidebar = toggleSidebar;

window.toggleAttachmentMenu = () => {
    attachmentMenu.classList.toggle('hidden');
};

window.triggerImageUpload = () => {
    imageInput.click();
};

// Close menus when clicking outside
document.addEventListener('click', (e) => {
    // Close sidebar if clicking outside on mobile
    if (window.innerWidth <= 768 && sidebar.classList.contains('active') &&
        !sidebar.contains(e.target) && !e.target.closest('.menu-btn')) {
        sidebar.classList.remove('active');
    }

    // Close attachment menu if clicking outside
    if (!attachmentMenu.classList.contains('hidden') &&
        !e.target.closest('.attachment-wrapper')) {
        attachmentMenu.classList.add('hidden');
    }
});

// Auth DOM
const authScreen = document.getElementById('authScreen');
const appScreen = document.getElementById('appScreen');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authError = document.getElementById('authError');
const logoutBtn = document.getElementById('logoutBtn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    // Configure Marked
    marked.setOptions({
        highlight: function (code, lang) {
            const language = hljs.getLanguage(lang) ? lang : 'plaintext';
            return hljs.highlight(code, { language }).value;
        },
        langPrefix: 'hljs language-'
    });
});

// (Old sidebar toggle logic removed - replaced by global handlers above)

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        console.warn("Toast container missing, creating one.");
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-circle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    // Trigger reflow 
    void toast.offsetWidth;

    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.4s forwards';
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// --- AUTH HANDLERS ---
// --- AUTH HANDLERS ---
function checkAuth() {
    if (authToken) {
        authScreen.style.display = 'none';
        appScreen.classList.remove('hidden');

        // Populate User Info (Top Nav)
        const avatarEl = document.getElementById('userAvatarTop');
        if (avatarEl) {
            avatarEl.textContent = currentUser.charAt(0).toUpperCase();
        }

        // Populate User Info (Sidebar)
        const sidebarAvatar = document.getElementById('userAvatar');
        const sidebarName = document.getElementById('userNameDisplay');
        if (sidebarAvatar) sidebarAvatar.textContent = currentUser.charAt(0).toUpperCase();
        if (sidebarName) sidebarName.textContent = currentUser;

        document.getElementById('welcomeUser').textContent = currentUser;
        loadConversations();
    } else {
        authScreen.style.display = 'flex';
        appScreen.classList.add('hidden');
    }
}

function switchAuth(type) {
    const tabs = document.querySelectorAll('.auth-tabs button');
    tabs[0].classList.toggle('active', type === 'login');
    tabs[1].classList.toggle('active', type === 'register');

    if (type === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }
    authError.textContent = '';
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch(`${API_URL}/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.detail || 'Login failed');
        }

        const data = await res.json();
        authToken = data.access_token;
        currentUser = data.username;
        localStorage.setItem('token', authToken);
        localStorage.setItem('username', currentUser);

        showToast('Successfully logged in!', 'success');
        checkAuth();
    } catch (err) {
        console.error(err);
        showToast(err.message, 'error');
        authError.textContent = err.message;
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.detail || 'Registration failed');
        }

        const data = await res.json();
        authToken = data.access_token;
        currentUser = data.username;
        localStorage.setItem('token', authToken);
        localStorage.setItem('username', currentUser);

        showToast('Account created successfully!', 'success');
        checkAuth();
    } catch (err) {
        console.error("Register Error:", err);
        showToast(err.message, 'error');
        authError.textContent = err.message;
    }
});

logoutBtn.addEventListener('click', () => {
    authToken = null;
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    showToast('Logged out successfully', 'info');
    setTimeout(() => location.reload(), 1000);
});

// --- IMAGE HANDLING ---
imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            imagePreviewContainer.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
});

function clearImage() {
    imageInput.value = '';
    imagePreview.src = '';
    imagePreviewContainer.classList.add('hidden');
}

// --- CHAT LOGIC ---
let abortController = null;
let isGenerating = false;

sendBtn.addEventListener('click', handleChatAction);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleChatAction();
});
newChatBtn.addEventListener('click', startNewChat);

function handleChatAction() {
    if (isGenerating) {
        stopGeneration();
    } else {
        sendMessage();
    }
}

function stopGeneration() {
    if (abortController) {
        abortController.abort();
        abortController = null;
        isGenerating = false;

        const loadingMsg = document.querySelector('.message.ai .fa-spin');
        if (loadingMsg) {
            loadingMsg.closest('.message').remove();
        }

        updateSendButton(false);
        showToast('Generation stopped', 'info');
    }
}

const imageBtn = document.getElementById('imageBtn');

function updateSendButton(generating) {
    if (generating) {
        sendBtn.innerHTML = '<i class="fa-solid fa-square"></i>';
        sendBtn.classList.add('stop-mode');

        // Hide other actions
        if (voiceBtn) voiceBtn.style.display = 'none';
        if (imageBtn) imageBtn.style.display = 'none';

    } else {
        sendBtn.innerHTML = '<i class="fa-regular fa-paper-plane"></i>';
        sendBtn.classList.remove('stop-mode');

        // Show other actions
        if (voiceBtn) voiceBtn.style.display = 'flex';
        if (imageBtn) imageBtn.style.display = 'flex';
    }
}

async function loadConversations() {
    try {
        const res = await fetch(`${API_URL}/conversations`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (res.status === 401) {
            logoutBtn.click();
            return;
        }
        const conversations = await res.json();
        historyList.innerHTML = '';
        conversations.forEach(conv => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.onclick = () => loadConversation(conv.id); // Click whole item

            div.innerHTML = `
                <div class="history-text">
                    <i class="fa-regular fa-message"></i> ${conv.title.substring(0, 25)}
                    ${conv.is_pinned ? '<i class="fa-solid fa-thumbtack pinned-icon" style="margin-left:5px;font-size:0.7em;"></i>' : ''}
                </div>
                <div class="history-actions">
                    <button class="history-action-btn" onclick="event.stopPropagation(); pinConversation('${conv.id}')" title="Pin">
                        <i class="fa-solid fa-thumbtack"></i>
                    </button>
                    <button class="history-action-btn" onclick="event.stopPropagation(); deleteConversation('${conv.id}')" title="Delete">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
            historyList.appendChild(div);
        });
    } catch (err) {
        console.error("Failed to load history", err);
    }
}

async function loadConversation(id) {
    currentConversationId = id;
    if (chatContainer.contains(welcomeScreen)) welcomeScreen.remove();
    chatContainer.innerHTML = '';

    try {
        const res = await fetch(`${API_URL}/conversations/${id}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await res.json();

        data.messages.forEach(msg => {
            appendMessage(msg.role, msg.content, msg.image_path, false);
        });
        scrollToBottom();
    } catch (err) {
        console.error("Failed to load conversation", err);
        showToast('Failed to load chat', 'error');
    }
}

async function pinConversation(id) {
    event.stopPropagation();
    try {
        await fetch(`${API_URL}/conversations/${id}/pin`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        loadConversations();
    } catch (err) { console.error(err); }
}

async function deleteConversation(id) {
    event.stopPropagation();
    if (!confirm("Are you sure you want to delete this chat?")) return;
    try {
        await fetch(`${API_URL}/conversations/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (currentConversationId == id) startNewChat();
        loadConversations();
        showToast('Chat deleted', 'info');
    } catch (err) { console.error(err); }
}

function startNewChat() {
    currentConversationId = null;
    chatContainer.innerHTML = '';
    chatContainer.appendChild(welcomeScreen);
    userInput.value = '';
    userInput.focus();
}

async function sendMessage() {
    const text = userInput.value.trim();
    const imageFile = imageInput.files[0];

    if (!text && !imageFile) return;

    if (chatContainer.contains(welcomeScreen)) welcomeScreen.remove();

    let visualImagePath = null;
    if (imageFile) {
        visualImagePath = URL.createObjectURL(imageFile);
    }
    appendMessage('user', text, visualImagePath);

    userInput.value = '';
    clearImage();
    scrollToBottom();

    const loadingId = appendLoadingMessage();
    scrollToBottom();

    // Start Generation Flow
    isGenerating = true;
    updateSendButton(true);
    abortController = new AbortController();

    try {
        const formData = new FormData();
        formData.append('message', text);
        if (currentConversationId) formData.append('conversation_id', currentConversationId);
        if (imageFile) formData.append('image', imageFile);

        const res = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData,
            signal: abortController.signal
        });

        if (!res.ok) throw new Error("API Error");

        const data = await res.json();

        const loadingEl = document.getElementById(loadingId);
        if (loadingEl) loadingEl.remove();

        const aiMsgDiv = createMessageDiv('model');
        chatContainer.appendChild(aiMsgDiv);
        await typeText(aiMsgDiv.querySelector('.message-content'), data.content);

        if (!currentConversationId) {
            currentConversationId = data.conversation_id;
            loadConversations();
        }
        // speak(data.content); REMOVED

    } catch (err) {
        if (err.name === 'AbortError') {
            console.log("Generation aborted by user");
        } else {
            console.error(err);
            const loadingEl = document.getElementById(loadingId);
            if (loadingEl) loadingEl.remove();
            appendMessage('model', "Sorry, I encountered an error. Please try again.");
            showToast('Failed to send message', 'error');
        }
    } finally {
        isGenerating = false;
        abortController = null;
        updateSendButton(false);
    }
}

function createMessageDiv(role) {
    const div = document.createElement('div');
    div.className = `message ${role === 'user' ? 'user' : 'ai'}`;
    let iconHtml = role === 'model' || role === 'ai' ? `<div class="ai-icon"></div>` : '';
    div.innerHTML = `${iconHtml}<div class="message-content"></div>`;
    return div;
}

function appendMessage(role, text, imagePath = null, animate = true) {
    const div = createMessageDiv(role);
    let contentHtml = '';

    if (imagePath) {
        if (imagePath.startsWith('static')) imagePath = `${API_URL}/${imagePath}`;
        contentHtml += `<img src="${imagePath}" class="message-img">`;
    }

    contentHtml += marked.parse(text || "");
    div.querySelector('.message-content').innerHTML = contentHtml;

    chatContainer.appendChild(div);
    div.querySelectorAll('pre code').forEach((block) => hljs.highlightElement(block));
    scrollToBottom();
}

function appendLoadingMessage() {
    const id = 'loading-' + Date.now();
    const div = document.createElement('div');
    div.id = id;
    div.className = 'message ai';
    div.innerHTML = `<div class="ai-icon"></div><div class="message-content"><i class="fa-solid fa-circle-notch fa-spin"></i> Thinking...</div>`;
    chatContainer.appendChild(div);
    return id;
}

function scrollToBottom() {
    chatContainer.scrollTo({ top: chatContainer.scrollHeight, behavior: 'smooth' });
}

function setInput(text) {
    userInput.value = text;
    sendMessage();
}
window.setInput = setInput;

function typeText(element, text) {
    return new Promise((resolve) => {
        let i = 0;
        function type() {
            if (i < text.length) {
                element.innerHTML = marked.parse(text.substring(0, i + 5));
                i += 5;
                scrollToBottom();
                requestAnimationFrame(type);
            } else {
                element.innerHTML = marked.parse(text);
                element.querySelectorAll('pre code').forEach((block) => hljs.highlightElement(block));
                scrollToBottom();
                resolve();
            }
        }
        type();
    });
}

// --- VOICE INPUT LOGIC ---
// --- VOICE INPUT LOGIC ---
function setupVoiceInput() {
    if (!('webkitSpeechRecognition' in window)) {
        console.warn("Speech recognition not supported");
        voiceBtn.style.display = 'none';
        return;
    }

    const recognition = new webkitSpeechRecognition();
    recognition.continuous = false; // Capture one sentence then stop, or set true if needed
    recognition.interimResults = true; // Show results while speaking
    recognition.lang = 'en-US';

    let isListening = false;
    const voiceIndicator = document.getElementById('voiceIndicator');
    const userInput = document.getElementById('userInput');

    function toggleVoiceUI(active) {
        if (active) {
            voiceBtn.innerHTML = '<i class="fa-solid fa-stop"></i>';
            voiceBtn.classList.add('recording');
            userInput.classList.add('hidden');
            voiceIndicator.classList.remove('hidden');
        } else {
            voiceBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
            voiceBtn.classList.remove('recording');
            userInput.classList.remove('hidden');
            voiceIndicator.classList.add('hidden');
            userInput.focus();
        }
    }

    voiceBtn.onclick = () => {
        if (isListening) {
            recognition.stop();
        } else {
            try {
                recognition.start();
            } catch (err) {
                console.error("Already started", err);
            }
        }
    };

    recognition.onstart = () => {
        isListening = true;
        toggleVoiceUI(true);
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        // Optional: Show live text in the input or a specific area
        // For now, we just append final result to input
        if (finalTranscript) {
            userInput.value += (userInput.value ? ' ' : '') + finalTranscript;
            // setInput(userInput.value); // Auto-send? Usually better to let user confirm.
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        if (event.error !== 'no-speech') {
            showToast('Voice error: ' + event.error, 'error');
        }
        recognition.stop();
    };

    recognition.onend = () => {
        isListening = false;
        toggleVoiceUI(false);
    };
}

// Initialize Voice
setupVoiceInput();

// API Config
const API_URL = '/api';

// State
let currentUser = null;
let currentToken = localStorage.getItem('token');
let currentView = 'login'; // 'login' or 'register'
let selectedUser = null;
let messages = [];

// DOM Elements
const authView = document.getElementById('auth-view');
const chatView = document.getElementById('chat-view');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const toggleViewBtn = document.getElementById('toggle-view');
const authSubmit = document.getElementById('auth-submit');
const authError = document.getElementById('auth-error');
const currentUsernameSpan = document.getElementById('current-username');
const usersContainer = document.getElementById('users-container');
const messagesContainer = document.getElementById('messages-container');
const msgForm = document.getElementById('msg-form');
const msgInput = document.getElementById('msg-input');
const chatWithName = document.getElementById('chat-with-name');
const activeChat = document.getElementById('active-chat');
const noChat = document.getElementById('no-chat');
const logoutBtn = document.getElementById('logout-btn');

// Initialize
function init() {
    if (currentToken) {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            currentUser = JSON.parse(storedUser);
            showChatView();
        } else {
            showAuthView();
        }
    } else {
        showAuthView();
    }
    lucide.createIcons();
}

// UI Triggers
toggleViewBtn.addEventListener('click', () => {
    currentView = currentView === 'login' ? 'register' : 'login';
    authTitle.innerText = currentView === 'login' ? 'Secure Login' : 'Create Account';
    authSubmit.innerText = currentView === 'login' ? 'Sign In' : 'Register';
    toggleViewBtn.innerText = currentView === 'login' ? "Don't have an account? Register" : 'Already have an account? Login';
});

authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    authError.innerText = '';
    authSubmit.disabled = true;
    authSubmit.innerText = 'Processing...';

    try {
        if (currentView === 'register') {
            await handleRegister(username, password);
        } else {
            await handleLogin(username, password);
        }
    } catch (err) {
        authError.innerText = err.message || 'Action failed';
    } finally {
        authSubmit.disabled = false;
        authSubmit.innerText = currentView === 'login' ? 'Sign In' : 'Register';
    }
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentToken = null;
    currentUser = null;
    showAuthView();
});

msgForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text || !selectedUser) return;

    try {
        const ciphertext = encryptMessage(text, selectedUser.public_key);
        await apiPost('/messages', { receiverId: selectedUser.id, ciphertext });
        msgInput.value = '';
        fetchMessages();
    } catch (err) {
        alert('Failed to send message');
    }
});

// Logic Functions
async function handleRegister(username, password) {
    const keyPair = await generateKeyPair();
    await apiPost('/register', { username, password, publicKey: keyPair.publicKey }, false);
    localStorage.setItem(`priv_${username}`, keyPair.privateKey);
    alert('Registration successful! Please login.');
    currentView = 'register'; // Set to register so toggleViewBtn.click() switches it to login
    toggleViewBtn.click();
}

async function handleLogin(username, password) {
    const res = await apiPost('/login', { username, password }, false);
    currentToken = res.token;
    currentUser = res.user;
    localStorage.setItem('token', currentToken);
    localStorage.setItem('user', JSON.stringify(currentUser));
    showChatView();
}

function showAuthView() {
    authView.style.display = 'block';
    chatView.style.display = 'none';
}

async function showChatView() {
    authView.style.display = 'none';
    chatView.style.display = 'flex';
    currentUsernameSpan.innerText = currentUser.username;
    await fetchUsers();
}

async function fetchUsers() {
    try {
        const users = await apiGet('/users');
        usersContainer.innerHTML = '';
        users.forEach(u => {
            const div = document.createElement('div');
            div.className = `contact-item ${selectedUser?.id === u.id ? 'active' : ''}`;
            div.innerHTML = `
                <div class="avatar">${u.username[0].toUpperCase()}</div>
                <span>${u.username}</span>
            `;
            div.onclick = () => selectUser(u);
            usersContainer.appendChild(div);
        });
    } catch (err) {
        console.error('Fetch users failed', err);
    }
}

function selectUser(user) {
    selectedUser = user;
    chatWithName.innerText = user.username;
    noChat.style.display = 'none';
    activeChat.style.display = 'flex';
    fetchUsers(); // Refresh list to show active
    fetchMessages();
}

async function fetchMessages() {
    if (!selectedUser) return;
    try {
        const rawMessages = await apiGet(`/messages/${selectedUser.id}`);
        const privateKey = localStorage.getItem(`priv_${currentUser.username}`);

        messagesContainer.innerHTML = '';
        rawMessages.forEach(msg => {
            const isSent = msg.sender_id === currentUser.id;
            const text = isSent ? '[Sent Encrypted]' : decryptMessage(msg.ciphertext, privateKey);

            const div = document.createElement('div');
            div.className = `message-bubble ${isSent ? 'sent' : 'received'}`;
            div.innerHTML = `
                ${text}
                <span class="msg-time">${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            `;
            messagesContainer.appendChild(div);
        });
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    } catch (err) {
        console.error('Fetch messages failed', err);
    }
}

// Polling for messages
setInterval(() => {
    if (selectedUser && currentView === 'chat') {
        fetchMessages();
    }
}, 3000);

// API Helpers
async function apiPost(path, data, auth = true) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) headers['Authorization'] = `Bearer ${currentToken}`;

    const res = await fetch(API_URL + path, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Server error');
    return result;
}

async function apiGet(path) {
    const res = await fetch(API_URL + path, {
        headers: { 'Authorization': `Bearer ${currentToken}` }
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Server error');
    return result;
}

// Crypto Utils
async function generateKeyPair() {
    return new Promise((resolve, reject) => {
        forge.pki.rsa.generateKeyPair({ bits: 1024, workers: -1 }, (err, keypair) => {
            if (err) return reject(err);
            resolve({
                publicKey: forge.pki.publicKeyToPem(keypair.publicKey),
                privateKey: forge.pki.privateKeyToPem(keypair.privateKey)
            });
        });
    });
}

function encryptMessage(message, publicKeyPem) {
    const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
    const encrypted = publicKey.encrypt(message, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() }
    });
    return forge.util.encode64(encrypted);
}

function decryptMessage(ciphertextBase64, privateKeyPem) {
    try {
        const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);
        const ciphertext = forge.util.decode64(ciphertextBase64);
        const decrypted = privateKey.decrypt(ciphertext, 'RSA-OAEP', {
            md: forge.md.sha256.create(),
            mgf1: { md: forge.md.sha256.create() }
        });
        return decrypted;
    } catch (err) {
        return '[Decryption Error]';
    }
}

// Init
init();

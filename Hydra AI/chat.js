const $ = id => document.getElementById(id);
const sidebar = $('sidebar'), historyList = $('history'), messages = $('messages');
const form = $('chat-form'), input = $('input'), sendButton = form.querySelector('button');
const profileButton = $('profile-button'), profileMenu = $('profile-menu'), settings = $('settings');

// ---------- Saved data (stored in this browser) ----------
function load(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
        return fallback;
    }
}

function save() {
    try {
        localStorage.setItem('hydra-chats', JSON.stringify(chats));
        localStorage.setItem('hydra-profile', JSON.stringify(profile));
    } catch {
        console.warn('Could not save: browser storage is full or blocked.');
    }
}

const chats = load('hydra-chats', []);
const profile = load('hydra-profile', { name: 'Guest', username: 'guest', picture: '' });
const waiting = new Set();   // chats still waiting for a reply
let activeChat;
let newPicture = '';

// ---------- Chats ----------
function createChat() {
    activeChat = { id: Date.now(), title: 'New chat', messages: [] };
    chats.unshift(activeChat);   // newest first
    save();
    render();
}

function deleteChat(chat) {
    if (!confirm(`Delete "${chat.title}"?`)) return;
    chats.splice(chats.indexOf(chat), 1);
    waiting.delete(chat.id);
    save();

    if (chat !== activeChat) return render();
    if (!chats.length) return createChat();   // always keep one chat open
    activeChat = chats[0];
    render();
}

function render() {
    // History list
    historyList.replaceChildren(...chats.map(chat => {
        const row = document.createElement('div');
        row.className = chat === activeChat ? 'row active' : 'row';

        const title = document.createElement('button');
        title.type = 'button';
        title.className = 'title';
        title.textContent = chat.title;
        title.onclick = () => {
            activeChat = chat;
            sidebar.classList.remove('open');
            render();
        };

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'delete';
        remove.textContent = '\u00d7';
        remove.setAttribute('aria-label', 'Delete chat: ' + chat.title);
        remove.onclick = () => deleteChat(chat);

        row.append(title, remove);
        return row;
    }));

    // Messages of the open chat
    messages.replaceChildren();
    addBubble("Hi, I'm Hydra. How can I help you today?", 'bot');
    activeChat.messages.forEach(m => addBubble(m.text, m.sender));
    if (waiting.has(activeChat.id)) addBubble('Thinking...', 'bot');
    sendButton.disabled = waiting.has(activeChat.id);
    messages.scrollTop = messages.scrollHeight;
}

function addBubble(text, sender) {
    const bubble = document.createElement('div');
    bubble.className = 'message ' + sender;
    bubble.textContent = text;
    messages.appendChild(bubble);
}

// Demo reply. Connect your real AI here later (through your own server).
async function getReply(text) {
    await new Promise(resolve => setTimeout(resolve, 800));
    return "This is a demo reply. Hydra isn't connected to an AI model yet.";
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = input.value.trim();
    const chat = activeChat;   // stays correct even if the user switches chats
    if (!text || waiting.has(chat.id)) return;

    if (!chat.messages.length) chat.title = text.slice(0, 40);
    chat.messages.push({ sender: 'user', text });
    input.value = '';
    waiting.add(chat.id);
    save();
    render();

    let reply;
    try {
        reply = await getReply(text);
    } catch {
        reply = 'Something went wrong. Please try again.';
    }
    chat.messages.push({ sender: 'bot', text: reply });
    waiting.delete(chat.id);
    save();
    render();
});

// Enter sends, Shift + Enter adds a new line
input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
    }
});

$('new-chat').onclick = () => {
    createChat();
    sidebar.classList.remove('open');
    input.focus();
};

// ---------- Profile ----------
function showAvatar(element, picture) {
    element.style.backgroundImage = picture ? `url("${picture}")` : '';
    element.textContent = picture ? '' : profile.name.charAt(0).toUpperCase();
}

function showProfile() {
    $('profile-name').textContent = profile.name;
    $('profile-username').textContent = '@' + profile.username;
    showAvatar($('avatar'), profile.picture);
}

function toggleMenu(open) {
    profileMenu.hidden = !open;
    profileButton.setAttribute('aria-expanded', open);
}

profileButton.onclick = () => toggleMenu(profileMenu.hidden);

// Close the menu and the mobile sidebar when clicking outside them
document.addEventListener('click', event => {
    if (!event.target.closest('.profile')) toggleMenu(false);
    if (event.target.closest('#messages, #chat-form')) sidebar.classList.remove('open');
});

$('menu-button').onclick = () => sidebar.classList.toggle('open');

$('open-settings').onclick = () => {
    toggleMenu(false);
    $('name').value = profile.name;
    $('username').value = profile.username;
    $('picture').value = '';
    newPicture = profile.picture;
    showAvatar($('preview'), newPicture);
    settings.showModal();
};

// Shrink the chosen picture so it fits in browser storage
$('picture').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
        const image = await createImageBitmap(file);
        const size = Math.min(image.width, image.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        canvas.getContext('2d').drawImage(image,
            (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 128, 128);
        newPicture = canvas.toDataURL('image/jpeg', 0.85);
        showAvatar($('preview'), newPicture);
    } catch {
        alert('That file could not be read as an image.');
    }
};

$('cancel').onclick = () => settings.close();

$('settings-form').onsubmit = event => {
    event.preventDefault();
    profile.name = $('name').value.trim() || profile.name;
    profile.username = $('username').value;
    profile.picture = newPicture;
    save();
    showProfile();
    settings.close();
};

// ---------- Start ----------
showProfile();
if (chats.length) {
    activeChat = chats[0];
    render();
} else {
    createChat();
}

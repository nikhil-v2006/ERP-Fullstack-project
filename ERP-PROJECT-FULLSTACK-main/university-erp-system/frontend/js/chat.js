(function() {
  const socket = io('http://localhost:5000'); // Assuming backend port 5000

  // Create chat UI container
  const chatWidget = document.createElement('div');
  chatWidget.id = 'erp-chat-widget';
  
  chatWidget.innerHTML = `
    <div class="chat-button" id="chat-toggle-btn">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
      </svg>
    </div>
    <div class="chat-window" id="chat-window" style="display: none;">
      <div class="chat-header">
        <div class="chat-title">
          <span class="status-indicator"></span> Stanford Live Chat
        </div>
        <button id="chat-close-btn">&times;</button>
      </div>
      <div class="chat-messages" id="chat-messages">
        <div class="message incoming">
          <div class="message-content">Welcome to Stanford ERP! Any questions?</div>
        </div>
      </div>
      <div class="chat-input-area">
        <input type="text" id="chat-input" placeholder="Type your message..." />
        <button id="chat-send-btn">Send</button>
      </div>
    </div>
  `;
  document.body.appendChild(chatWidget);

  const toggleBtn = document.getElementById('chat-toggle-btn');
  const closeBtn = document.getElementById('chat-close-btn');
  const chatWindow = document.getElementById('chat-window');
  const sendBtn = document.getElementById('chat-send-btn');
  const chatInput = document.getElementById('chat-input');
  const messagesContainer = document.getElementById('chat-messages');

  toggleBtn.addEventListener('click', () => {
    chatWindow.style.display = chatWindow.style.display === 'none' ? 'flex' : 'none';
  });

  closeBtn.addEventListener('click', () => {
    chatWindow.style.display = 'none';
  });

  const appendMessage = (text, type = 'incoming') => {
    const msgEl = document.createElement('div');
    msgEl.className = `message ${type}`;
    msgEl.innerHTML = `<div class="message-content">${text}</div>`;
    messagesContainer.appendChild(msgEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  };

  const sendMessage = () => {
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage(text, 'outgoing');
    socket.emit('chatMessage', text);
    chatInput.value = '';
  };

  sendBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  socket.on('chatMessage', (msg) => {
    appendMessage(msg, 'incoming');
  });

})();

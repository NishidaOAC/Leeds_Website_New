import { API_BASE_URL } from '/assets/js/apiConfig.js';

let userInfo = {
  name: '',
  email: '',
  phone: '',
  collected: false,
};

document.addEventListener('DOMContentLoaded', () => {
  initChat();
  document.getElementById('send-message-btn').addEventListener('click', sendMessage);
});

window.toggleChat = function() {
  const chatBox = document.getElementById('chat-box');
  chatBox.style.display = (chatBox.style.display === 'block') ? 'none' : 'block';
}

window.sendMessage = function() {
    const input = document.getElementById('chatTextInput');
    const message = input.value.trim();
    if (!message) return;

    appendMessage('to', message);

    if (!userInfo.collected) {
        handleUserInfoCollection(message);
    } else {
        sendToBot(message);
    }

    input.value = '';
};

// Initialize the chat
function initChat() {
  const chatMessages = document.getElementById('chat-messages');
  console.log(chatMessages);
  
  chatMessages.innerHTML = `<div class="message from">Welcome! What's your name?</div>`;
  userInfo = { name: '', email: '', phone: '', collected: false };
}

// Append a message to the chat window
function appendMessage(sender, text) {
  const chatMessages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `message ${sender}`;
  div.innerText = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Handle the progressive user info collection
function handleUserInfoCollection(message) {
  if (!userInfo.name) {
    userInfo.name = message;
    appendMessage('from', `Hi ${userInfo.name}, can you share your email?`);
  } else if (!userInfo.email) {
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(message)) {
      appendMessage('from', `Please enter a valid email.`);
    } else {
      userInfo.email = message;
      appendMessage('from', `Thanks! Now, what's your phone number?`);
    }
  } else if (!userInfo.phone) {
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(message)) {
      appendMessage('from', `Please enter a valid 10-digit phone number.`);
    } else {
      userInfo.phone = message;
      userInfo.collected = true;

      // Submit user info to backend
      fetch(`${API_BASE_URL}/leeds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userInfo)
      });

      appendMessage('from', `Great! How can I help you today?`);
      showDefaultQuestions();
    }
  }
}

// Send message to backend chatbot API
function sendToBot(message) {
  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  })
    .then(res => res.json())
    .then(data => {
      console.log(data);
      
      appendMessage('from', data.reply || 'Sorry, I didn’t understand that.');
    })
    .catch(err => {
      console.error('Chatbot error:', err);
      appendMessage('from', 'There was an error. Please try again later.');
    });
}

// Load and display default questions as buttons
function showDefaultQuestions() {
  const container = document.getElementById('default-questions');
  container.innerHTML = '';

  fetch(`${API_BASE_URL}/chatbot`)
    .then(res => res.json())
    .then(questions => {
      questions.forEach(q => {
        console.log(q);
        
        const btn = document.createElement('button');
        btn.textContent = q.question;
        btn.className = 'question-btn';
        btn.onclick = () => {
          appendMessage('to', q.question);
          appendMessage('from', q.answer || 'Let me get back to you on that!');
        };
        container.appendChild(btn);
      });
    })
    .catch(err => {
      console.error('Error loading questions:', err);
      appendMessage('from', 'Sorry, default questions could not be loaded.');
    });
}

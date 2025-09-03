fetch('chatbot.html')
    .then(response => response.text())
    .then(data => {
    document.getElementById('chatbot-container').innerHTML = data;
    })
    .catch(error => console.error('Error loading chatbot:', error));
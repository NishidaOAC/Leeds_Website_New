window.addEventListener('load', function () {
  fetch('popup.html')
    .then(response => response.text())
    .then(html => {
      document.getElementById('popup-container').innerHTML = html;

      // Show the modal after inserting
      document.getElementById('mroModal').style.display = 'block';
    });

  // Expose closeModal globally so popup.html can call it
  window.closeModal = function () {
    document.getElementById('mroModal').style.display = 'none';
  };
});

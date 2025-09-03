import { API_BASE_URL } from '/assets/js/apiConfig.js';

window.onload = function () {
  const ribbonWrapper = document.getElementById('ribbon-wrapper');
  const cutBtn = document.getElementById('cut-ribbon-btn');

  if (!ribbonWrapper || !cutBtn) {
    console.error('Required ribbon elements not found in DOM.');
    return;
  }

  async function fetchRibbonStatus() {
    try {
      const response = await fetch(`${API_BASE_URL}/ribbon-status`);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      console.log(data);
      return data[0].status; // make sure this key matches your backend response
    } catch (err) {
      console.error('Error fetching ribbon status:', err);
      return true; // default show ribbon if error
    }
  }

  async function updateRibbonStatus(show) {
    try {
      await fetch(`${API_BASE_URL}/ribbon-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showRibbon: show }),
      });
    } catch (err) {
      console.error('Error updating ribbon status:', err);
    }
  }

  async function initRibbon() {
    console.log("hiiiiii");
    
    const showRibbon = await fetchRibbonStatus();
    console.log(showRibbon);
    
    ribbonWrapper.style.display = !showRibbon ? 'block' : 'none';
  }

  cutBtn.addEventListener('click', () => {
    ribbonWrapper.style.display = 'none';
    updateRibbonStatus(false);
  });

  initRibbon();
};

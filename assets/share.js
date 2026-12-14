const button = document.querySelector('[data-share]');
const status = document.querySelector('[role=status]');
if (button && navigator.clipboard?.writeText) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]').href);
      status.textContent = 'Game link copied.';
    } catch { status.textContent = 'Copy the address from your browser to share this game.'; }
  });
}

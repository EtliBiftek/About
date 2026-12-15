const dialog = document.querySelector('dialog');
const panels = dialog.querySelectorAll(':scope > section, #dynamicPanels > section');

for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => {
    for (const panel of panels) panel.hidden = panel.id !== button.dataset.panel;
    dialog.setAttribute('aria-label', button.textContent);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
}

dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});

const email = document.getElementById('email');
email.addEventListener('click', async event => {
  if (!navigator.clipboard) return;
  event.preventDefault();
  try {
    await navigator.clipboard.writeText(email.title);
    email.textContent = 'Kopyalandı';
    setTimeout(() => { email.textContent = 'E-posta'; }, 1600);
  } catch {
    location.href = email.href;
  }
});

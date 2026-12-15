const dialog = document.querySelector('dialog');
const panels = dialog.querySelectorAll(':scope > section, #dynamicPanels > section');

for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => {
    for (const panel of panels) panel.hidden = panel.id !== button.dataset.panel;
    dialog.setAttribute('aria-label', button.textContent);
    dialog.showModal();
    dialog.scrollTop = 0;
    if (button.dataset.document) {
      dialog.querySelectorAll(".document-block")[button.dataset.document].scrollIntoView({block:"start",behavior:"instant"});
    }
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

let audio;
function keySound() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * .075), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate;
    samples[i] = (.11 * Math.sin(2700*t) + .13 * (Math.random()-.5)) * Math.exp(-95*t);
    if (t > .038) samples[i] += .035 * Math.sin(5300*t) * Math.exp(-130*(t-.038));
  }
  const click = audio.createBufferSource();
  click.buffer = buffer;
  click.connect(audio.destination);
  click.start();
}
for (const link of document.querySelectorAll('.keys a')) {
  link.addEventListener('click', keySound);
}
for (const button of document.querySelectorAll('#hardware .parts button')) {
  button.onclick = () => {
    for (const item of button.parentElement.children) item.setAttribute('aria-pressed',String(item===button));
  };
}

const overlay=document.getElementById('overlay'),backdrop=document.getElementById('backdrop'),frame=document.getElementById('frame'),dynamicPanels=document.getElementById('dynamicPanels'),panel=document.getElementById('reactionPanel'),ataturkPanel=document.getElementById('ataturkPanel'),cs2Panel=document.getElementById('cs2Panel'),pcPanel=document.getElementById('pcPanel');
const closeBtn = document.getElementById('closeBtn');
const page = document.querySelectorAll('body > header, body > main');
let panelTrigger;
let hideTimer;

function hidePanels(){
  panel.classList.remove('show');
  ataturkPanel.classList.remove('show');
  cs2Panel.classList.remove('show');
  pcPanel.classList.remove('show');
  dynamicPanels.style.display='none';
  frame.style.display='none';
  frame.src='';
}
function showNativePanel(id){
  clearTimeout(hideTimer);
  panelTrigger = document.activeElement;
  hidePanels();
  const el=document.getElementById(id);
  if(el){
    if(el.parentElement===dynamicPanels)dynamicPanels.style.display='block';
    el.classList.add('show');
    el.scrollTop=0;
    overlay.setAttribute('aria-label', el.querySelector('h2').textContent);
  }
  overlay.style.overflow='hidden';
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden','false');
  backdrop.classList.add('open');
  document.body.classList.add('panel-open');
  document.body.style.overflow='hidden';
  overlay.inert = false;
  page.forEach(element => { element.inert = true; });
  closeBtn.focus();
}
function closeOverlay(){
  if (!overlay.classList.contains('open')) return;
  overlay.classList.remove('open');
  page.forEach(element => { element.inert = false; });
  panelTrigger?.focus();
  overlay.inert = true;
  overlay.setAttribute('aria-hidden','true');
  backdrop.classList.remove('open');
  document.body.classList.remove('panel-open');
  document.body.style.overflow='';
  hideTimer = setTimeout(hidePanels,180);
}
document.querySelectorAll('.native-open').forEach(el=>el.addEventListener('click',()=>showNativePanel(el.dataset.panel)));
const ataturkLink=document.getElementById('ataturkLink');
ataturkLink.onclick=e=>{e.preventDefault();showNativePanel('ataturkPanel')};
closeBtn.onclick=closeOverlay;
backdrop.onclick=closeOverlay;
addEventListener('keydown',e=>{if(e.key==='Escape')closeOverlay()});

const reactionLink=document.getElementById('reactionLink'),area=document.getElementById('reactionArea'),start=document.getElementById('reactionStart'),stats=document.getElementById('reactionStats');let round=0,times=[],readyAt=0,timer=null,state='idle';reactionLink.onclick=e=>{e.preventDefault();showNativePanel('reactionPanel')};function nextRound(){state='wait';area.className='reaction-area wait';area.textContent='Bekle...';timer=setTimeout(()=>{state='ready';readyAt=performance.now();area.className='reaction-area ready';area.textContent='ŞİMDİ!'},900+Math.random()*1800)}start.onclick=()=>{clearTimeout(timer);round=0;times=[];stats.textContent='0 / 5 · —';nextRound();area.focus()};area.onclick=()=>{if(state==='wait'){clearTimeout(timer);area.textContent='Çok erken! Yeniden bekle...';timer=setTimeout(nextRound,700);return}if(state!=='ready')return;times.push(Math.round(performance.now()-readyAt));round++;const avg=Math.round(times.reduce((a,b)=>a+b,0)/times.length);stats.textContent=`${round} / 5 · ${avg} ms`;state='idle';area.className='reaction-area';if(round>=5){area.textContent='Ortalama: '+avg+' ms'}else{area.textContent='Tur '+round+'/5';timer=setTimeout(nextRound,700)}};
const email=document.getElementById('emailPill'),toast=document.getElementById('toast');email.onclick=e=>{e.preventDefault();navigator.clipboard?.writeText('official.pifo@gmail.com');toast.textContent='Kopyalandı';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1400)};

const copyCrosshairInline=document.getElementById('copyCrosshairInline');
if(copyCrosshairInline){
  copyCrosshairInline.onclick=async()=>{
    const code=document.getElementById('crosshairCodeInline').textContent.trim();
    try{await navigator.clipboard.writeText(code);copyCrosshairInline.textContent='Kopyalandı';setTimeout(()=>copyCrosshairInline.textContent='Kodu kopyala',1400)}
    catch(_){copyCrosshairInline.textContent='Kopyalanamadı'}
  };
}

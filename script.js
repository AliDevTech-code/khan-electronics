'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
const whatsapp = msg => 'https://wa.me/923063159899?text=' + encodeURIComponent(msg);
const grid = $('#product-grid');
const products = $$('.product', grid);
const productById = new Map(products.map(p=>[p.dataset.id,p]));
const query = $('#searchbox'), sort = $('#sort'), count = $('#count'), empty = $('#empty');
const chips = $$('.chip');
let category = 'All';
const normalize = text => String(text).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').trim();
const discount = p => Number($('.discount',p).textContent.replace(/\D/g,''));
function renderProducts() {
  const tokens = normalize(query.value).split(/\s+/).filter(Boolean);
  const items = [...products];
  const order = sort.value;
  if (order === 'low') items.sort((a,b)=>Number(a.dataset.price)-Number(b.dataset.price));
  if (order === 'high') items.sort((a,b)=>Number(b.dataset.price)-Number(a.dataset.price));
  if (order === 'discount') items.sort((a,b)=>discount(b)-discount(a));
  if (order === 'name') items.sort((a,b)=>a.dataset.title.localeCompare(b.dataset.title));
  let shown = 0;
  for (const product of items) {
    const matchesCategory = category === 'All' || (category === 'winter' ? product.dataset.sale === 'true' : product.dataset.category === category);
    product.hidden = !matchesCategory || !tokens.every(t=>normalize(product.dataset.search).includes(t));
    if (!product.hidden) shown++;
    grid.append(product);
  }
  chips.forEach(chip => {
    const active = chip.dataset.filter === category;
    chip.setAttribute('aria-pressed',String(active));
    chip.classList.toggle('active',active);
  });
  count.textContent = shown + (shown === 1 ? ' product' : ' products');
  empty.hidden = shown !== 0;
}
$$('[data-filter]').forEach(control=>control.addEventListener('click',()=> {
  category=control.dataset.filter;
  if (!control.matches('button')) query.value='';
  renderProducts();
  if (control.matches('a')) {
    requestAnimationFrame(()=> {
      const current = chips.find(chip=>chip.dataset.filter===category);
      if (current && current.parentElement.scrollWidth > current.parentElement.clientWidth) {
        current.parentElement.scrollLeft = Math.max(0,current.offsetLeft-current.parentElement.offsetLeft-30);
      }
    });
  }
}));
query.addEventListener('input',renderProducts);
sort.addEventListener('change',renderProducts);
$('#reset').addEventListener('click',()=>{category='All'; query.value=''; sort.value='featured';renderProducts();query.focus();});
renderProducts();

const menu = $('#mobile-menu'), menuToggle=$('.menu-toggle');
function menuOpen(open, restore=true) {
  menu.hidden=!open;
  menuToggle.setAttribute('aria-expanded',String(open));
  menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu');
  document.body.style.overflow=open?'hidden':'';
  if (open) $('[data-menu-close].icon-button',menu).focus();
  else if (restore) menuToggle.focus();
}
menuToggle.addEventListener('click',()=>menuOpen(menu.hidden));
$$('[data-menu-close]',menu).forEach(button=>button.addEventListener('click',()=>menuOpen(false)));
$$('nav a',menu).forEach(a=>a.addEventListener('click',()=>menuOpen(false,false)));
document.addEventListener('keydown',e=>{
  if(menu.hidden)return;
  if(e.key==='Escape'){e.preventDefault();menuOpen(false);}
  if(e.key==='Tab'){
    const focusables=$$('button, a[href]',menu);
    if(e.shiftKey && document.activeElement===focusables[0]){e.preventDefault();focusables.at(-1).focus();}
    else if(!e.shiftKey && document.activeElement===focusables.at(-1)){e.preventDefault();focusables[0].focus();}
  }
});
window.addEventListener('resize',()=>{if(innerWidth>900&&!menu.hidden)menuOpen(false,false);});
const dialog = $('#inquiry-dialog'), selected = new Set();
const storageKey='khan-electronics-inquiry-v1';
try {
  const saved = JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(saved))saved.filter(id=>productById.has(id)).forEach(id=>selected.add(id));
} catch {}
const toast = $('#toast');
let toastTimer;
function notify(msg) {
  clearTimeout(toastTimer);
  toast.textContent=msg;
  toast.hidden=false;
  toastTimer=setTimeout(()=>toast.hidden=true,2500);
}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify([...selected]));}catch{}
}
function updateList(){
  $('.cart-count').textContent=String(selected.size);
  $('.list-toggle').setAttribute('aria-label','Open inquiry list ('+selected.size+' products)');
  for (const product of products) {
    const button=$('.save',product);
    const saved=selected.has(product.dataset.id);
    button.setAttribute('aria-pressed',String(saved));
    button.setAttribute('aria-label',(saved?'Remove ':'Add ')+product.dataset.title+(saved?' from':' to')+' inquiry list');
    button.title=button.getAttribute('aria-label');
    $('use',button).setAttribute('href',saved?'#i-check':'#i-plus');
  }
  const container=$('#inquiry-items'), send=$('#inquiry-send');
  container.replaceChildren();
  if(!selected.size){
    const text=document.createElement('p');
    text.textContent='Your inquiry list is empty. Use the + button on any product to add it here.';
    text.className='catalog-notice';container.append(text);
    send.setAttribute('aria-disabled','true');send.removeAttribute('href');send.tabIndex=-1;
    return;
  }
  const names=[];
  for(const id of selected){
    const product=productById.get(id);
    if(!product)continue;
    names.push(product.dataset.title);
    const row=document.createElement('div');row.className='inquiry-item';
    const img=document.createElement('img');img.src=$('img',product).getAttribute('src');img.alt='';img.width=64;img.height=64;
    const info=document.createElement('div');const title=document.createElement('h3');title.textContent=product.dataset.title;
    const note=document.createElement('small');note.textContent='Confirm current price and stock';
    info.append(title,note);
    const remove=document.createElement('button');remove.type='button';remove.className='remove';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+product.dataset.title);
    remove.addEventListener('click',()=>{selected.delete(id);save();updateList();});
    row.append(img,info,remove);container.append(row);
  }
  send.href=whatsapp('Assalam o Alaikum Khan Electronics! Mujhe in products ke current models, prices, stock aur delivery details chahiye:\n'+names.map(x=>'• '+x).join('\n'));
  send.removeAttribute('aria-disabled');send.removeAttribute('tabindex');
}
products.forEach(product=>$('.save',product).addEventListener('click',()=>{
  const id=product.dataset.id;
  if(selected.has(id)){selected.delete(id);notify('Removed from your inquiry list');}
  else {selected.add(id);notify(product.dataset.title+' added to inquiry list');}
  save();updateList();
}));
function openDialog(){if(!dialog.open){dialog.showModal();document.body.style.overflow='hidden';}}
function closeDialog(){if(dialog.open)dialog.close();}
$('.list-toggle').addEventListener('click',openDialog);
$('#close-inquiry').addEventListener('click',closeDialog);
$('#continue-shopping').addEventListener('click',closeDialog);
dialog.addEventListener('close',()=>{document.body.style.overflow='';$('.list-toggle').focus();});
dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeDialog();}});
updateList();
$('#year').textContent=String(new Date().getFullYear());

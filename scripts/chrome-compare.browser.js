/* Browser helper for checking the new menu and footer on pages of the old theme (not part of any build).
   Paste-free use from a browser console or an automation tool on www.1laser.com:
     (0, eval)(await fetch("https://raw.githubusercontent.com/Yonge6/onelaser-store/<commit>/scripts/chrome-compare.browser.js").then((r) => r.text()))
   then, on one of the redesign's own pages:  window.name = JSON.stringify(await __t.states())
   and on a page of the old theme:            const ref = JSON.parse(window.name), now = await __t.states()
                                              Object.keys(ref).map((k) => [k, __t.diff(ref[k], now[k] || {})])
   states() opens every menu, the search and the language list (the drawer on a phone) and records what the browser
   computed for every element; diff() lists the properties that differ. Nothing should differ except the two places
   themselves. inject(commit) puts the menu into an old page that does not have it yet (trial before changing the layout). */
(() => {
const PROPS=['display','position','top','left','right','bottom','float','margin-top','margin-right','margin-bottom','margin-left','padding-top','padding-right','padding-bottom','padding-left','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-bottom-style','border-top-color','border-bottom-color','border-left-color','border-top-left-radius','border-bottom-right-radius','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-transform','text-decoration-line','text-align','text-indent','color','background-color','background-image','opacity','visibility','flex-direction','flex-wrap','flex-grow','flex-shrink','flex-basis','grid-template-columns','column-gap','row-gap','justify-content','align-items','align-self','width','height','min-width','min-height','max-width','max-height','overflow-x','overflow-y','z-index','box-sizing','white-space','list-style-type','cursor','transform','box-shadow','outline-style','vertical-align','word-break','overflow-wrap','text-overflow','pointer-events','fill','stroke','stroke-width','object-fit','object-position','content','appearance','word-spacing','text-shadow','filter','backdrop-filter','-webkit-font-smoothing','aspect-ratio'];
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
const snap=(root)=>{const out={}; const walk=(el,path)=>{ if(/countdown/.test(path)) return; const cs=getComputedStyle(el); const o={}; for(const p of PROPS) o[p]=cs.getPropertyValue(p); for(const ps of ['::before','::after']){ const c=getComputedStyle(el,ps); if(c.content && c.content!=='none'){ for(const p of PROPS) o[ps+p]=c.getPropertyValue(p);} } out[path]=o; let i=0; for(const ch of el.children){ walk(ch, path+'/'+ch.tagName.toLowerCase()+'['+(i++)+']'+(typeof ch.className==='string'&&ch.className?'.'+ch.className.trim().split(/\s+/).join('.'):'')); } }; if(root) walk(root, root.id); return out;};
const diff=(ref,now)=>{ const byProp={}; let missing=0, extra=0, same=0; for(const k of Object.keys(ref)){ const a=ref[k], b=now[k]; if(!b){missing++; continue;} let d=false; for(const p of Object.keys(a)){ if(a[p]!==b[p]){ d=true; (byProp[p]=byProp[p]||[]).push([k.split('/').slice(-2).join('/'), a[p], b[p]]); } } if(!d) same++; } for(const k of Object.keys(now)) if(!ref[k]) extra++; const top=Object.entries(byProp).sort((x,y)=>y[1].length-x[1].length).slice(0,12).map(([p,v])=>p+' x'+v.length+' e.g. '+v.slice(0,2).map(e=>e.map(s=>String(s).slice(0,70)).join(' | ')).join(' ;; ')); return {n:Object.keys(ref).length, same, missing, extra, props:top}; };
const H=()=>document.getElementById('os26-header'), F=()=>document.getElementById('os26-footer');
const hover=(el)=>{ el.dispatchEvent(new MouseEvent('mouseover',{bubbles:true})); };
const leave=()=>{ const h=document.querySelector('.site-header'); h.dispatchEvent(new MouseEvent('mouseout',{bubbles:true,relatedTarget:document.body})); };
async function states(){
  const out={}; window.scrollTo(0,0); await wait(300);
  out.closed=snap(H()); out.footer=snap(F());
  if (innerWidth>1000) {
    const items=[...document.querySelectorAll('.site-nav a.has-menu')];
    for(const a of items){ hover(a); await wait(700); out['mega:'+a.textContent.trim()]=snap(H()); leave(); await wait(300); }
    const btn=(re)=>[...document.querySelectorAll('.site-actions button, .site-actions a')].find(b=>re.test(b.getAttribute('aria-label')||''));
    const s=btn(/search/i); if(s){ s.click(); await wait(600); out.search=snap(H()); const x=[...document.querySelectorAll('#os26-header button')].find(b=>/close/i.test(b.getAttribute('aria-label')||'') && b.offsetParent && !b.closest('.promo-bar')); (x||s).click(); await wait(300); }
    const l=document.querySelector('.lang-menu button'); if(l){ l.click(); await wait(500); out.lang=snap(H()); l.click(); await wait(200); }
  } else {
    const m=[...document.querySelectorAll('#os26-header button')].find(b=>/menu/i.test(b.getAttribute('aria-label')||'')); if(m){ m.click(); await wait(600); document.querySelectorAll('#os26-header .mobile-nav details').forEach(d=>d.open=true); await wait(300); out.drawer=snap(H()); const x=[...document.querySelectorAll('#os26-header button')].find(b=>/close/i.test(b.getAttribute('aria-label')||'') && b.offsetParent && !b.closest('.promo-bar')); x&&x.click(); await wait(300); }
  }
  return out;
}
async function inject(sha){
  const html=await fetch('/collections/laser-accessories?view=os26').then(r=>r.text()); const doc=new DOMParser().parseFromString(html,'text/html');
  const data=[...doc.scripts].find(s=>s.textContent.includes('window.__OS26__ =')).textContent;
  const base=[...doc.querySelectorAll('link')].map(l=>l.getAttribute('href')||'').find(h=>h.includes('os26-style.css')).split('os26-style.css')[0];
  const app=[...doc.scripts].map(s=>s.getAttribute('src')||'').find(s=>s.includes('os26-app.js'));
  window.__errs=[]; window.addEventListener('error',e=>window.__errs.push(String(e.message).slice(0,160)));
  document.querySelectorAll('.shopify-section-group-header-group, .shopify-section-group-footer-group').forEach(e=>e.remove());
  const main=document.getElementById('MainContent');
  main.insertAdjacentHTML('beforebegin','<div id="os26-header">'+doc.getElementById('os26-header').innerHTML+'</div><a id="cart-icon-bubble" href="/cart" style="display:none!important"></a>');
  main.insertAdjacentHTML('afterend','<div id="os26-footer">'+doc.getElementById('os26-footer').innerHTML+'</div><div id="os26-layer"></div>');
  const css=(await fetch('https://raw.githubusercontent.com/Yonge6/onelaser-store/'+sha+'/shopify-theme/assets/os26-chrome.css').then(r=>r.text())).replaceAll('url(./','url('+base);
  const st=document.createElement('style'); st.textContent=css; document.head.append(st);
  const fonts=[...doc.querySelectorAll('style')].filter(s=>/@font-face[^}]*Poppins/.test(s.textContent)); // named by snippets/os26-fonts.liquid, not by the stylesheet
  if(!fonts.length) throw Error('no Poppins in the page (snippets/os26-fonts.liquid)');
  fonts.forEach(s=>document.head.append(document.importNode(s,true)));
  await Promise.all([400,500,600,700].map(n=>document.fonts.load(n+' 16px Poppins')));
  (0,eval)(data); window.__OS26__.page=''; delete window.__OS26__.collection; window.__OS26__.view=''; document.documentElement.classList.remove('os26-on');
  await new Promise((res,rej)=>{const s=document.createElement('script'); s.type='module'; s.src=app; s.onload=res; s.onerror=rej; document.head.append(s);});
  for(let i=0;i<100&&!document.documentElement.classList.contains('os26-on');i++) await wait(100); // the page script comes in parts: it says so itself when it has drawn (src/shopify/entry.jsx)
  if(!document.documentElement.classList.contains('os26-on')) throw Error('the page script did not start');
  await wait(1500);
}
window.__t={snap,diff,states,inject,wait};
})();

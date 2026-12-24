'use strict';
// Die Platzhalter füllt patcher/website_versionen.py beim Ausliefern
const patches={
 1:{version:'{{V1}}',game:'1.0.1',release:'{{R1}}',fr:{url:'/patcher/{{P1FR}}',size:'{{S1FR}}'},en:{url:'/patcher/{{P1EN}}',size:'{{S1EN}}'}},
 2:{version:'{{V2}}',game:'2.1.1.1',release:'{{R2}}',fr:{url:'/patcher/{{P2FR}}',size:'{{S2FR}}'},en:{url:'/patcher/{{P2EN}}',size:'{{S2EN}}'}}
};
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const menu=$('#menu'),toggle=$('#menuknopf');
function navigation(on){
 menu.classList.toggle('open',on);
 toggle.setAttribute('aria-expanded',String(on));
 toggle.setAttribute('aria-label',on?'Menü schließen':'Menü öffnen');
}
toggle.onclick=()=>navigation(!menu.classList.contains('open'));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))navigation(false)});
const chooser=$('#wahl'),photo=$('#bild');
function update(){
 const p=patches[$('[name="linie"]:checked').value],b=$('[name="basis"]:checked').value;
 $('#englisch').textContent='Unbound EN '+p.game;
 $('#info').textContent=p.version+' für '+(b==='fr'?'FireRed (USA) Rev 0':'Unbound EN '+p.game)+' · '+p[b].size+' MB';
 $('#bps').href=p[b].url;
 $('#bps').download='pokemon_unbound_de_'+p.version+'_von_'+(b==='fr'?'firered_usa':'unbound_en')+'.bps';
 $('#bps span').textContent='BPS herunterladen';
 $('#sums').href=p.release;
}
chooser.onchange=update;
for (let link of all('#download,[data-open]')){
 link.onclick=event=>{
 if(!chooser.showModal)return;
 event.preventDefault();
 $('[name=linie][value="'+(link.dataset.open||'2')+'"]').checked=true;
 update();chooser.showModal();
 }
}
for(let modal of [chooser,photo]){
 modal.querySelector('.x').onclick=()=>modal.close();
 modal.onclick=e=>{
 const b=modal.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
 };
}
const tabs=all('.reiter button'),titles=all('.titelbilder a');
let shots,slides,pictures;
const step=()=>slides[1].offsetLeft-slides[0].offsetLeft;
let index=0;
function count(){
 const n=Math.round(shots.scrollLeft/step());
 const max=1+Math.round((shots.scrollWidth-shots.clientWidth)/step());
 $('#counter').textContent=String(n+1).padStart(2,'0')+' / '+String(max).padStart(2,'0');
}
function openPicture(i){
 index=(i+pictures.length)%pictures.length;
 const el=pictures[index],img=photo.querySelector('img');
 img.src=el.href;img.alt=el.querySelector('img').alt;
 photo.querySelector('strong').textContent=el.dataset.label||el.innerText;
 if(!photo.open)photo.showModal();
}
for(const group of [...all('.shots').map(p=>[...p.children]),titles])group.forEach((s,i)=>s.onclick=e=>{
 if(!photo.showModal)return;
 e.preventDefault();pictures=group;openPicture(i)
});
function advance(by){
 if(photo.open)return openPicture(index+by);
 const n=Math.round(shots.scrollLeft/step()),max=Math.round((shots.scrollWidth-shots.clientWidth)/step());
 shots.scrollTo({left:step()*((n+by+max+1)%(max+1)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
for(let button of all('[data-step]'))button.onclick=()=>advance(Number(button.dataset.step));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')navigation(false);
 if(photo.open&&['ArrowRight','ArrowLeft'].includes(e.key))advance(e.key==='ArrowRight'?1:-1)
});
function showTab(tab,focus){
 for(const t of tabs){
  const on=t===tab;
  t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
  document.getElementById(t.getAttribute('aria-controls')).hidden=!on;
 }
 shots=document.getElementById(tab.getAttribute('aria-controls'));
 slides=[...shots.children];shots.scrollLeft=0;count();
 if(focus)tab.focus();
}
tabs.forEach((tab,i)=>{
 tab.onclick=()=>showTab(tab);
 tab.onkeydown=e=>{
  const by={ArrowRight:1,ArrowLeft:-1}[e.key];
  if(by)showTab(tabs[(i+by+tabs.length)%tabs.length],true);
 };
});
for(const panel of all('.shots'))panel.onscroll=count;
window.addEventListener('resize',count);
showTab(tabs[0]);update();
const film=$('video');
for(const chapter of all('[data-time]'))chapter.onclick=()=>{
 film.currentTime=Number(chapter.dataset.time);
 film.play().catch(()=>film.focus());
 if(matchMedia('(max-width:900px)').matches)film.scrollIntoView({block:'center'});
};
const speech=$('#speech');
let answer=false;
speech.onclick=()=>{
 answer=!answer;
 const img=speech.querySelector('img');
 img.src=answer?'assets/alice.png':'assets/frage.png';
 img.alt=answer?'Ich nicht. Aber ich glaube an Gelegenheiten.':'Glaubst du an Glück?';
 speech.querySelector('b').textContent=answer?'Zurück zur Frage':'Antwort lesen';
 speech.querySelector('i').textContent=answer?'2 / 2':'1 / 2';
 speech.setAttribute('aria-label',img.alt+' '+speech.querySelector('b').textContent);
};
// Satz in Spielpixeln messen: 1 Geviert der Schrift = 16 Pixel im Spiel
const BREITE=208,satz=$('#satz'),zeilen=[$('#z1'),$('#z2')],stift=document.createElement('canvas').getContext('2d');
const messen=text=>{stift.font='160px Borrius';return Math.round(stift.measureText(text).width/10)};
function pruefen(){
 const eingabe=satz.value.split('\n');
 let meldung='';
 zeilen.forEach((zeile,i)=>{
  const breite=messen(eingabe[i]||'');
  zeile.textContent=eingabe[i]||'';
  zeile.classList.toggle('zu',breite>BREITE);
  if(breite>BREITE)meldung+='Zeile '+(i+1)+' ist '+(breite-BREITE)+' Pixel zu lang. ';
 });
 if(eingabe.length>2)meldung+='Mehr als zwei Zeilen passen nicht auf einmal ins Fenster.';
 $('#urteil').textContent=meldung||'Passt! '+zeilen.map(z=>messen(z.textContent)).filter(Boolean).join(' und ')+' von '+BREITE+' Pixeln.';
}
satz.oninput=pruefen;
document.fonts.load('160px Borrius').then(pruefen);

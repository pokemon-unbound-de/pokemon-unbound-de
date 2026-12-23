'use strict';
const patches={
  "1": {
    "version": "v1.1.4",
    "game": "1.0.1",
    "release": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/tag/v1.1.4",
    "fr": {
      "url": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/download/v1.1.4/pokemon_unbound_de_v1.1.4_von_firered_usa.bps",
      "size": "17,2",
      "sha256": "4606cf211e3cf6ed285ba1f66ec348ba38b210e9cfd8dfcab0287559eecc43f3"
    },
    "en": {
      "url": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/download/v1.1.4/pokemon_unbound_de_v1.1.4.bps",
      "size": "1,0",
      "sha256": "96bb6537c440d33f61e06f79d84dc5f96c7f75b9d0ff5f6d440b434db69e940e"
    }
  },
  "2": {
    "version": "v2.1.4",
    "game": "2.1.1.1",
    "release": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/tag/port-v2.1.4",
    "fr": {
      "url": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/download/port-v2.1.4/pokemon_unbound_de_port_2.1.1.1_v2.1.4_von_firered_usa_rev0.bps",
      "size": "17,9",
      "sha256": "e8af85999d7839e68b773a9666a6d311e4899970a2546c2fb90aaa54fd0825c9"
    },
    "en": {
      "url": "https://github.com/pokemon-unbound-de/pokemon-unbound-de/releases/download/port-v2.1.4/pokemon_unbound_de_port_2.1.1.1_v2.1.4_von_unbound_2.1.1.1_en.bps",
      "size": "1,1",
      "sha256": "7e1500cc654ecfe33bf28e493313a93454b2f286ae84f33a235d1940ccb9bb4b"
    }
  }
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
const shots=$('#shots'),slides=all('#shots a'),titles=all('.titelbilder a');
let pictures=slides;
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
for(const group of [slides,titles])group.forEach((s,i)=>s.onclick=e=>{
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
shots.onscroll=count;
window.addEventListener('resize',count);
count();update();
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

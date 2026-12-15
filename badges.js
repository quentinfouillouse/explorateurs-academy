'use strict';
let badgeLibrary;
function badgePage(){
 clear('Générer les QR Codes');
 el('p','Sélectionnez les profils fictifs à imprimer. 10 badges par page A4.');
 const selected=new Set(activePeople().map(p=>p.id));
 const filters=el('section','');filters.className='badge-controls';
 const team=document.createElement('select');team.setAttribute('aria-label','Équipe');team.add(new Option('Toutes les équipes',''));for(const v of new Set(activePeople().map(p=>p.team).filter(Boolean)))team.add(new Option(v,v));filters.append(team);
 const level=document.createElement('select');level.setAttribute('aria-label','Niveau');level.add(new Option('Tous les niveaux',''));for(const v of new Set(activePeople().map(p=>p.level).filter(Boolean)))level.add(new Option(v,v));filters.append(level);
 const list=el('section','');const count=el('p','');const status=el('p','');status.setAttribute('role','status');
 const preview=el('section','');preview.className='badge-preview';
 let generation=0;
 function visible(){return activePeople().filter(p=>(!team.value||p.team===team.value)&&(!level.value||p.level===level.value));}
 function invalidate(){generation++;preview.replaceChildren();printButton.disabled=true;status.textContent='';count.textContent=selected.size+' badge(s) sélectionné(s)';generate.disabled=!selected.size;}
 function render(){list.replaceChildren();for(const p of visible()){const l=el('label',p.name,list),c=document.createElement('input');c.type='checkbox';c.checked=selected.has(p.id);l.prepend(c);c.onchange=()=>{if(c.checked)selected.add(p.id);else selected.delete(p.id);invalidate()};}invalidate();}
 function control(text,fn){const b=el('button',text,filters);b.className='secondary';b.onclick=fn;}
 control('Sélectionner les profils affichés',()=>{visible().forEach(p=>selected.add(p.id));render()});control('Toute la classe',()=>{activePeople().forEach(p=>selected.add(p.id));render()});control('Tout désélectionner',()=>{selected.clear();render()});
 team.onchange=level.onchange=render;
 const generate=btn('Générer la planche',async()=>{const token=++generation;preview.replaceChildren();printButton.disabled=true;status.textContent='Préparation des QR Codes…';try{if(!window.qrcode)await (badgeLibrary??=lib('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js').catch(e=>{badgeLibrary=null;throw e}));if(token!==generation||!preview.isConnected)return;const people=activePeople().filter(p=>selected.has(p.id));for(let i=0;i<people.length;i+=10){const page=el('div','',preview);page.className='badge-page';for(const p of people.slice(i,i+10)){const card=el('article','',page);card.className='qr-badge';const q=qrcode(0,'M');q.addData('EA72:'+p.id);q.make();const code=el('div','',card);code.className='badge-code';code.innerHTML=q.createSvgTag(5,20);const info=el('div','',card);info.className='badge-info';el('strong','Explorateur Academy',info);el('span',p.name,info);el('small','Badge explorateur',info);}}status.textContent=people.length+' badge(s) — '+Math.ceil(people.length/10)+' page(s) A4';printButton.disabled=false;}catch(e){if(token===generation){preview.replaceChildren();status.textContent='Génération impossible : bibliothèque QR indisponible ou erreur de création. Réessayez.';}}});
 const printButton=btn('Imprimer / Enregistrer en PDF',()=>{document.body.classList.add('printing-badges');try{window.print()}finally{document.body.classList.remove('printing-badges')}});printButton.disabled=true;
 back(menu);render();
}

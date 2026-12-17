'use strict';
function activePeople(){return db.people.filter(p=>!p.archived);}
function profileUpdate(old,values){
 const first=values.first.trim(),last=values.last.trim();
 if(!first&&!last)throw Error('Indiquez un prénom ou un nom fictif.');
 return {...old,first,last,name:[first,last].filter(Boolean).join(' '),level:values.level.trim(),className:values.className.trim(),team:values.team.trim(),parent:values.parent?'DEMO':''};
}
function commitPeople(people){const previous=db.people;db.people=people;if(!save()){db.people=previous;return false;}return true;}
function profilePage(){
 clear('Gestion élèves / parents');el('p','Profils fictifs uniquement. Les identifiants et historiques sont conservés.');
 btn('Ajouter un profil fictif',()=>profileForm(null));
 btn('Ajouter une classe fictive de 22 profils',demoClassPage,true);
 btn('Importer une liste de profils fictifs',bulkProfilesPage,true);
 const search=field('Rechercher un profil');const filters=el('section','');filters.className='profile-filters';
 function filter(label,values){const l=el('label',label,filters),s=document.createElement('select');s.add(new Option('Tous',''));for(const v of values)s.add(new Option(v,v));l.append(s);return s;}
 const team=filter('Équipe',[...new Set(db.people.map(p=>p.team).filter(Boolean))].sort());
 const level=filter('Niveau',[...new Set(db.people.map(p=>p.level).filter(Boolean))].sort());
 const archived=filter('Statut',['Actifs','Archivés']);archived.value='Actifs';
 const count=el('p',''),list=el('section','');list.className='profile-list';
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function render(){list.replaceChildren();const rows=db.people.filter(p=>(!team.value||p.team===team.value)&&(!level.value||p.level===level.value)&&(!archived.value||(archived.value==='Archivés')===!!p.archived)&&norm(p.name).includes(norm(search.value)));count.textContent=rows.length+' profil(s) affiché(s)';for(const p of rows){const card=el('article','',list);el('strong',p.name,card);el('p',[p.level,p.className,p.team].filter(Boolean).join(' · ')||'Informations non renseignées',card);el('small',p.parent==='DEMO'?'Parent de démonstration associé':'Aucun parent associé',card);const edit=el('button','Modifier',card);edit.onclick=()=>profileForm(p);const archive=el('button',p.archived?'Réactiver':'Archiver',card);archive.className='secondary';archive.onclick=()=>{if(!confirm(p.archived?'Réactiver ce profil fictif ?':'Archiver ce profil ? Ses résultats et missions seront conservés.'))return;if(commitPeople(db.people.map(x=>x.id===p.id?{...x,archived:!p.archived}:x)))profilePage();};}}
 search.oninput=team.onchange=level.onchange=archived.onchange=render;render();back(menu);
}
function profileForm(p){
 clear(p?'Modifier le profil':'Ajouter un profil fictif');
 const first=field('Prénom fictif'),last=field('Nom fictif'),level=field('Niveau scolaire (ex. CM1)'),className=field('Classe fictive'),team=field('Équipe');
 first.value=p?.first??p?.name??'';last.value=p?.last??'';level.value=p?.level??'';className.value=p?.className??'';team.value=p?.team??'';
 if(p&&!('first' in p))el('small','Ancien profil : répartissez le nom affiché entre prénom et nom si nécessaire.');
 const label=el('label','Associer le parent de démonstration'),parent=document.createElement('input');parent.type='checkbox';parent.checked=p?p.parent==='DEMO':true;label.prepend(parent);
 btn('Enregistrer',()=>{try{const next=profileUpdate(p||{id:uid(),archived:false},{first:first.value,last:last.value,level:level.value,className:className.value,team:team.value,parent:parent.checked});if(commitPeople(p?db.people.map(x=>x.id===p.id?next:x):[...db.people,next]))profilePage();}catch(e){alert(e.message);}});back(profilePage,'Annuler');
}

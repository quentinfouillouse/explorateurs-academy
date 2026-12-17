'use strict';
const EAClass = (() => {
 const headers=['Prénom fictif','Nom fictif','Niveau','Classe','Équipe'];
 function normalize(s){return String(s??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');}
 function identity(p){return [normalize(p.name),normalize(p.className)].join('\u0000');}
 function demoPeople(){
  return Array.from({length:22},(_,i)=>{const n=String(i+1).padStart(2,'0');return {id:'ea-demo-classe-'+n,first:'Explorateur',last:n,name:'Explorateur '+n,level:i<11?'CM1':'CM2',className:'Classe démo',team:i<8?'Eau':i<15?'Terre':'Air',parent:'DEMO',archived:false};});
 }
 function addMissing(existing,incoming,makeId){
  const ids=new Set(existing.map(p=>p.id)), keys=new Set(existing.map(identity)), additions=[];
  for(const p of incoming){
   const key=identity(p);
   if((p.id&&ids.has(p.id))||keys.has(key))continue;
   const candidate={...p,id:p.id||makeId()};
   if(ids.has(candidate.id))throw Error('Identifiant en double : '+candidate.id);
   ids.add(candidate.id);keys.add(key);additions.push(candidate);
  }
  return additions;
 }
 function parseRows(text){
  if(text.length>100000)throw Error('Limite : 100 000 caractères.');
  const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(lines.length&&normalize(lines[0])===normalize(headers.join(';')))lines.shift();
  if(!lines.length||lines.length>200)throw Error('Indiquez de 1 à 200 profils fictifs.');
  return lines.map((line,i)=>{
   const values=line.split(';').map(x=>x.trim());
   if(values.length!==5||(!values[0]&&!values[1])||values.some(v=>v.length>100))throw Error('Ligne '+(i+1)+' : cinq champs séparés par des points-virgules, prénom ou nom obligatoire.');
   const [first,last,level,className,team]=values;
   return {first,last,name:[first,last].filter(Boolean).join(' '),level,className,team,parent:'DEMO',archived:false};
  });
 }
 return Object.freeze({demoPeople,addMissing,parseRows,headers});
})();
function dateStamp(){return new Date().toISOString().replace(/[:.]/g,'-');}
function dataCounts(d){return d.people.length+' profil(s) dont '+d.people.filter(p=>!p.archived).length+' actif(s) · '+d.missions.length+' mission(s) · '+d.missions.reduce((n,m)=>n+m.sheets.length,0)+' fiche(s) · '+d.attempts.length+' tentative(s)';}
function exportData(){try{const data=JSON.parse(EAData.serialize(db));download('explorateur-academy-'+dateStamp()+'.json',JSON.stringify(data,null,2),'application/json');}catch(e){alert('Export impossible : '+e.message);}}
function dataManagementPage(){
 clear('Gestion des données');
 el('p','Données fictives uniquement. Les sauvegardes restent sur cet appareil ou dans les fichiers que vous téléchargez. Aucun serveur de synchronisation.');
 const card=el('article','');
 const state=repository.status();
 el('strong','Données actuellement ouvertes',card);
 el('p',dataCounts(db),card);
 el('small','Adresse de stockage : '+location.origin,card);
 el('small',state.blocked?'⚠️ Données locales illisibles. Les données affichées sont celles de démonstration ; aucune écriture ordinaire ne peut écraser les données existantes.':state.persisted?'Données enregistrées dans ce navigateur.':'Aucune sauvegarde locale enregistrée pour cette adresse ou stockage indisponible.',card);
 if(state.error)el('small',state.error,card);
 btn('Télécharger une sauvegarde JSON complète',exportData);
 if(state.blocked)btn('Télécharger les données locales brutes',()=>{try{const raw=repository.raw();if(raw===null)throw Error('Aucune donnée locale accessible.');download('donnees-brutes-'+dateStamp()+'.txt',raw,'text/plain');}catch(e){alert(e.message);}},true);
 btn('Restaurer une sauvegarde JSON',restoreDataPage);
 btn('Historique des sauvegardes locales',dataHistoryPage,true);
 btn('Ajouter une classe fictive de 22 profils',demoClassPage);
 btn('Importer une liste de profils fictifs',bulkProfilesPage);
 btn('Gestion élèves/parents',profilePage,true);
 back(menu);
}
function restoreDataPage(){
 clear('Restaurer une sauvegarde');
 el('p','Choisissez le fichier JSON exporté sur cet appareil ou un autre. La restauration remplace les données actuelles ; elle ne fusionne pas deux bases.');
 btn('Télécharger d’abord les données ouvertes',exportData,true);
 const input=field('Fichier JSON','file');input.accept='.json,application/json';
 const feedback=el('p','');feedback.setAttribute('role','status');
 const preview=el('article','');preview.hidden=true;
 let candidate=null,generation=0;
 const apply=btn('Confirmer la restauration',()=>{if(candidate)restoreCandidate(candidate);});apply.disabled=true;
 input.onchange=async()=>{
  const token=++generation;candidate=null;apply.disabled=true;preview.hidden=true;feedback.textContent='';
  const f=input.files?.[0];if(!f)return;
  try{
   if(f.size>10000000)throw Error('Fichier supérieur à 10 Mo.');
   const text=await f.text();
   const parsed=EAData.parse(text.replace(/^\uFEFF/,''));
   if(token!==generation||!input.isConnected)return;
   candidate=parsed;preview.replaceChildren();el('strong','Contenu du fichier',preview);el('p',f.name,preview);el('p',dataCounts(candidate),preview);preview.hidden=false;feedback.textContent='Format et références validés. Vérifiez le contenu avant de confirmer.';apply.disabled=false;
  }catch(e){if(token===generation)feedback.textContent='Fichier refusé : '+e.message;}
 };
 back(dataManagementPage,'Annuler');
}
function restoreCandidate(candidate){
 if(!confirm('Remplacer les données ouvertes par cette sauvegarde ? Les profils et QR Codes du fichier conserveront leurs identifiants.'))return;
 try{
  repository.restore(candidate);db=structuredClone(candidate);mid=fid='';pid=db.people[0]?.id||'';context=null;frame=null;
  clear('Restauration réussie');el('p',dataCounts(db));el('p','Les données sont enregistrées localement. Les QR Codes des profils restaurés restent valables.');back(dataManagementPage);btn('Menu enseignant',menu,true);
 }catch(e){alert('Restauration impossible : '+e.message);}
}
function dataHistoryPage(){
 clear('Historique des sauvegardes');
 el('p','Jusqu’à trois états antérieurs conservés sur ce navigateur, dans la limite de l’espace disponible. Téléchargez régulièrement une copie JSON indépendante.');
 const items=repository.history();
 if(repository.status().historyWarning)el('p',repository.status().historyWarning);
 if(!items.length)el('p','Aucun état antérieur disponible.');
 for(const h of items){
  const card=el('article','');
  el('strong',new Date(h.date).toLocaleString('fr-FR')+' — '+h.reason,card);
  let candidate=null;
  try{candidate=EAData.parse(h.raw);el('p',dataCounts(candidate),card);}catch{el('p','Copie brute illisible : récupération manuelle uniquement.',card);}
  const exportBtn=el('button','Télécharger cette copie',card);exportBtn.onclick=()=>download('copie-'+h.date.replace(/[:.]/g,'-')+(candidate?'.json':'.txt'),h.raw,candidate?'application/json':'text/plain');
  if(candidate){const restoreBtn=el('button','Restaurer cet état',card);restoreBtn.className='secondary';restoreBtn.onclick=()=>restoreCandidate(candidate);}
 }
 btn('Effacer uniquement l’historique local',()=>{if(confirm('Supprimer les anciennes copies locales (sans toucher aux données actuelles) ?')){try{repository.clearHistory();dataHistoryPage();}catch(e){alert(e.message)}}},true);
 back(dataManagementPage);
}
function demoClassPage(){
 clear('Classe fictive de démonstration');
 const candidates=EAClass.demoPeople(), additions=EAClass.addMissing(db.people,candidates,uid);
 el('p','22 profils : Explorateur 01 à Explorateur 22. 11 CM1 et 11 CM2 ; 8 Eau, 7 Terre, 7 Air. Les profils déjà présents restent inchangés.');
 el('p',additions.length+' nouveau(x) profil(s) à ajouter. Les profils existants, même archivés, ne seront pas recréés.');
 for(const p of additions)el('small',p.name+' · '+p.level+' · '+p.team);
 const add=btn('Ajouter les '+additions.length+' profils',()=>{if(commitPeople([...db.people,...additions])){clear('Classe prête');el('p',dataCounts(db));el('p','Les identifiants des profils sont enregistrés et réutilisés pour les fiches universelles.');back(dataManagementPage);btn('Générer les fiches universelles',universalSheetsPage)}});
 add.disabled=!additions.length;
 back(dataManagementPage,'Annuler');
}
function bulkProfilesPage(){
 clear('Importer une liste de profils fictifs');
 el('p','Une ligne par profil, cinq champs séparés par des points-virgules : prénom fictif ; nom fictif ; niveau ; classe ; équipe. Ne saisissez pas de données réelles.');
 const label=el('label','Liste de profils fictifs');const input=document.createElement('textarea');input.rows=8;input.placeholder='Explorateur;A01;CM1;Classe démo;Eau\nExplorateur;A02;CM2;Classe démo;Air';label.append(input);
 btn('Télécharger un modèle CSV fictif',()=>download('modele-profils-fictifs.csv','\ufeff'+EAClass.headers.join(';')+'\nExplorateur;A01;CM1;Classe démo;Eau\nExplorateur;A02;CM2;Classe démo;Air\n','text/csv'),true);
 const file=field('Ou charger un fichier CSV séparé par des points-virgules','file');file.accept='.csv,.txt,text/csv,text/plain';
 const feedback=el('p','');feedback.setAttribute('role','status');const preview=el('section','');let additions=[];
 const apply=btn('Ajouter les profils',()=>{if(additions.length&&commitPeople([...db.people,...additions])){clear('Import terminé');el('p',dataCounts(db));el('p',additions.length+' profil(s) ajouté(s). Les anciens identifiants n’ont pas changé.');back(dataManagementPage);btn('Gestion élèves/parents',profilePage,true);}});apply.disabled=true;
 function invalidate(){additions=[];apply.disabled=true;preview.replaceChildren();feedback.textContent='';}
 input.oninput=invalidate;
 file.onchange=async()=>{invalidate();try{const f=file.files?.[0];if(!f)return;if(f.size>100000)throw Error('Fichier trop volumineux.');const content=await f.text();if(!input.isConnected)return;input.value=content;invalidate();}catch(e){feedback.textContent=e.message;}};
 const verify=btn('Vérifier la liste',()=>{invalidate();try{const rows=EAClass.parseRows(input.value);additions=EAClass.addMissing(db.people,rows,uid);feedback.textContent=additions.length+' profil(s) à ajouter ; '+(rows.length-additions.length)+' doublon(s) ignoré(s) (nom affiché et classe).';for(const p of additions)el('small',[p.name,p.level,p.className,p.team].filter(Boolean).join(' · '),preview);apply.disabled=!additions.length;}catch(e){feedback.textContent='Liste refusée : '+e.message;}});
 // Put confirmation after preview and verification.
 screen.append(verify,apply);
 back(dataManagementPage,'Annuler');
}

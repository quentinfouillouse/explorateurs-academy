'use strict';
// Local adapter, unchanged data namespace; no network or credentials.
const EAData = (() => {
 const key='ea72demo', version=1, historyKey='ea72demo.backups.v1', historyLimit=3;
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 const id=v=>typeof v==='string'&&v.trim().length>0;
 const str=v=>typeof v==='string';
 const number=v=>typeof v==='number'&&Number.isFinite(v);
 function unique(rows,label){
  const ids=new Set();
  for(const row of rows){require(object(row)&&id(row.id),label+' : identifiant absent.');require(!ids.has(row.id),label+' : identifiant en double ('+row.id+').');ids.add(row.id);}
  return ids;
 }
 function validate(db){
  require(object(db)&&['people','missions','attempts'].every(k=>Array.isArray(db[k])),'Format de sauvegarde invalide (people, missions, attempts requis).');
  require(db.schemaVersion===undefined||db.schemaVersion===version,'Version de données non prise en charge.');
  const people=unique(db.people,'Profils'), missions=unique(db.missions,'Missions');
  unique(db.attempts,'Tentatives');
  for(const p of db.people){
   require(id(p.name),'Profil sans nom affiché.');
   for(const k of ['first','last','level','className','team','parent'])require(p[k]===undefined||str(p[k]),'Profil : champ invalide ('+k+').');
  }
  const sheets=new Map();
  for(const m of db.missions){
   require(id(m.name)&&id(m.subject)&&number(m.weight)&&m.weight>=0&&Array.isArray(m.sheets)&&Array.isArray(m.assigned),'Mission invalide : '+m.id);
   require(m.assigned.every(x=>people.has(x)),'Attribution vers un profil absent : '+m.id);
   sheets.set(m.id,unique(m.sheets,'Fiches de '+m.name));
   for(const f of m.sheets){
    require(id(f.name)&&str(f.key)&&/^[ABCD]{1,10}$/.test(f.key),'Corrigé invalide : '+f.id);
    require(f.revision===undefined||(Number.isInteger(f.revision)&&f.revision>=1),'Version de corrigé invalide.');
    require(f.history===undefined||Array.isArray(f.history),'Historique de corrigé invalide.');
   }
  }
  for(const r of db.attempts){
   require(people.has(r.pid)&&missions.has(r.mid)&&sheets.get(r.mid).has(r.fid),'Tentative liée à un profil, une mission ou une fiche absent(e).');
   require(number(r.correct)&&number(r.total)&&number(r.points)&&r.correct>=0&&r.correct<=r.total&&r.total>0&&r.points>=0&&str(r.date)&&Number.isFinite(Date.parse(r.date)),'Score ou date invalide : '+r.id);
   for(const k of ['person','title','sheet'])require(str(r[k]),'Tentative : champ invalide ('+k+').');
  }
  return db;
 }
 function serialize(db){validate(db);return JSON.stringify({...db,schemaVersion:version});}
 function parse(raw){return validate(JSON.parse(raw));}
 function local(storage){
  let loadedRaw=null, loaded=false, blocked=false, error='', historyWarning='';
  function readHistory(){
   const raw=storage.getItem(historyKey);
   if(raw===null)return [];
   const h=JSON.parse(raw);
   require(Array.isArray(h)&&h.every(s=>object(s)&&str(s.raw)&&str(s.date)&&str(s.reason)),'Historique local illisible.');
   return h.slice(0,historyLimit);
  }
  function remember(raw,reason){
   if(raw===null)return true;
   try{
    const h=readHistory();
    if(h[0]?.raw===raw)return true;
    const updated=[{date:new Date().toISOString(),reason,raw},...h].slice(0,historyLimit);
    // Retain at most three snapshots, with a conservative local budget.
    while(updated.length>1&&JSON.stringify(updated).length>600000)updated.pop();
    if(JSON.stringify(updated).length>600000)throw Error('Sauvegarde trop volumineuse pour l’historique local.');
    storage.setItem(historyKey,JSON.stringify(updated));historyWarning='';return true;
   }catch(e){historyWarning='Historique automatique indisponible : '+e.message;return false;}
  }
  function current(){
   require(loaded,'Stockage local inaccessible. Rechargez la page.');
   const raw=storage.getItem(key);
   require(raw===loadedRaw,'Les données ont changé dans un autre onglet. Exportez vos modifications éventuelles, puis rechargez la page.');
   return raw;
  }
  function write(db,restore=false){
   const next=serialize(db),old=current();
   require(!blocked||restore,'Données locales illisibles : restaurez une sauvegarde depuis Gestion des données.');
   if(old===next&&!blocked)return;
   // For ordinary writes, a backup failure must not prevent saving current data.
   // For an explicit restore, insist on a recovery copy before overwriting.
   if(restore&&old!==null)require(remember(old,'Avant restauration'),'Restauration annulée : impossible de conserver l’état précédent. Exportez-le et libérez de la place dans l’historique.');
   storage.setItem(key,next);loadedRaw=next;blocked=false;error='';
   if(!restore&&old!==null)remember(old,'Avant modification');
  }
  return {
   load(seed){
    try{
     loadedRaw=storage.getItem(key);loaded=true;
     if(loadedRaw===null)return structuredClone(seed);
     return parse(loadedRaw);
    }catch(e){blocked=true;error=e.message;console.warn('Données locales non lisibles',e);return structuredClone(seed);}
   },
   save(db){write(db);},
   restore(db){write(db,true);},
   status(){return {blocked,error,historyWarning,persisted:loaded&&loadedRaw!==null&&!blocked,available:loaded};},
   raw(){return current();},
   history(){try{return readHistory();}catch(e){historyWarning=e.message;return [];}},
   clearHistory(){storage.removeItem(historyKey);historyWarning='';},
   async read(seed){return this.load(seed);},
   async write(db){this.save(db);}
  };
 }
 function preference(storage,key,value){try{if(value===undefined)return storage.getItem(key);storage.setItem(key,value);}catch{return null;}}
 return Object.freeze({local,preference,validate,parse,serialize});
})();

'use strict';
// Local adapter. No network, credentials or institutional identifiers.
const EAData = (() => {
 const key='ea72demo', version=1;
 function validate(db){
  if(!db || typeof db!=='object' || !['people','missions','attempts'].every(k=>Array.isArray(db[k]))) throw Error('Format de données invalide');
  if(db.schemaVersion!==undefined && db.schemaVersion!==version) throw Error('Version de données non prise en charge');
  return db;
 }
 function local(storage){
  let blocked=false;
  return {
   load(seed){
    try {const raw=storage.getItem(key); if(raw===null)return structuredClone(seed); return validate(JSON.parse(raw));}
    catch(e){blocked=true; console.warn('Données locales non lisibles',e); return structuredClone(seed);}
   },
   save(db){if(blocked)throw Error('Sauvegarde bloquée pour préserver les données existantes'); validate(db);storage.setItem(key,JSON.stringify({...db,schemaVersion:version}));},
   // Promise-based boundary for future services; current UI remains synchronous.
   async read(seed){return this.load(seed);},
   async write(db){this.save(db);}
  };
 }
 function preference(storage,key,value){try{if(value===undefined)return storage.getItem(key);storage.setItem(key,value);}catch{return null;}}
 return Object.freeze({local,preference});
})();

'use strict';
function badgeProfile(raw,people){return typeof raw==='string'&&raw.startsWith('EA72:')?people.find(p=>p.id===raw.slice(5)):undefined;}
function mountBadgeLogin(host,people,onLogin){
 let closed=false,stream=null,epoch=0,timer=null,mode=/Android|iPhone|iPad/i.test(navigator.userAgent)||navigator.maxTouchPoints>1?'environment':'user',busy=false;
 const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e};
 add('p','Présente ton badge fictif devant la caméra.');
 const video=add('video','');video.autoplay=true;video.muted=true;video.playsInline=true;video.className='badge-login-video';
 const status=add('p','Préparation du lecteur…');status.setAttribute('role','status');
 const start=add('button','Démarrer la caméra'),flip=add('button','Changer de caméra');flip.className='secondary';
 const label=add('label','Importer une photo du badge');const file=document.createElement('input');file.type='file';file.accept='image/*';label.append(file);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 function stop(){epoch++;clearTimeout(timer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;}
 function cleanup(){closed=true;stop();}
 async function decoder(){if(!window.jsQR)await(qrPromise??=lib('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js').catch(e=>{qrPromise=null;throw e}));}
 function decode(source,w,h){const scale=Math.min(1,1280/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));ctx.drawImage(source,0,0,canvas.width,canvas.height);return window.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)?.data;}
 function accept(raw){if(closed||!raw)return false;const p=badgeProfile(raw,people);if(!p){status.textContent='Badge inconnu. Présente un badge de ce profil de démonstration.';return false;}cleanup();onLogin(p.id);return true;}
 async function launch(){stop();const token=epoch;status.textContent='Ouverture de la caméra…';try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Caméra indisponible : utiliser HTTPS ou localhost.');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:mode}},audio:false});if(closed||token!==epoch){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;await video.play();await decoder();if(closed||token!==epoch)return;status.textContent='Recherche du QR Code…';function tick(){if(closed||token!==epoch)return;try{if(!busy&&video.readyState>=2&&video.videoWidth&&accept(decode(video,video.videoWidth,video.videoHeight)))return;}catch(e){status.textContent='Lecture impossible. Réessaie ou importe une photo.';}timer=setTimeout(tick,180);}tick();}catch(e){if(!closed&&token===epoch){stop();status.textContent='Caméra ou lecteur indisponible : '+(e.message||'réessaie ou importe une photo.');}}}
 start.onclick=launch;flip.onclick=()=>{mode=mode==='environment'?'user':'environment';launch();};
 file.onchange=async()=>{if(!file.files[0]||closed)return;busy=true;let im;try{await decoder();im=await createImageBitmap(file.files[0]);if(closed)return;if(!accept(decode(im,im.width,im.height)))status.textContent='Badge non reconnu ou inconnu. Essaie une photo plus nette.';}catch(e){if(!closed)status.textContent='Lecture de la photo impossible.';}finally{im?.close();busy=false;file.value='';}};
 // Defer startup until the navigation cleanup callback has been registered.
 Promise.resolve().then(()=>{if(!closed)launch();});return cleanup;
}

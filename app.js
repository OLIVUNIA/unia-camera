
const $=id=>document.getElementById(id);
// Accès réservé : la page ne marche que si elle est ouverte depuis Unia (clé dans le lien)
const KEYHASH='05e8fdf8867ceecba4ec15ebf40ae3752eb7402dbe4f18ed65f693c09b7cd109';
$('go').disabled=true;
(async()=>{let ok=false;try{const k=new URLSearchParams(location.hash.slice(1)).get('k')||'';const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k));ok=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')===KEYHASH}catch(e){}
  if(ok){$('go').disabled=false;return}
  const s=$('start');s.querySelector('h1').textContent='Accès réservé';s.querySelector('p').textContent='Unia Caméra s\x27ouvre seulement depuis l\x27appli Unia : va dans Exercices, puis appuie sur « 🎥 Me filmer ».';$('go').hidden=true;$('startNote').textContent='';document.querySelector('.side').hidden=true})();
const V=$('v'),C=$('c'),X=C.getContext('2d');
let ex='squat',reps=0,phase='up',landmarker=null,running=false,lastSay=0,lastMsg='',worst=null,bottom=null,holdStart=0,holdBest=0,lastFault=0;
const NAMES={squat:'squats',pompe:'pompes',fente:'fentes',planche:'gainage'};

function say(t,force){
  const now=performance.now();
  if(!force&&(t===lastMsg&&now-lastSay<6000||now-lastSay<2500))return;
  lastSay=now;lastMsg=t;
  if(!$('voice').checked||!('speechSynthesis' in window))return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=1.05;
  const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.startsWith('fr')&&v.localService);if(!vs.length)return;u.voice=vs[0];
  speechSynthesis.speak(u);
}
function show(t,kind){const m=$('msg');m.textContent=t;m.className='msg'+(kind?' '+kind:'')}
function log(t,kind){const L=$('log');if(L.firstChild&&!L.firstChild.className)L.textContent='';const li=document.createElement('li');li.textContent=t;if(kind)li.className=kind;L.prepend(li);while(L.children.length>12)L.lastChild.remove()}
function setReps(){$('reps').textContent=ex==='planche'?Math.round(holdBest)+' s':reps;$('repsL').textContent=ex==='planche'?'meilleur gainage':'répétitions'}

$('exs').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(!b)return;ex=b.dataset.ex;
  $('exs').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));reset();say('C\'est parti pour les '+NAMES[ex]+'.',true)});
function reset(){reps=0;phase='up';worst=null;bottom=null;holdStart=0;holdBest=0;setReps();show('')}
$('reset').addEventListener('click',reset);

// angle ABC en degrés
function ang(a,b,c){const v1=[a.x-b.x,a.y-b.y],v2=[c.x-b.x,c.y-b.y];const d=Math.hypot(...v1)*Math.hypot(...v2);if(!d)return 180;
  return Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/d)))*180/Math.PI}
// angle du segment a->b par rapport à la verticale
function tilt(a,b){return Math.atan2(Math.abs(b.x-a.x),Math.abs(b.y-a.y))*180/Math.PI}

function side(L){const l=[11,13,15,23,25,27].reduce((s,i)=>s+(L[i].visibility||0),0),r=[12,14,16,24,26,28].reduce((s,i)=>s+(L[i].visibility||0),0);
  const k=l>=r?{sh:11,el:13,wr:15,hip:23,kn:25,an:27}:{sh:12,el:14,wr:16,hip:24,kn:26,an:28};const o={};for(const n in k)o[n]=L[k[n]];o.vis=Math.max(l,r)/6;return o}

function fault(t,force){const now=performance.now();show(t,'bad');if(force||now-lastFault>2500){lastFault=now;say(t);log(t,'bad')}}
function good(t){show(t,'good')}

function analyse(L){
  const s=side(L);
  const needLegs=true;
  if(s.vis<0.55){show('Recule un peu : je ne vois pas tout ton corps.','bad');say('Recule un peu, je ne vois pas tout ton corps.');return}
  if(ex==='squat'){
    const knee=ang(s.hip,s.kn,s.an),back=tilt(s.hip,s.sh);
    if(phase==='up'&&knee<140){phase='down';worst={knee,back}}
    if(phase==='down'){worst.knee=Math.min(worst.knee,knee);
      if(back>55)fault('Redresse le buste, regarde devant toi.');
      if(knee>165){phase='up';
        if(worst.knee>105){fault('Descends plus bas : cuisses parallèles au sol.',true)}
        else{reps++;setReps();say(String(reps),true);good('Bien ! '+reps);if(reps%5===0)log(reps+' squats bien faits','good')}}}
    else if(knee>165)show('Descends en poussant les fesses en arrière.');
  }
  else if(ex==='pompe'){
    const elbow=ang(s.sh,s.el,s.wr),line=ang(s.sh,s.hip,s.an);
    if(line<150){fault(s.hip.y>((s.sh.y+s.an.y)/2)?'Remonte les fesses : corps bien droit.':'Baisse les fesses : corps bien droit.');}
    if(phase==='up'&&elbow<130){phase='down';worst={elbow}}
    if(phase==='down'){worst.elbow=Math.min(worst.elbow,elbow);
      if(elbow>155){phase='up';
        if(worst.elbow>100)fault('Descends plus bas : la poitrine près du sol.',true);
        else if(line>=150){reps++;setReps();say(String(reps),true);good('Bien ! '+reps);if(reps%5===0)log(reps+' pompes bien faites','good')}}}
    else if(elbow>155&&line>=150)show('Plie les bras et descends la poitrine.');
  }
  else if(ex==='fente'){
    const kl=ang(L[23],L[25],L[27]),kr=ang(L[24],L[26],L[28]),knee=Math.min(kl,kr),back=tilt(s.hip,s.sh);
    if(phase==='up'&&knee<140){phase='down';worst={knee}}
    if(phase==='down'){worst.knee=Math.min(worst.knee,knee);
      if(back>35)fault('Garde le buste droit.');
      if(knee>160){phase='up';
        if(worst.knee>105)fault('Descends plus bas : genou arrière près du sol.',true);
        else{reps++;setReps();say(String(reps),true);good('Bien ! '+reps);if(reps%5===0)log(reps+' fentes bien faites','good')}}}
    else if(knee>160)show('Fais un grand pas et descends.');
  }
  else if(ex==='planche'){
    const line=ang(s.sh,s.hip,s.an),flat=tilt(s.sh,s.an);
    const inPos=flat>55;
    const now=performance.now();
    if(!inPos){if(holdStart){const d=(now-holdStart)/1000;if(d>3)log('Gainage tenu '+Math.round(d)+' s','good')}holdStart=0;show('Mets-toi en planche, sur les avant-bras.');return}
    if(line<160){fault(s.hip.y>((s.sh.y+s.an.y)/2)?'Remonte le bassin, serre le ventre.':'Baisse les fesses, corps bien droit.');holdStart=0;return}
    if(!holdStart)holdStart=now;const d=(now-holdStart)/1000;if(d>holdBest){holdBest=d;setReps()}
    good('Tiens bon ! '+Math.round(d)+' s');const sec=Math.floor(d);if(sec>0&&sec%10===0)say(sec+' secondes, continue !');
  }
}

const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
function draw(L){C.width=V.videoWidth;C.height=V.videoHeight;X.clearRect(0,0,C.width,C.height);
  X.lineWidth=Math.max(3,C.width/160);X.strokeStyle='#ff8a5c';X.lineCap='round';
  for(const[a,b]of BONES){if((L[a].visibility||0)<.4||(L[b].visibility||0)<.4)continue;X.beginPath();X.moveTo(L[a].x*C.width,L[a].y*C.height);X.lineTo(L[b].x*C.width,L[b].y*C.height);X.stroke()}
  X.fillStyle='#fff';for(const i of [11,12,13,14,15,16,23,24,25,26,27,28]){if((L[i].visibility||0)<.4)continue;X.beginPath();X.arc(L[i].x*C.width,L[i].y*C.height,X.lineWidth*1.3,0,7);X.fill()}}

let lastT=-1;
function loop(){if(!running)return;
  if(V.readyState>=2&&V.currentTime!==lastT){lastT=V.currentTime;
    let r;try{r=landmarker.detectForVideo(V,performance.now())}catch(e){requestAnimationFrame(loop);return}
    if(r.landmarks&&r.landmarks[0]){draw(r.landmarks[0]);analyse(r.landmarks[0])}
    else{X.clearRect(0,0,C.width,C.height);show('Je ne te vois pas : mets-toi face à l\'écran, en entier.','bad')}}
  requestAnimationFrame(loop)}

$('go').addEventListener('click',async()=>{const b=$('go'),n=$('startNote');b.disabled=true;b.textContent='Chargement…';
  const hint=setTimeout(()=>{n.innerHTML='<b style="color:#ff8a5c;font-size:18px">👆 Regarde tout en haut à gauche de Chrome, à côté de l\'adresse : clique sur « Autoriser » (ou « Autoriser cette fois »).</b>'},2500);
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:720}},audio:false});
    clearTimeout(hint);
    if(V.srcObject)V.srcObject.getTracks().forEach(t=>t.stop());V.srcObject=stream;await V.play();
    n.textContent='Je prépare le coach (quelques secondes)…';
    if(!landmarker){const {FilesetResolver,PoseLandmarker}=await import('./vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks('./wasm');
    const opts=d=>({baseOptions:{modelAssetPath:'./pose.task',delegate:d},runningMode:'VIDEO',numPoses:1});
    if(!landmarker)try{landmarker=await PoseLandmarker.createFromOptions(files,opts('GPU'))}catch(e){landmarker=await PoseLandmarker.createFromOptions(files,opts('CPU'))}}
    if(V.srcObject!==stream){stream.getTracks().forEach(t=>t.stop());return}
    $('start').hidden=true;$('count').hidden=false;setReps();running=true;say('C\'est parti ! Place-toi de profil, en entier dans l\'image.',true);loop();
  }catch(e){clearTimeout(hint);b.disabled=false;b.textContent='Réessayer';
    n.textContent=e&&e.name==='NotAllowedError'&&/system/i.test(e.message||'')?'Ton Mac bloque la caméra pour Chrome. Ouvre Réglages Système > Confidentialité et sécurité > Caméra, active « Google Chrome », puis ferme et rouvre Chrome.':
      e&&e.name==='NotAllowedError'?'La caméra est refusée. Clique sur l\'icône à gauche de la barre d\'adresse, mets Caméra sur « Autoriser », puis réessaie.':
      e&&e.name==='NotReadableError'?'La caméra est déjà utilisée par une autre appli (FaceTime, Photo Booth, Zoom…). Ferme-la, puis réessaie.':
      e&&e.name==='NotFoundError'?'Je ne trouve pas de caméra sur cet ordinateur.':'Ça n\'a pas marché. Vérifie que tu es connecté à internet, puis réessaie.'}
});
if('speechSynthesis' in window)speechSynthesis.getVoices();

// Sécurité : la caméra s'éteint dès que tu quittes l'onglet ou fermes la page
function stopCam(){running=false;const s=V.srcObject;if(s){s.getTracks().forEach(t=>t.stop());V.srcObject=null}
  if('speechSynthesis' in window)speechSynthesis.cancel();X.clearRect(0,0,C.width,C.height);
  $('start').hidden=false;$('count').hidden=true;show('');const b=$('go');b.disabled=false;b.textContent='Rallumer la caméra';$('startNote').textContent='Caméra éteinte.'}
document.addEventListener('visibilitychange',()=>{if((document.hidden||document.visibilityState==='hidden')&&V.srcObject)stopCam()});
addEventListener('pagehide',stopCam);

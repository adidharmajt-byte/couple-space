window.onerror = function(msg, url, line) {
  alert("ERROR JS baris " + line + ": " + msg);
};

const SUPABASE_URL = 'https://qgxjokrbrnctpgigrrrg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_i8BADfhI7RmGCxy4OsOcFQ_DNux5jzW';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $=id=>document.getElementById(id);
let room=null, currentUser='', currentData={members:[],profiles:{},photos:[],moods:[],anniversary:'',capsules:[]}, image=null, strokes=[];

const moodImgMap = {
  happy: 'shinchan-moods/bahagia.png',
  love: 'shinchan-moods/dimabuk-cinta.png',
  miss: 'shinchan-moods/kangen.png',
  needy: 'shinchan-moods/butuh-perhatian.png',
  sad: 'shinchan-moods/sedih.png',
  overthink: 'shinchan-moods/banyak-pikiran.png',
  angry: 'shinchan-moods/kesal.png',
  tired: 'shinchan-moods/lelah.png',
  hug: 'shinchan-moods/butuh-pelukan.png',
  fine: 'shinchan-moods/baik-baik-saja.png'
};

function shinFace(type){
  const src = moodImgMap[type] || moodImgMap.happy;
  return '<img src="' + src + '" alt="' + type + '" style="width:100%;height:100%;object-fit:contain;display:block;background:transparent">';
}

const moods=[
  ['happy','😆','Bahagia'],['love','🥰','Dimabuk cinta'],['miss','😘','Kangen'],
  ['needy','🥺','Butuh perhatian'],['sad','😔','Sedih'],['overthink','😣','Banyak pikiran'],
  ['angry','😡','Kesal'],['tired','😴','Lelah'],['hug','🤗','Butuh pelukan'],['fine','❤️','Baik-baik saja']
];
function code(){return Math.random().toString(36).slice(2,8).toUpperCase()}

function getProfile(name){
  const profs = currentData.profiles || {};
  if(profs[name]) return profs[name];
  const idx = (currentData.members || []).indexOf(name);
  return { avatar: idx === 1 ? 'avatarwanita.png' : 'avatarpria.png', bio: '' };
}

async function syncFromCloud(){
  if(!room)return;
  const {data,error}=await db.from('couple_rooms').select('data').eq('code',room).single();
  if(!error && data){currentData=data.data;render();}
}
async function saveToCloud(){
  if(!room)return;
  const {error}=await db.from('couple_rooms').upsert({code:room,data:currentData});
  if(error)alert('Gagal menyimpan: '+error.message);
}
function enter(c,n){
  room=c;currentUser=n;$('gate').classList.add('hidden');$('app').style.display='block';
  $('roomInfo').textContent='Kode Ruang: '+c+' 💕';
  render();
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(function(OneSignal) {
    OneSignal.User.addTags({ room: c, user: n });
  });
}
$('create').onclick=async()=>{
  let n=$('creator').value.trim();if(!n)return alert('Isi nama panggilan dulu ya.');
  $('create').disabled=true;$('create').textContent='Membuat ruang...';
  let c=code();
  currentData={members:[n],profiles:{[n]:{avatar:'avatarpria.png',bio:''}},photos:[],moods:[],anniversary:'',capsules:[]};
  const {error}=await db.from('couple_rooms').insert({code:c,data:currentData});
  $('create').disabled=false;$('create').textContent='Buat kode pasangan';
  if(error)return alert('Error Supabase: '+error.message);
  $('created').classList.remove('hidden');$('codeOut').textContent=c;alert('Ruang berhasil dibuat! Kode kalian: '+c);enter(c,n);
};
$('copyCode').onclick=()=>{navigator.clipboard?.writeText($('codeOut').textContent);alert('Kode disalin!')};
$('join').onclick=async()=>{
  let n=$('joinName').value.trim(),c=$('joinCode').value.trim().toUpperCase();if(!n||!c)return alert('Isi nama dan kode dulu ya.');
  $('join').disabled=true;$('join').textContent='Mencari ruang...';
  const {data,error}=await db.from('couple_rooms').select('data').eq('code',c).single();
  $('join').disabled=false;$('join').textContent='Gabung dengan kode';
  if(error||!data)return alert('Kode tidak ditemukan!');
  currentData=data.data;
  if(!currentData.members.includes(n)){
    if(currentData.members.length>=2)return alert('Ruang sudah penuh.');
    currentData.members.push(n);
    currentData.profiles = currentData.profiles || {};
    currentData.profiles[n] = { avatar: 'avatarwanita.png', bio: '' };
    await db.from('couple_rooms').update({data:currentData}).eq('code',c);
  }
  enter(c,n);
};
$('refreshBtn').onclick=async()=>{$('refreshBtn').textContent='⏳';await syncFromCloud();$('refreshBtn').textContent='🔄';};

let selectedPresetAvatar = '';
function openProfileModal(){
  const prof = getProfile(currentUser);
  selectedPresetAvatar = prof.avatar || 'avatarpria.png';
  $('profileBioInput').value = prof.bio || '';
  $('avatarUpload').value = '';
  document.querySelectorAll('#profileModal .av-opt').forEach(btn=>{
    btn.classList.toggle('selected', btn.dataset.preset === selectedPresetAvatar);
  });
  $('profileModal').classList.remove('hidden');
}
document.querySelectorAll('#profileModal .av-opt').forEach(btn=>{
  btn.onclick=()=>{
    selectedPresetAvatar = btn.dataset.preset;
    $('avatarUpload').value = '';
    document.querySelectorAll('#profileModal .av-opt').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected');
  };
});
$('closeProfile').onclick=()=>$('profileModal').classList.add('hidden');
$('profileModal').onclick=e=>{if(e.target===$('profileModal'))$('profileModal').classList.add('hidden');};

function compressAvatar(file){
  return new Promise(resolve=>{
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cvs = document.createElement('canvas');
        cvs.width = 300; cvs.height = 300;
        const c = cvs.getContext('2d');
        const s = Math.max(300/img.width, 300/img.height);
        const w = img.width*s, h = img.height*s;
        c.drawImage(img, (300-w)/2, (300-h)/2, w, h);
        cvs.toBlob(blob => resolve(blob), 'image/jpeg', 0.85);
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

$('saveProfileBtn').onclick=async()=>{
  $('saveProfileBtn').disabled = true;
  $('saveProfileBtn').textContent = 'Menyimpan profil...';
  let finalAvatar = selectedPresetAvatar;
  const file = $('avatarUpload').files[0];
  if(file){
    const blob = await compressAvatar(file);
    const fileName = room + '/avatar_' + currentUser.replace(/\s+/g,'_') + '_' + Date.now() + '.jpg';
    const {error: upErr} = await db.storage.from('pap-photos').upload(fileName, blob, {contentType:'image/jpeg'});
    if(!upErr){
      finalAvatar = db.storage.from('pap-photos').getPublicUrl(fileName).data.publicUrl;
    }
  }
  await syncFromCloud();
  currentData.profiles = currentData.profiles || {};
  currentData.profiles[currentUser] = {
    avatar: finalAvatar,
    bio: $('profileBioInput').value.trim()
  };
  await saveToCloud();
  $('saveProfileBtn').disabled = false;
  $('saveProfileBtn').textContent = 'Simpan Profil ✨';
  $('profileModal').classList.add('hidden');
  render();
};

document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=async()=>{
  document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));
  ['pap','mood','capsule','gallery'].forEach(t=>$('tab-'+t).classList.toggle('hidden',t!==b.dataset.tab));await syncFromCloud();
});
$('photoInput').onchange=e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{image=new Image();image.onload=()=>{let c=$('canvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);let s=Math.max(900/image.width,900/image.height),w=image.width*s,h=image.height*s;ctx.drawImage(image,(900-w)/2,(900-h)/2,w,h);strokes=[];$('editorWrap').classList.remove('hidden')};image.src=r.result};r.readAsDataURL(f)};
const canvas=$('canvas'),ctx=canvas.getContext('2d');let drawing=false,last=null;
function redraw(){if(image){let s=Math.max(900/image.width,900/image.height),w=image.width*s,h=image.height*s;ctx.clearRect(0,0,900,900);ctx.drawImage(image,(900-w)/2,(900-h)/2,w,h)}strokes.forEach(s=>{ctx.strokeStyle=s.color;ctx.lineWidth=s.width;ctx.lineCap='round';ctx.beginPath();s.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();if(s.sticker){ctx.font='76px sans-serif';ctx.fillText(s.sticker,s.points[0].x,s.points[0].y)}})}
function point(e){let r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*900/r.height}}
canvas.onpointerdown=e=>{if(!image)return;drawing=true;last=point(e);strokes.push({color:$('penColor').value,width:7,points:[last]});canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drawing)return;let p=point(e);strokes[strokes.length-1].points.push(p);redraw()};
canvas.onpointerup=()=>drawing=false;
document.querySelectorAll('[data-sticker]').forEach(b=>b.onclick=()=>{if(!image)return alert('Pilih foto dulu.');let s=prompt('Posisi stiker? Ketik: tengah / atas / bawah','atas');let y=s==='bawah'?760:s==='tengah'?450:150;strokes.push({sticker:b.dataset.sticker,points:[{x:450,y}]});redraw()});
$('undo').onclick=()=>{strokes.pop();redraw()};$('clear').onclick=()=>{strokes=[];redraw()};
$('savePap').onclick=async()=>{
  if(!image)return;$('savePap').disabled=true;$('savePap').textContent='Mengirim...';
  canvas.toBlob(async blob=>{
    const fileName=room+'/'+Date.now()+'.jpg';
    const {error:upErr}=await db.storage.from('pap-photos').upload(fileName,blob,{contentType:'image/jpeg'});
    let imgUrl=upErr ? canvas.toDataURL('image/jpeg',.65) : db.storage.from('pap-photos').getPublicUrl(fileName).data.publicUrl;
    await syncFromCloud();
    let note=$('photoNote').value.trim(),caption=$('photoCaption').value.trim();
    currentData.photos.unshift({id:Date.now(),by:currentUser,data:imgUrl,note,caption,date:new Date().toISOString(),capsule:false});
    await saveToCloud();$('savePap').disabled=false;$('savePap').textContent='Simpan PAP ♡';
    $('papMsg').textContent='PAP terkirim & tersimpan di Galeri Kita ♡';$('photoInput').value='';$('editorWrap').classList.add('hidden');image=null;$('photoNote').value='';$('photoCaption').value='';render();
  },'image/jpeg',.82);
};

moods.forEach(([type,e,t])=>{
  let b=document.createElement('button');b.type='button';b.className='mood-btn';b.innerHTML=shinFace(type)+'<span>'+t+'</span>';
  b.onclick=()=>{document.querySelectorAll('.mood-btn').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$('moodNote').dataset.choice=e+' '+t;$('moodNote').dataset.face=type;};
  $('moods').append(b);
});
$('saveMood').onclick=async()=>{
  let v=$('moodNote').dataset.choice,face=$('moodNote').dataset.face||'happy';if(!v)return alert('Pilih ekspresi mood Shin-chan dulu ya.');
  $('saveMood').disabled=true;await syncFromCloud();
  currentData.moods.unshift({by:currentUser,mood:v,face:face,note:$('moodNote').value,date:new Date().toISOString()});
  await saveToCloud();$('saveMood').disabled=false;$('moodNote').value='';$('moodNote').dataset.choice='';$('moodNote').dataset.face='';
  document.querySelectorAll('.mood-btn').forEach(x=>x.classList.remove('selected'));render();
};
$('saveAnniversary').onclick=async()=>{
  const chosenDate=$('anniversaryDate').value;
  if(!chosenDate)return alert('Pilih tanggalnya dulu ya 📅');
  $('saveAnniversary').disabled=true;$('saveAnniversary').textContent='Menyimpan...';
  const {data}=await db.from('couple_rooms').select('data').eq('code',room).single();
  if(data && data.data) currentData=data.data;
  currentData.anniversary=chosenDate;
  await saveToCloud();
  $('saveAnniversary').disabled=false;$('saveAnniversary').textContent='Simpan tanggal';
  celebrated=false;render();alert('Tanggal anniversary disimpan ♡');
};

let confettiAnim=null;
function launchShinchanConfetti(){
  let cvs=$('confettiCanvas');
  if(!cvs){cvs=document.createElement('canvas');cvs.id='confettiCanvas';document.body.appendChild(cvs);}
  const c=cvs.getContext('2d');
  cvs.width=window.innerWidth;cvs.height=window.innerHeight;
  const colors=['#38bdf8','#0284c7','#7dd3fc','#ef4444','#facc15'];
  const pieces=Array.from({length:130},()=>({
    x:Math.random()*cvs.width,y:Math.random()*cvs.height-cvs.height,w:Math.random()*10+6,h:Math.random()*6+4,
    color:colors[Math.floor(Math.random()*colors.length)],vy:Math.random()*3+2,vx:(Math.random()-0.5)*2,
    rot:Math.random()*360,vrot:(Math.random()-0.5)*8,shape:Math.random()>0.7?'heart':'rect'
  }));
  let frames=0;
  if(confettiAnim)cancelAnimationFrame(confettiAnim);
  function draw(){
    c.clearRect(0,0,cvs.width,cvs.height);
    pieces.forEach(p=>{
      p.y+=p.vy;p.x+=p.vx;p.rot+=p.vrot;
      if(p.y>cvs.height){p.y=-20;p.x=Math.random()*cvs.width;}
      c.save();c.translate(p.x,p.y);c.rotate(p.rot*Math.PI/180);c.fillStyle=p.color;
      if(p.shape==='heart'){c.font='16px sans-serif';c.fillText('🩵',-8,8);}
      else{c.fillRect(-p.w/2,-p.h/2,p.w,p.h);}
      c.restore();
    });
    frames++;
    if(frames<420)confettiAnim=requestAnimationFrame(draw);
    else cvs.remove();
  }
  draw();
}

function openPinDetail(id){
  const p = (currentData.photos || []).find(x => x.id === id);
  if(!p) return;
  const old = $('pinDetailModal');
  if(old) old.remove();
  const overlay = document.createElement('div');
  overlay.id = 'pinDetailModal';
  overlay.className = 'pin-detail-overlay';
  overlay.onclick = e => { if(e.target === overlay) overlay.remove(); };
  overlay.innerHTML = '<div class="pin-detail-card">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
    + '<span class="cute-name">💌 ' + esc(p.by) + '</span>'
    + '<button type="button" class="capsule-close" onclick="document.getElementById(\'pinDetailModal\').remove()">✕ Tutup</button></div>'
    + '<img src="' + p.data + '" alt="Kenangan">'
    + '<div style="text-align:center;margin-top:8px"><span class="capsule-counter">📅 ' + new Date(p.date).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) + '</span></div>'
    + (p.note ? '<div class="polaroid-note">“' + esc(p.note) + '”</div>' : '')
    + (p.caption ? '<div class="polaroid-caption">' + esc(p.caption) + '</div>' : '<p class="muted" style="text-align:center;margin:6px 0 0">Momen spesial berdua 🤍</p>')
    + '</div>';
  document.body.appendChild(overlay);
}

function openMadingAlbum(){
  const selected = (currentData.photos || []).filter(p => p.capsule);
  const old = $('madingFullModal');
  if(old) old.remove();
  const board = document.createElement('div');
  board.id = 'madingFullModal';
  board.className = 'mading-fullscreen';
  const cardsHTML = selected.length ? selected.map(p =>
    '<div class="mading-card" onclick="openPinDetail(' + p.id + ')">'
    + '<span class="mading-pin"></span>'
    + '<img src="' + p.data + '" alt="Kenangan">'
    + '<div class="mading-card-title">' + esc(p.note || new Date(p.date).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})) + '</div>'
    + '</div>'
  ).join('') : '<p style="grid-column:1/-1;text-align:center;color:#78350f;background:rgba(255,255,255,.85);padding:16px;border-radius:16px">Belum ada foto yang dimasukkan ke dalam kapsul kenangan 💕</p>';

  board.innerHTML = '<div class="mading-topbar">'
    + '<h3>📌 Mading Kenangan Kita (' + selected.length + ')</h3>'
    + '<button type="button" class="capsule-close" onclick="document.getElementById(\'madingFullModal\').remove()">✕ Kembali</button>'
    + '</div>'
    + '<div class="mading-scroll">'
    + '<p style="text-align:center;font-size:12px;font-weight:700;color:#78350f;margin:0 0 14px">✨ Ketuk foto di mading untuk melihat tanggal & pesan ✨</p>'
    + '<div class="mading-wall">' + cardsHTML + '</div>'
    + '</div>';
  document.body.appendChild(board);
}

function showAnniversaryModal(){
  launchShinchanConfetti();
  const count = (currentData.photos || []).filter(p => p.capsule).length;
  const letterHTML = '<div class="anniv-letter">'
    + '<div style="text-align:center"><div style="font-size:12px;font-weight:900;color:#0284c7;letter-spacing:1px">★ HAPPY ANNIVERSARY ★</div>'
    + '<div class="anniv-names">AKU ❤️ & ❤️ KAMU</div></div>'
    + '<p class="anniv-msg">Selamat hari jadi untuk kita berdua! 🥳✨ Terima kasih sudah jadi partner terbaik, tempat pulang paling nyaman, dan teman seru-seruan di dunia kecil kita.<br><br>Seperti Shin-chan yang selalu ceria dan Shiro yang selalu setia, semoga langkah kita ke depan selalu penuh tawa, saling menguatkan, dan makin sayang setiap harinya. <b>I love you endlessly!</b> 🖍️🦖🩵🤍</p>'
    + '</div>'
    + '<button type="button" class="btn-celebrate" style="width:100%;margin-top:4px" onclick="openMadingAlbum()">📌 Buka Album Mading Kenangan (' + count + ' Foto)</button>';

  $('capsuleModalBody').innerHTML = letterHTML;
  $('capsuleModal').classList.remove('hidden');
}

$('openAnnivCapsule').onclick=()=>{
  const val=currentData.anniversary;
  if(!val)return alert('Atur tanggal anniversary dulu ya 📅');
  const diff=new Date(val+'T00:00:00').getTime()-Date.now();
  if(diff>0)return alert('Sabar ya! Kapsul masih terkunci rapat sampai hari Anniversary tiba 🔒💕');
  showAnniversaryModal();
};
$('closeCapsule').onclick=()=>$('capsuleModal').classList.add('hidden');
$('capsuleModal').onclick=e=>{if(e.target===$('capsuleModal'))$('capsuleModal').classList.add('hidden');};

let timerInterval=null, celebrated=false;
function startAnnivTimer(){
  if(timerInterval)clearInterval(timerInterval);
  const update=()=>{
    const box=$('annivCountdown'),txt=$('annivTimerText'),btn=$('openAnnivCapsule'),val=currentData.anniversary;
    if(!box||!txt||!btn)return;
    if(!val){box.classList.add('hidden');btn.disabled=true;btn.classList.remove('btn-celebrate');btn.textContent='🔒 Kapsul Terkunci';return;}
    box.classList.remove('hidden');
    const target=new Date(val+'T00:00:00').getTime(),now=Date.now(),diff=target-now;
    if(diff<=0){
      txt.innerHTML='🎉 Selamat Hari Anniversary! Kapsul Siap Dibuka! 💕';
      btn.disabled=false;btn.classList.add('btn-celebrate');btn.textContent='🎉 Buka Kejutan Anniversary!';
      if(!celebrated){celebrated=true;launchShinchanConfetti();}
      return;
    }
    btn.disabled=true;btn.classList.remove('btn-celebrate');btn.textContent='🔒 Terkunci Sampai Hari-H';
    const d=Math.floor(diff/86400000),h=Math.floor((diff%86400000)/3600000),m=Math.floor((diff%3600000)/60000),s=Math.floor((diff%60000)/1000);
    txt.innerHTML=d+' Hari · '+h+' Jam · '+m+' Menit · '+s+' Detik 🩵';
  };
  update();timerInterval=setInterval(update,1000);
}

function render(){
  if(!room)return;let d=currentData;$('anniversaryDate').value=d.anniversary||'';
  startAnnivTimer();

  const members = d.members && d.members.length ? d.members : [currentUser];
  $('coupleProfiles').innerHTML = members.map(m => {
    const prof = getProfile(m);
    const lastMood = (d.moods || []).find(x => x.by === m);
    const isMe = m === currentUser;
    return '<div class="profile-card ' + (isMe ? 'me' : '') + '">'
      + '<div class="profile-av-wrap">'
      + '<img class="profile-av" src="' + prof.avatar + '" alt="' + esc(m) + '">'
      + (lastMood ? '<div class="profile-mood-badge">' + shinFace(lastMood.face || 'happy') + '</div>' : '')
      + '</div>'
      + '<div class="profile-name">' + esc(m) + (isMe ? ' <span class="profile-tag">Kamu</span>' : '') + '</div>'
      + (prof.bio ? '<div class="profile-bio">' + esc(prof.bio) + '</div>' : '')
      + '<div class="profile-status">' + (lastMood ? esc(lastMood.mood) : 'Belum update mood ☁️') + '</div>'
      + (isMe ? '<button type="button" class="edit-profile-btn" onclick="openProfileModal()">✏️ Atur Profil</button>' : '')
      + '</div>';
  }).join('');

  let capCount=d.photos.filter(p=>p.capsule).length;
  $('capsuleCount').textContent=capCount+' kenangan terkunci di kapsul';
  $('moodList').innerHTML=d.moods.slice(0,10).map(m=>{
    const prof = getProfile(m.by);
    return '<div class="feeditem" style="display:flex;gap:12px;align-items:flex-start">'
      +'<div style="width:52px;height:52px;flex-shrink:0;margin-top:2px;background:transparent">'+shinFace(m.face||'happy')+'</div>'
      +'<div style="flex:1"><div class="feed-author" style="margin-bottom:4px"><img class="feed-av" src="'+prof.avatar+'"><span class="cute-name">'+esc(m.by)+'</span></div>'
      +'<div style="font-weight:800;color:#0284c7;font-size:15px">'+esc(m.mood)+'</div>'
      +(m.note?'<p style="margin:4px 0">'+esc(m.note)+'</p>':'')
      +'<small class="muted">'+new Date(m.date).toLocaleString('id-ID')+'</small></div></div>';
  }).join('');
  $('galleryList').innerHTML=d.photos.map(p=>{
    const prof = getProfile(p.by);
    return '<div class="feeditem">'
      +'<div class="feed-author" style="margin-bottom:10px"><img class="feed-av" src="'+prof.avatar+'"><div><div class="cute-name">'+esc(p.by)+'</div><small class="muted">'+new Date(p.date).toLocaleDateString('id-ID')+'</small></div></div>'
      +'<img class="photo" src="'+p.data+'">'
      +(p.note?'<h3 style="margin:10px 0 4px;font-size:17px;color:#0284c7">'+esc(p.note)+'</h3>':'')
      +(p.caption?'<p style="margin:0 0 10px;line-height:1.45">'+esc(p.caption)+'</p>':'')
      +'<div style="display:flex;gap:8px;align-items:center;margin-top:10px">'
      +'<button class="secondary" style="flex:1" onclick="toggleCapsule('+p.id+')">'+(p.capsule?'✓ Tersimpan di kapsul':'💌 Masukkan ke kapsul')+'</button>'
      +'<button class="light" style="padding:11px 14px;background:#ffe5e5;color:#b82521;border-color:#fecaca;box-shadow:0 4px 0 #fca5a5" title="Hapus foto" onclick="deletePhoto('+p.id+')">🗑️</button>'
      +'</div></div>';
  }).join('')||'<p class="muted">Belum ada PAP. Kirim foto pertama kalian!</p>';
}
async function toggleCapsule(id){await syncFromCloud();let p=currentData.photos.find(x=>x.id===id);if(p){p.capsule=!p.capsule;await saveToCloud();render();}}
async function deletePhoto(id){
  if(!confirm('Yakin mau hapus foto ini? 🗑️'))return;
  await syncFromCloud();
  let target=currentData.photos.find(x=>x.id===id);
  if(target && target.data && target.data.includes('/pap-photos/')){
    let filePath=target.data.split('/pap-photos/')[1];
    if(filePath)await db.storage.from('pap-photos').remove([decodeURIComponent(filePath)]);
  }
  currentData.photos=currentData.photos.filter(x=>x.id!==id);
  await saveToCloud();render();
}

function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let realtimeChannel = null;
function startRealtimeListener() {
  if (!room) return;
  if (realtimeChannel) db.removeChannel(realtimeChannel);
  realtimeChannel = db.channel('room-' + room)
    .on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'couple_rooms', filter: 'code=eq.' + room}, payload => {
      if (payload.new?.data) { currentData = payload.new.data; render(); }
    }).subscribe();
}

const origEnter = enter;
enter = function(c, n) {
  localStorage.setItem('ols_saved_room', JSON.stringify({ code: c, name: n }));
  origEnter(c, n);
  startRealtimeListener();
};

$('leave').onclick = () => {
  localStorage.removeItem('ols_saved_room');
  if (realtimeChannel) db.removeChannel(realtimeChannel);
  room = null; $('app').style.display = 'none'; $('gate').classList.remove('hidden');
};

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && room) { await syncFromCloud(); startRealtimeListener(); }
});

(async function autoLoginSavedRoom() {
  try {
    const saved = JSON.parse(localStorage.getItem('ols_saved_room') || 'null');
    if (saved && saved.code && saved.name) {
      $('gateMsg').textContent = 'Status: Memasuki ruang ' + saved.code + '... ✨';
      const { data, error } = await db.from('couple_rooms').select('data').eq('code', saved.code).single();
      if (!error && data && data.data) { currentData = data.data; enter(saved.code, saved.name); }
    }
  } catch (e) {}
})();

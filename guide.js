'use strict';
const plan=[
 [0,'Prag’a varış · PRG Terminal 1. Hostele giriş.'],
 [0,'Çıkışta bagajı teyit edin. St. Vitus kışın cumartesi 09.00–16.00. Sabah kaleden başlayın. Otobüs bu gece 02.20’de, tarih 24 Ocak.'],
 [1,'02.20 Prag kalkışı, 06.20 Viyana varışı. Erken giriş teyit edilmeli. Parlamento pazar kapalı, ziyaret yarın.'],
 [1,'Parlamento 13.00’te kapanıyor. Yarın 08.50’de Hauptbahnhof’tan hareket. Varış terminali Erdberg’e gitmeyin.'],
 [2,'Viyana’da çıkış. 08.50 otobüsüyle Nivy’ye gidin. Kale müzesi ve Michael Kulesi salı kapalı. 20.10’da aynı terminalden Budapeşte’ye hareket. Budapeşte’ye 22.45 varışı için geç girişi teyit edin.'],
 [3,'Dohány Sinagogu ile başlayın. Citadella ve kale bölgesinde yokuş var.'],
 [3,'Vajdahunyad Kalesi ve Kahramanlar Meydanı.'],
 [3,'Margaret Adası ile başlayın. Yarın sabah uçuş var. Terminal 2’ye ulaşımı ve erken çıkışı planlayın.'],
 [3,'Hostelden çıkış. BUD Terminal 2 · 10.20 İstanbul uçuşu.']
];
const departures=trips.map(([d,t],i)=>Date.parse('2027-01-'+d.slice(0,2)+'T'+t.replace('.',':')+':00'+(i?'+01:00':'+03:00')));
const labels=['İstanbul → Prag','Prag → Viyana','Viyana → Bratislava','Bratislava → Budapeşte','Budapeşte → İstanbul'];
const destinations=['İstanbul Sabiha Gökçen Havalimanı','Praha hlavní nádraží FlixBus','Wien Hauptbahnhof Südtiroler Platz Busbahnhof','Autobusová stanica Mlynské nivy Bratislava','Budapest Airport Terminal 2'];
const dateIndex=()=>Math.floor((Date.now()-Date.parse('2027-01-22T00:00:00+01:00'))/86400000);
const current=()=>dateIndex()===2&&Date.now()<departures[1]?1:Math.min(8,Math.max(0,dateIndex()));
let day=current(),view=0,autoDay=true,watch=null,dot,accuracy,lastPos;
const home=$('#dashboard'),explore=$('#explore');
const key=(c,p)=>'visited-2027-'+(owner.get(p)||c).key+'-'+p.id;
const done=new Set();
try{for(const c of cities)for(const p of c.points)if(localStorage.getItem(key(c,p)))done.add(key(c,p))}catch{}
function toggle(c,p){
 const k=key(c,p),v=!done.has(k);
 if(v)done.add(k);else done.delete(k);
 try{if(v)localStorage.setItem(k,'1');else localStorage.removeItem(k)}catch{$('#cacheState').textContent='Gezilenler bu tarayıcıda kaydedilemedi.'}
 if(view===0)today();else{refreshPins();nearby()}
}
function refreshPins(){
 for(const [p,m] of markers){
  const v=done.has(key(city,p));
  m.getElement()?.classList.toggle('visited',v);
  $('.list [data-point="'+pointKey(p)+'"]')?.classList.toggle('visited',v);
 }
 let btn=$('#mark');
 if(!btn){btn=document.createElement('button');btn.id='mark';btn.className='btn';$('.selection').append(btn)}
 btn.hidden=point.kind!=='g';btn.textContent=done.has(key(city,point))?'✓ Gezildi · Geri al':'Gezildi işaretle';
 btn.onclick=()=>toggle(city,point);
}
function link(name,target,mode='transit'){
 return '<a class="quick" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(target)+'&travelmode='+mode+'">'+name+' ↗</a>';
}
function hostel(i){return cities[i].points.find(p=>p.kind==='h')}
function nextTrip(){return departures.findIndex(t=>t>Date.now())}
function ticket(i){
 const [date,start,end,a,b,company]=trips[i];
 return '<article class="pass">'+heading('Kalkış',date+' · '+company)+'<b>'+labels[i]+'</b><div class="times">'+start+'<i></i>'+end+'</div><small>'+a+' → '+b+'</small>'+ (i===1?'<em>23’ünü 24’üne bağlayan gece</em>':'')+link('Kalkışa git',destinations[i])+'</article>';
}
function countdown(){
 const i=nextTrip(),box=$('#next');
 if(!box)return;
 if(i<0){box.textContent='Planlanan tüm kalkışlar geride kaldı.';return}
 const minutes=Math.ceil((departures[i]-Date.now())/60000);
 const left=(minutes>=1440?Math.floor(minutes/1440)+' gün ':'')+(minutes>=60?Math.floor(minutes%1440/60)+' sa ':'')+minutes%60+' dk';
 if(box.dataset.trip!==String(i)){
  box.dataset.trip=i;
  const [date,time,,from,,company]=trips[i];
  box.innerHTML='<div class="between"><strong>Sıradaki kalkış</strong><b id="left"></b></div><h3>'+labels[i]+'</h3><div>'+date+' · '+time+' · '+company+'</div><small>'+from+' · yerel saat</small>'+link(i===0||i===4?'Havalimanına git':'Terminale git',destinations[i]);
 }
 $('#left').textContent=left;
 box.classList.toggle('soon',minutes<=180);
}
function stops(d){return (routes[d]?.order||[]).map(n=>cities[plan[d][0]].points[n-1])}
const transfers=[
 ['PRG T1’den 59 ile Nádraží Veleslavín’e, ardından A metrosuna geçebilirsiniz. Hostele devam bağlantısını kontrol edin.','https://www.prg.aero/mhd-autobusem-na-letiste'],
 ['Kaleye son bağlantı için 22 numaralı tramvaydan Pražský hrad’da inin. Hostelden aktarmayı aşağıdan kontrol edin.','https://www.hrad.cz/en/prague-castle-for-visitors/how-to-get-to-castle'],
 ['VIB Erdberg’den U3 ile Stephansplatz’a, oradan U1 ile Hauptbahnhof’a geçin. Önce bagajı bırakmayı deneyin.','https://www.wien.info/en/travel-info/transport/subway-360332'],
 ['Parlamentoya sabah gidin. Stephansdom’dan dönüşte Stephansplatz → Hauptbahnhof için U1’i kontrol edin.','https://www.wien.info/en/travel-info/transport/subway-360332'],
 ['Nivy’den başlayıp aynı terminale dönün. Mavi Kilise’den sonra 20.10 otobüsü için terminalde pay bırakın.','https://imhd.sk/ba/journey-planner'],
 ['Sinagogdan Citadella’ya çıkış yokuşlu. Gerekirse bu bölümde ulaşım seçeneklerini karşılaştırın.','https://go.bkk.hu/'],
 ['Oktogon ile Hősök tere arasında M1’i kontrol edin. İki gezi durağı birbirine yakın.','https://go.bkk.hu/'],
 ['Margaret Adası’na gidişi kontrol edin. Son durak Oktogon’dan hostel çok yakın.','https://go.bkk.hu/'],
 ['Deák Ferenc tér’den 100E ile Terminal 2’ye gidilebilir. Özel bilet ve erken sefer saatlerini kontrol edin.','https://bkk.hu/en/travel-information/airport-express/']
];
function sourceLink(url,title){
 return '<a class="ref" href="'+url+'" target="_blank" rel="noopener">'+title+' ↗</a>';
}
function transitLink(title,from,to){
 return link(title,coords(to).join(',')).replace('api=1','api=1&origin='+encodeURIComponent(coords(from).join(',')));
}
function routeSummary(d,mixed=d!==4,mode='hostel'){
 const r=routes[d], [tip,url]=transfers[d];
 const info='<div class="tip">'+tip+' '+sourceLink(url,'Kaynak')+'</div>';
 if(!r)return info+link('BUD Terminal 2’ye git',destinations[4]);
 const list=stops(d),h=hostel(plan[d][0]),first=list[0],last=list.at(-1);
 const direct=d===1&&mode==='direct',bag=d===1&&mode==='bag';
 const {meters}=walkPlan(d,mixed,mode);
 const buttons=[];
 if(mixed&&h){
  buttons.push(transitLink('İlk durağa git',h,first));
  if(!direct&&r.legs.at(-1)>1500)buttons.push(transitLink('Hostele dön',last,h));
  if(bag)buttons.push(link('Terminale git',destinations[1]));
 }
 if(d===5)buttons.push(transitLink('Citadella’ya çık',first,list[1]));
 const title=mixed?'Duraklar arası yürüyüş'+(direct?' + terminal':d===7?' + hostele dönüş':''):d===4?'Nivy’den gidiş ve dönüş':'Tam yürüyüş';
 return '<strong>'+title+' · '+km(meters)+'</strong>'+
 (mixed?'<div>Aktarma yürüyüşleri hariç. Tamamı yürüyerek '+km(walkPlan(d,false,mode).meters)+'.</div>':'')+
 (d===1?'<div>Ulusal Müze → terminal 720 m. Bagajınız hosteldeyse önce geri dönün.</div>':'')+
 '<div class="tools">'+buttons.join('')+'</div><details><summary>Ulaşım notu ve kaynak</summary>'+info+'</details>';
}
function walkPlan(d,mixed,mode){
 const r=routes[d];
 if(!r)return {meters:0};
 const direct=d===1&&mode==='direct',bag=d===1&&mode==='bag';
 const skipBack=direct||(mixed&&r.legs.at(-1)>1500);
 const extra=direct?r.station[0]:bag&&!mixed?r.station[1]:null;
 return {meters:r.meters-(mixed?r.legs[0]:0)-(skipBack?r.legs.at(-1):0)+(extra?.meters||0),
  line:{type:'LineString',coordinates:r.line.coordinates.slice(mixed?r.first:0,skipBack?r.last+1:undefined)},extra};
}
function row(c,p){
 const r=document.createElement('div'),v=done.has(key(c,p));
 r.className='stop'+(v?' visited':'');
 r.innerHTML='<label><input type="checkbox" '+(v?'checked':'')+'><span>'+p.name+'</span></label><button aria-label="'+p.name+' haritada göster">Harita</button>';
 const note=document.createElement('small');
 note.className='visit';
 note.textContent=p.visit||'Açık alan / dışarıdan ziyaret';
 if(p.visit?.includes('kapalı')||p.visit?.includes('teyitsiz'))note.classList.add('warning');
 r.querySelector('span').append(note);
 if(p.source)r.querySelector('button').insertAdjacentHTML('afterend',sourceLink(p.source,'Saatler'));
 r.querySelector('input').onchange=()=>toggle(c,p);
 r.querySelector('button').onclick=()=>navigate(1,cities.indexOf(c),p);
 return r;
}
function today(){
 const [i,memo]=plan[day],c=cities[i],list=stops(day),n=list.filter(p=>done.has(key(c,p))).length;
 const hostIndex=day===4?(dateIndex()===4&&Date.now()<departures[2]?1:3):i;
 const options=plan.map(([j],d)=>'<option value="'+d+'" '+(day===d?'selected':'')+'>'+(22+d)+' Ocak '+['Cum','Cmt','Paz','Pzt','Sal','Çar','Per','Cum','Cmt'][d]+' · '+(d===4?'Bratislava':cities[j].city)+'</option>').join('');
 const extra=(day===4?[2,3]:[0,1,2,2,3,4,4,4,4].slice(day,day+1)).filter(j=>j!==nextTrip());
 home.innerHTML='<div class="planner"><aside><div id="next"></div><div class="tools"><button id="mapToday">Haritayı aç</button>'+link(day===4?cities[hostIndex].city+' hosteli':'Hostele git',nights[hostIndex][1]+', '+cities[hostIndex].city)+'</div></aside><section class="agenda"><div class="days"><button aria-label="Önceki gün" '+(!day?'disabled':'')+'>‹</button><select aria-label="Gezi günü">'+options+'</select><button aria-label="Sonraki gün" '+(day===8?'disabled':'')+'>›</button></div><div class="memo">'+memo+'</div><div class="tools">'+extra.map(j=>link(trips[j][0]+' '+trips[j][1]+' · '+(j===0||j===4?'Havalimanı':'Terminal'),destinations[j])).join('')+'</div><div class="distance">'+routeSummary(day)+'</div><div class="between"><h3>Önerilen duraklar</h3><strong>'+n+' / '+list.length+'</strong></div><progress max="'+(list.length||1)+'" value="'+n+'"></progress><div id="tasks"></div><div id="missed"></div><small>İşaretler bu cihazda saklanır. Yerel saatler normal ziyaret düzenini gösterir. Özel kapanışları ve seferleri o gün teyit edin.</small></section></div>';
 countdown();
 $('#mapToday').onclick=()=>navigate(1,i);
 const change=d=>{autoDay=false;day=d;today()};
 $('.days select').onchange=e=>change(+e.target.value);
 $('.days button:first-child').onclick=()=>change(day-1);$('.days button:last-child').onclick=()=>change(day+1);
 for(const p of list)$('#tasks').append(row(c,p));
 if(!list.length)$('#tasks').textContent='Dönüş günü · Gezi durağı yok.';
 const pending=plan.slice(0,day).flatMap(([j],d)=>stops(d).filter(p=>!done.has(key(cities[j],p))).map(p=>[cities[j],p]));
 if(pending.length){
  $('#missed').innerHTML='<details><summary>Önceki günlerden kalanlar ('+pending.length+')</summary></details>';
  for(const [cc,p] of pending)$('#missed details').append(row(cc,p));
 }
}
function cityNow(){
 if(day===4&&autoDay&&dateIndex()===4){
  if(Date.now()<departures[2])return 1;
  if(Date.now()>=departures[3])return 3;
 }
 return plan[day][0];
}
function navigate(v,i=cityNow(),p,all=false){
 window.dispatchEvent(new Event('tripview'));view=v;
 if(v!==1&&watch!==null){navigator.geolocation.clearWatch(watch);watch=null;$('.locate').textContent='Konumum';dot?.remove();accuracy?.remove();lastPos=null}
 for(const [j,b] of Array.from($('#dock').children).entries())b.setAttribute('aria-pressed',String(j===v));
 home.hidden=v===1;explore.hidden=v!==1;
 if(!v)today();
 if(v===1){map.invalidateSize();show(i,all?-1:(p?.day??day));if(p)choose(p,true)}
 if(v===2){
  home.innerHTML='<div id="next"></div><h3>Biletler · Ocak 2027</h3><p>Her saat ilgili şehrin yerel saatidir. Peronu biletinizden doğrulayın.</p><div class="grid">'+trips.map((_,j)=>ticket(j)).join('')+'</div>';
  countdown();
 }
 if(v===3){
  home.innerHTML='<h3>Konaklama</h3><div class="grid">'+nights.map(([date,addr,note],j)=>'<article class="pass stay">'+heading('Konaklama',cities[j].city)+'<b>'+(hostel(j)?.name||'Günübirlik · Konaklama yok')+'</b>'+date+'<small>'+addr+'</small><small>'+note+'</small>'+(hostel(j)?link('Hostele git',addr+', '+cities[j].city)+'<button data-hotel="'+j+'">Haritada göster</button>':link('Nivy terminaline git',destinations[3]))+'</article>').join('')+'</div>';
  for(const b of home.querySelectorAll('[data-hotel]'))b.onclick=()=>navigate(1,+b.dataset.hotel,hostel(+b.dataset.hotel));
 }
 if(!p)scrollTo(0,0)
}
function nearby(){
 if(!lastPos)return;
 const near=city.points.filter(p=>p.kind==='g'&&!done.has(key(city,p))).map(p=>[map.distance(lastPos,coords(p)),p]).sort((a,b)=>a[0]-b[0]).slice(0,3);
 $('#geo').innerHTML='<strong>En yakın gezilmemiş duraklar · kuş uçuşu</strong>';
 for(const [m,p] of near){
  const b=document.createElement('button');b.textContent=p.name+' · '+(m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km');b.onclick=()=>choose(p,true);$('#geo').append(b);
 }
 if(!near.length)$('#geo').textContent='Bu şehirde tüm duraklar gezildi.';
}
$('.locate').onclick=()=>{
 if(watch!==null){map.setView(lastPos||map.getCenter(),16);return}
 if(!navigator.geolocation){$('.locate').textContent='Konum desteklenmiyor';return}
 $('.locate').textContent='Aranıyor…';
 watch=navigator.geolocation.watchPosition(({coords:c})=>{
  const ll=[c.latitude,c.longitude];
  dot?.remove();accuracy?.remove();
  accuracy=L.circle(ll,{radius:c.accuracy,interactive:false}).addTo(map);
  dot=L.circleMarker(ll,{color:'white',fillColor:'#067ce8',fillOpacity:1,radius:9}).addTo(map);
  if(!lastPos)map.setView(ll,16);
  lastPos=ll;map.fire('locationrefresh');$('.locate').textContent='Beni göster';nearby();
 },e=>{navigator.geolocation.clearWatch(watch);watch=null;$('.locate').textContent=e.code===1?'Konum izni gerekli':'Tekrar dene'}, {enableHighAccuracy:true,timeout:15000,maximumAge:10000});
};
const symbols=['M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15','M4 16V6q0-3 8-3t8 3v10q0 2-2 2H6q-2 0-2-2ZM4 11h16M7 14h1m8 0h1M7 18v3m10-3v3',path.Konaklama];
['Bugün','Harita','Ulaşım','Konaklama'].forEach((name,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[i]+'"/></svg>'+name;
 b.onclick=()=>{if(i===0){day=current();autoDay=true}navigate(i,cityNow(),null,i===1)};
 $('#dock').append(b);
});
let lastDeparture=nextTrip();
function tick(){
 if(!view&&autoDay&&(day!==current()||lastDeparture!==nextTrip())){day=current();today()}
 lastDeparture=nextTrip();countdown()
}
setInterval(tick,10000);document.addEventListener('visibilitychange',tick);
navigate(0);
if('serviceWorker' in navigator){
 const worker=navigator.serviceWorker, state=$('#cacheState');
 const check=document.createElement('button');
 check.className='btn';check.textContent='Güncellemeleri denetle';
 state.after(check);
 let registration,updating=false,controlled=!!worker.controller,lastCheck=0;
 const ready=()=>{state.textContent='Sürüm 6 · Plan ve şehir haritaları çevrimdışına hazır.'};
 worker.addEventListener('controllerchange',()=>{
  if(controlled&&!updating){
   updating=true;
   state.textContent='Yeni sürüm açılıyor…';
   location.reload();
  }
  controlled=true;
 });
 async function checkVersion(manual=false){
  if(!navigator.onLine){state.textContent='Çevrimdışı · Kayıtlı sürüm kullanılıyor.';return}
  if(!registration||updating||(!manual&&Date.now()-lastCheck<60000))return;
  lastCheck=Date.now();check.disabled=true;
  if(manual)state.textContent='Güncellemeler kontrol ediliyor…';
  try{
   await registration.update();
   if(manual&&!registration.installing&&!registration.waiting){
    const res=await fetch('./sw.js?check='+Date.now(),{cache:'no-store'});
    if(!res.ok)throw Error();
    location.reload();
   }
  }catch{state.textContent='Güncelleme kontrol edilemedi. Kayıtlı sürüm korunuyor.'}
  finally{check.disabled=false}
 }
 check.onclick=()=>checkVersion(true);
 check.disabled=true;
 worker.register('./sw.js',{updateViaCache:'none'}).then(()=>worker.ready).then(reg=>{
  registration=reg;check.disabled=false;ready();
  reg.addEventListener('updatefound',()=>{
   const next=reg.installing;
   if(next)next.addEventListener('statechange',()=>{
    if(next.state==='redundant')state.textContent='Güncelleme tamamlanamadı. Kayıtlı sürüm korunuyor.';
   });
  });
  addEventListener('online',()=>{lastCheck=0;checkVersion()});
  addEventListener('pageshow',()=>checkVersion());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()});
  setInterval(()=>{if(!document.hidden)checkVersion()},15*60*1000);
  checkVersion();
 }).catch(()=>{state.textContent='Çevrimdışı kayıt tamamlanamadı.'});
}

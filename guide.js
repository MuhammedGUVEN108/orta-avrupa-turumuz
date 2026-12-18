'use strict';
const plan=[
 [0,'Prag’a varış · PRG Terminal 1. Hostele giriş.'],
 [0,'Çıkışta bagajı teyit edin. St. Vitus kışın cumartesi 09.00–16.00. Sabah kaleden başlayın. Otobüs bu gece 02.20’de, tarih 24 Ocak.'],
 [1,'02.20 Prag kalkışı, 06.20 Viyana varışı. Erken giriş teyit edilmeli.'],
 [1,'Yarın 08.50’de Hauptbahnhof’tan hareket. Varış terminali Erdberg’e gitmeyin.'],
 [2,'Viyana’da çıkış. 08.50 otobüsüyle Nivy’ye gidin. 20.10’da aynı terminalden Budapeşte’ye hareket. Budapeşte’ye 22.45 varışı için geç girişi teyit edin.'],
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
const key=(c,p)=>'visited-2027-'+c.key+'-'+p.id;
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
  $('.list [data-point="'+p.id+'"]')?.classList.toggle('visited',v);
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
function routeSummary(d){
 const r=routes[d];if(!r)return 'Havalimanı transferi · Gezi rotası yok.';
 const walk=r.legs.slice(1,-1).reduce((a,b)=>a+b,0);
 const start=d===4?'Nivy terminali':'Hostel';
 return '<strong>'+start+' çıkış ve dönüş · '+km(r.meters)+'</strong>'+
 (d===4?'': '<div>İlk durağa '+km(r.legs[0])+' · Duraklar arası '+km(walk)+' · Dönüş '+km(r.legs.at(-1))+'</div>')+
 (d===1?'<div>Ulusal Müze → terminal yaklaşık 720 m. Bagaj için hostele uğrayacaksanız haritada dönüşü seçin.</div>':'')+
 (d!==4&&r.legs[0]>=1500?link('İlk durağa toplu taşıma',coords(stops(d)[0]).join(',')):'');
}
function row(c,p){
 const r=document.createElement('div'),v=done.has(key(c,p));
 r.className='stop'+(v?' visited':'');
 r.innerHTML='<label><input type="checkbox" '+(v?'checked':'')+'><span>'+p.name+'</span></label><button aria-label="'+p.name+' haritada göster">Harita</button>';
 r.querySelector('input').onchange=()=>toggle(c,p);
 r.querySelector('button').onclick=()=>navigate(1,cities.indexOf(c),p);
 return r;
}
function today(){
 const [i,memo]=plan[day],c=cities[i],list=stops(day),n=list.filter(p=>done.has(key(c,p))).length;
 const hostIndex=day===4?(dateIndex()===4&&Date.now()<departures[2]?1:3):i;
 const options=plan.map(([j],d)=>'<option value="'+d+'" '+(day===d?'selected':'')+'>'+(22+d)+' Ocak '+['Cum','Cmt','Paz','Pzt','Sal','Çar','Per','Cum','Cmt'][d]+' · '+(d===4?'Bratislava':cities[j].city)+'</option>').join('');
 const extra=day===4?[2,3]:[0,1,2,2,3,4,4,4,4].slice(day,day+1);
 home.innerHTML='<div class="planner"><aside><div id="next"></div><div class="tools"><button id="mapToday">Haritayı aç</button>'+link(day===4?cities[hostIndex].city+' hosteli':'Hostele git',nights[hostIndex][1]+', '+cities[hostIndex].city)+'</div></aside><section class="agenda"><div class="days"><button aria-label="Önceki gün" '+(!day?'disabled':'')+'>‹</button><select aria-label="Gezi günü">'+options+'</select><button aria-label="Sonraki gün" '+(day===8?'disabled':'')+'>›</button></div><div class="memo">'+memo+'</div><div class="tools">'+extra.map(j=>link(trips[j][0]+' '+trips[j][1]+' · '+(j===0||j===4?'Havalimanı':'Terminal'),destinations[j])).join('')+'</div><div class="distance">'+routeSummary(day)+'</div><div class="between"><h3>Önerilen duraklar</h3><strong>'+n+' / '+list.length+'</strong></div><progress max="'+(list.length||1)+'" value="'+n+'"></progress><div id="tasks"></div><div id="missed"></div><small>İşaretler bu cihazda saklanır. Açılış saatlerini haritadaki bağlantıdan kontrol edin.</small></section></div>';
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
function navigate(v,i=cityNow(),p){
 view=v;
 if(v!==1&&watch!==null){navigator.geolocation.clearWatch(watch);watch=null;$('.locate').textContent='Konumum';dot?.remove();accuracy?.remove();lastPos=null}
 for(const [j,b] of Array.from($('#dock').children).entries())b.setAttribute('aria-pressed',String(j===v));
 home.hidden=v===1;explore.hidden=v!==1;
 if(!v)today();
 if(v===1){map.invalidateSize();show(i,p?.day??day);if(p)choose(p,true)}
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
  lastPos=ll;$('.locate').textContent='Beni göster';nearby();
 },e=>{navigator.geolocation.clearWatch(watch);watch=null;$('.locate').textContent=e.code===1?'Konum izni gerekli':'Tekrar dene'}, {enableHighAccuracy:true,timeout:15000,maximumAge:10000});
};
const symbols=['M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15','M4 16V6q0-3 8-3t8 3v10q0 2-2 2H6q-2 0-2-2ZM4 11h16M7 14h1m8 0h1M7 18v3m10-3v3',path.Konaklama];
['Bugün','Harita','Ulaşım','Konaklama'].forEach((name,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[i]+'"/></svg>'+name;
 b.onclick=()=>{if(i===0){day=current();autoDay=true}navigate(i)};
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
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('#cacheState').textContent='Plan ve şehir haritaları çevrimdışına hazır. Yol tarifleri için internet gerekir.'}).catch(()=>{$('#cacheState').textContent='Çevrimdışı kayıt tamamlanamadı.'});
}

'use strict';
const $=s=>document.querySelector(s);
const cities=JSON.parse($('.map-data').textContent);
const trips=[
 ['22 Ocak','12.45','13.30','İstanbul SAW','Prag PRG · T1','Pegasus PC301'],
 ['24 Ocak','02.20','06.20','Praha Hlavní nádraží','Viyana VIB · Erdberg','FlixBus'],
 ['26 Ocak','08.50','10.20','Wien Hbf · Südtiroler Platz','Bratislava Nivy','RegioJet'],
 ['26 Ocak','20.10','22.45','Bratislava Nivy','Budapeşte Népliget','FlixBus'],
 ['30 Ocak','10.20','14.25','Budapeşte BUD · T2','İstanbul SAW','Pegasus PC334']
];
const nights=[
 ['22–23 Ocak · 1 gece','Dělnická 24, Praha 7 · Holešovice','Çıkış sonrası bagaj bırakma imkânı teyit edilmeli.'],
 ['24–26 Ocak · 2 gece','Sonnwendgasse 11, 1100 Wien','06.20 varışı için erken giriş teyit edilmeli.'],
 ['26 Ocak · Günübirlik','Nivy terminalinde varıştan kalkışa 9 saat 50 dakika.',''],
 ['26–30 Ocak · 4 gece','Oktogon 4, 1067 Budapest','22.45 varışı için geç giriş teyit edilmeli.']
];
const map=L.map('map',{zoomSnap:.25,worldCopyJump:true,zoomControl:true});
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:20,maxNativeZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
const layer=L.layerGroup().addTo(map);
const coords=p=>[p.lat,p.lon];
let city,point,bounds,fallback,markers=new Map();
tiles.on('tileerror',()=>{$('.offline').hidden=false;if(fallback)fallback.addTo(map)});
tiles.on('loading',()=>{$('.offline').hidden=true;if(fallback)fallback.remove()});
const path={
 'Varış':'M4 5v12h16M9 5l10 9m-7 0h7V7',
 'Kalkış':'M4 5v14h16M9 14L19 4m-7 0h7v7',
 'Konaklama':'M2 20V5m0 11h20v4m0-4v-5H10v5M5 10h2v2H5z'
};
function heading(label,date){
 return '<header><strong><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path[label]+'"/></svg>'+label+'</strong>'+date+'</header>';
}
function itinerary(i){
 const host=city.points.find(p=>p.kind==='h');
 const [date,address,note]=nights[i];
 $('.itinerary').innerHTML=trips.slice(i,i+2).map(([day,start,end,a,b,company],k)=>
 '<article class="pass">'+heading(k?'Kalkış':'Varış',day)+'<div class="times">'+start+'<i></i>'+end+'</div><small>'+a+' → '+b+'</small><small>'+company+'</small>'+(!i&&k?'<em>23’ünü 24’üne bağlayan gece</em>':'')+'</article>').join('')+
 (host?'<button class="pass stay">':'<article class="pass stay">')+heading('Konaklama',date)+'<b>'+(host?host.name+' ↗':'Konaklama yok')+'</b><small>'+address+'</small><small>'+note+'</small>'+(host?'</button>':'</article>');
 if(host)$('.stay').onclick=()=>choose(host,true);
}
function fit(){map.fitBounds(bounds,{padding:mapDay===-2?[65,55]:[32,32],animate:false})}
const owner=new Map(cities.flatMap(c=>c.points.map(p=>[p,c])));
const pointKey=p=>owner.get(p).key+'-'+p.id;
const pointNumber=p=>mapDay<0&&p.kind==='g'?city.points.indexOf(p)+1:p.label;
const pointName=p=>(mapDay===-2?owner.get(p).city+' · ':'')+p.name;
const clusters=L.layerGroup().addTo(map);
const savedMaps=L.layerGroup().addTo(map);
function updateOverview(){
 clusters.clearLayers();
 const grouped=mapDay===-2&&map.getZoom()<11;
 $('#map').classList.toggle('grouped',grouped);
 if(!grouped)return;
 for(const c of cities){
  const group=c.points.filter(p=>p.kind==='g');
  const icon=L.divIcon({className:'cityCluster',html:c.city+' · '+group.length,iconSize:[106,35],iconAnchor:[c.key==='viyana'?103:c.key==='bratislava'?3:53,17]});
  const bounds=L.latLngBounds(c.points.map(coords));
  L.marker(bounds.getCenter(),{icon,title:c.city}).on('click',()=>map.fitBounds(bounds,{padding:[28,28],animate:false,minZoom:11})).addTo(clusters);
 }
}
map.on('zoomend',updateOverview);
function choose(p,focus){
 point=p;
 refreshPins();
 let hours=$('#hours');
 if(!hours){hours=document.createElement('a');hours.id='hours';hours.target='_blank';hours.rel='noopener';hours.className='btn';hours.textContent='Saatleri kontrol et ↗';$('.selection').append(hours)}
 hours.hidden=p.kind!=='g';

 hours.href=p.source||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name+' '+owner.get(p).city);
 for(const [item,m] of markers){
  m.getElement()?.classList.toggle('active',item===p);
  m.setZIndexOffset(item===p?1000:item.kind==='g'?0:500);
 }
 for(const row of $('.list').children)row.setAttribute('aria-pressed',String(row.dataset.point===pointKey(p)));
 $('.selected-name').textContent=pointNumber(p)+' · '+p.name;
 $('.selected-note').textContent=owner.get(p).city+' · '+(p.kind==='g'?((22+p.day)+' Ocak'+(p.visit?' · '+p.visit:'')):p.kind==='h'?'Konaklama':'Ulaşım noktası');
 $('.maps-link').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(coords(p).join(','))+'&travelmode=walking';
 if(focus){
  map.setView(coords(p),Math.max(map.getZoom(),16),{animate:false});
  markers.get(p).openTooltip();
  const rect=$('#map').getBoundingClientRect();
  if(rect.bottom>innerHeight||rect.top<0)$('#map').scrollIntoView({block:'center'});
  if(!mobile.matches)$('.list').scrollTop=$('.list [aria-pressed=true]').offsetTop-110;
 }
 try{localStorage.setItem('tour-city',city.key)}catch{}
}
const routes=JSON.parse($('#routes').textContent);
const km=m=>(m/1000).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:2})+' km';
let mapDay=0,stationMode='hostel',useTransit=true;
function show(i,d=-1){
 window.dispatchEvent(new Event('tripview'));
 const base=cities[i],days=plan.flatMap(([j],k)=>i===j?[k]:[]);
 mapDay=d<0?d:days.includes(d)?d:(i===1&&day===4?3:days[0]);
 const overview=mapDay===-2,all=mapDay<0;
 const r=routes[mapDay],places=overview?routes.flatMap((_,d)=>stops(d)):all?days.flatMap(stops):stops(mapDay);
 const extras=(overview?cities:[base]).flatMap(c=>c.points.filter(p=>p.kind!=='g'));
 city={...base,points:[...places,...extras]};
 $('#routeDays').replaceChildren();
 for(const n of (overview?[]:[-1,...days])){
  const b=document.createElement('button');b.textContent=n===-1?'Tüm duraklar':(22+n)+' Ocak';b.setAttribute('aria-pressed',n===mapDay);
  b.onclick=()=>show(i,n);$('#routeDays').append(b);
 }
 const mixed=!!r&&mapDay!==4&&useTransit;
 const {line,extra,meters:total}=walkPlan(mapDay,mixed,stationMode);
 $('#routeDays').hidden=overview;
 $('#routeInfo').hidden=all;
 $('.itinerary').hidden=overview;
 $('.trip-note').hidden=overview;
 $('.legend .text-muted').textContent=all?'Yeşil numara = gezildi':'Çizgi = yaya güzergâhı';
 $('.fit-map').textContent=all?'Tümünü göster':'Rotaya dön';
 $('#routeInfo').innerHTML=all?'':routeSummary(mapDay,mixed,stationMode);
 if(r&&mapDay!==4){
  const toggle=document.createElement('button');
  toggle.className='btn';
  toggle.textContent=mixed?'Tam yürüyüşü göster':'Toplu taşımayla kısalt';
  toggle.onclick=()=>{useTransit=!useTransit;show(i,mapDay)};
  $('#routeInfo').append(toggle);
 }
 if(mapDay===1){
  const pick=document.createElement('select');pick.setAttribute('aria-label','Prag dönüş seçimi');
  for(const [value,name] of [['hostel','Hostele dön'],['direct','Doğrudan terminale git'],['bag','Hostelden bagajı al → Terminal']]){
   pick.add(new Option(name,value,false,value===stationMode));
  }
  pick.onchange=()=>{stationMode=pick.value;show(i,mapDay)};
  $('#routeInfo').append(pick);
 }
 $("#geo").textContent="";
 savedMaps.clearLayers();
 if(overview&&!navigator.onLine){
  for(const c of cities){
   const o=map.project([...c.center].reverse(),c.z).subtract(L.point(c.screen).divideBy(2));
   L.imageOverlay(c.image,[map.unproject(o,c.z),map.unproject(o.add(c.size),c.z)],{pane:'tilePane',zIndex:0}).addTo(savedMaps);
  }
 }
 if(fallback)fallback.remove();
 const origin=map.project([...city.center].reverse(),city.z).subtract(L.point(city.screen).divideBy(2));
 fallback=L.imageOverlay(city.image,[map.unproject(origin,city.z),map.unproject(origin.add(city.size),city.z)],{pane:'tilePane',zIndex:0});

 layer.clearLayers();markers.clear();
 for(const t of $('.cities').children)t.setAttribute('aria-pressed',String(t.dataset.city===(overview?'all':city.key)));
 if(!overview)itinerary(i);
 $('.city-summary').textContent=all?(overview?'4 şehir':city.city)+' · '+places.length+' durak':r?city.city+' · '+places.length+' durak · '+km(total):'Budapeşte · Dönüş günü';
 $('.trip-note').textContent=city.note;
 $('.list').replaceChildren();
 $('.stops-details summary').textContent='Durak listesi · '+city.points.length+' nokta';

 bounds=L.latLngBounds(city.points.map(coords));
 for(const geo of [line,extra?.line].filter(Boolean)){
  for(const [color,weight] of [['white',8],['#2350d8',4]]){
   const trail=L.geoJSON(geo,{style:{color,weight},interactive:false}).addTo(layer);
   bounds.extend(trail.getBounds());
  }
 }
 fit();
 if(overview){fallback=null;$('.offline').hidden=true}else if(!navigator.onLine)fallback.addTo(map);
 updateOverview();
 for(const p of city.points){
  const icon=L.divIcon({className:'pin '+p.kind,html:pointNumber(p),iconSize:[30,30]});
  const marker=L.marker(coords(p),{icon,title:pointName(p)}).bindTooltip(pointName(p),{direction:'top',offset:[0,-16]}).addTo(layer);
  marker.on('click',()=>{choose(p,false);if(map.getZoom()<15)map.setView(coords(p),15,{animate:false});marker.openTooltip()});markers.set(p,marker);
  const row=document.createElement('button');row.className='btn';row.dataset.point=pointKey(p);row.dataset.kind=p.kind;
  row.innerHTML='<b>'+pointNumber(p)+'</b>';row.append(pointName(p));row.onclick=()=>choose(p,true);$('.list').append(row);
 }
 $('.list').scrollTop=0;choose(city.points[0],false);nearby();
}
const mobile=matchMedia('(max-width:900px)');
function adjust(){ $('.stops-details').open=!mobile.matches }
mobile.addEventListener('change',adjust);adjust();
cities.forEach((c,i)=>{
 const t=document.createElement('button');t.dataset.city=c.key;t.innerHTML='<i class="flag '+c.key+'"></i>'+c.city;
 t.onclick=()=>show(i);$('.cities').append(t);
});
const allCities=document.createElement('button');
allCities.dataset.city='all';
allCities.innerHTML='<svg width="21" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg>4 şehir';
allCities.onclick=()=>show(0,-2);
$('.cities').append(allCities);
$('.fit-map').onclick=fit;
function expand(){document.body.classList.toggle('full');map.invalidateSize()}
$('.expand').onclick=$('.close-map').onclick=expand;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('full'))expand()});
for(const [selector,step] of [['.prev',-1],['.next',1]])$(selector).onclick=()=>{
 const list=city.points;choose(list[(list.indexOf(point)+step+list.length)%list.length],true);
};

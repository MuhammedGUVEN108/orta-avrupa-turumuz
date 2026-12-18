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
function fit(){map.fitBounds(bounds,{padding:[32,32],animate:false})}
function choose(p,focus){
 point=p;
 refreshPins();
 let hours=$('#hours');
 if(!hours){hours=document.createElement('a');hours.id='hours';hours.target='_blank';hours.rel='noopener';hours.className='btn';hours.textContent='Saatleri kontrol et ↗';$('.selection').append(hours)}
 hours.hidden=p.kind!=='g';
 hours.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name+' '+city.city);
 for(const [item,m] of markers){
  m.getElement()?.classList.toggle('active',item===p);
  m.setZIndexOffset(item===p?1000:item.kind==='g'?0:500);
 }
 for(const row of $('.list').children)row.setAttribute('aria-pressed',String(row.dataset.point===p.id));
 $('.selected-name').textContent=p.label+' · '+p.name;
 $('.selected-note').textContent=city.city+' · '+({g:'Gezi durağı',h:'Konaklama',t:'Ulaşım noktası'})[p.kind];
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
let mapDay=0,stationMode='hostel';
function show(i,d=day){
 const base=cities[i],days=plan.flatMap(([j],k)=>i===j?[k]:[]);
 mapDay=days.includes(d)?d:(i===1&&day===4?3:days[0]);
 const r=routes[mapDay],places=stops(mapDay);
 city={...base,points:[...places,...base.points.filter(p=>p.kind!=='g')]};
 $('#routeDays').replaceChildren();
 for(const n of days){
  const b=document.createElement('button');b.textContent=(22+n)+' Ocak';b.setAttribute('aria-pressed',n===mapDay);
  b.onclick=()=>show(i,n);$('#routeDays').append(b);
 }
 const direct=mapDay===1&&stationMode==='direct',bag=mapDay===1&&stationMode==='bag';
 const extra=direct?r.station[0]:bag?r.station[1]:null;
 const total=r?r.meters+(extra?.meters||0)-(direct?r.legs.at(-1):0):0;
 $('#routeInfo').innerHTML=extra?'<strong>'+(direct?'Hostel → gezi → terminal':'Hostel → gezi → hostel → terminal')+' · '+km(total)+'</strong><div>Terminale son yürüyüş '+km(extra.meters)+'. Peronu biletle doğrulayın.</div>':routeSummary(mapDay);
 if(mapDay===1){
  const pick=document.createElement('select');pick.setAttribute('aria-label','Prag dönüş seçimi');
  for(const [value,name] of [['hostel','Hostele dön'],['direct','Doğrudan terminale git'],['bag','Hostelden bagajı al → Terminal']]){
   pick.add(new Option(name,value,false,value===stationMode));
  }
  pick.onchange=()=>{stationMode=pick.value;show(i,mapDay)};
  $('#routeInfo').append(pick);
 }
 $("#geo").textContent="";
 if(fallback)fallback.remove();
 const origin=map.project([...city.center].reverse(),city.z).subtract(L.point(city.screen).divideBy(2));
 fallback=L.imageOverlay(city.image,[map.unproject(origin,city.z),map.unproject(origin.add(city.size),city.z)],{pane:'tilePane',zIndex:0});

 layer.clearLayers();markers.clear();
 for(const t of $('.cities').children)t.setAttribute('aria-pressed',String(t.dataset.city===city.key));
 itinerary(i);
 $('.city-summary').textContent=r?city.city+' · '+places.length+' durak · '+km(total):'Budapeşte · Dönüş günü';
 $('.trip-note').textContent=city.note;
 $('.list').replaceChildren();
 $('.stops-details summary').textContent='Durak listesi · '+city.points.length+' nokta';
 const line=direct?{type:'LineString',coordinates:r.line.coordinates.slice(0,r.end+1)}:r?.line;
 bounds=L.latLngBounds(city.points.map(coords));
 for(const geo of [line,extra?.line].filter(Boolean)){
  for(const [color,weight] of [['white',8],['#2350d8',4]]){
   const trail=L.geoJSON(geo,{style:{color,weight},interactive:false}).addTo(layer);
   bounds.extend(trail.getBounds());
  }
 }
 fit();
 if(!navigator.onLine)fallback.addTo(map);
 for(const p of city.points){
  const icon=L.divIcon({className:'pin '+p.kind,html:p.label,iconSize:[30,30]});
  const marker=L.marker(coords(p),{icon,title:p.name}).bindTooltip(p.name,{direction:'top',offset:[0,-16]}).addTo(layer);
  marker.on('click',()=>{choose(p,false);if(map.getZoom()<15)map.setView(coords(p),15,{animate:false});marker.openTooltip()});markers.set(p,marker);
  const row=document.createElement('button');row.className='btn';row.dataset.point=p.id;row.dataset.kind=p.kind;
  row.innerHTML='<b>'+p.label+'</b>';row.append(p.name);row.onclick=()=>choose(p,true);$('.list').append(row);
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
$('.fit-map').onclick=fit;
function expand(){document.body.classList.toggle('full');map.invalidateSize()}
$('.expand').onclick=$('.close-map').onclick=expand;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('full'))expand()});
for(const [selector,step] of [['.prev',-1],['.next',1]])$(selector).onclick=()=>{
 const list=city.points;choose(list[(list.indexOf(point)+step+list.length)%list.length],true);
};

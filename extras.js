'use strict';
(()=>{
 const names={TRY:'Türk lirası',EUR:'Euro',CZK:'Çek korunası',HUF:'Macar forinti'};
 const cash=$('#money'),amount=$('#amount'),unit=$('#unit');
 let fx={date:'2026-12-18',base:'EUR',rates:{CZK:24.5,HUF:365.7,TRY:55.0372}};
 const valid=q=>q?.base==='EUR'&&/^\d{4}-\d\d-\d\d$/.test(q.date)&&['CZK','HUF','TRY'].every(k=>Number.isFinite(q.rates?.[k])&&q.rates[k]>0);
 try{const f=JSON.parse(localStorage.getItem('trip-fx'));if(valid(f)&&f.date>=fx.date)fx=f}catch{}
 for(const k of Object.keys(names))unit.add(new Option(k,k));
 function convert(){
  const input=amount.value.trim().replace(/\s/g,'').replace(/\.(?=\d{3}(?:\.|,|$))/g,'').replace(',','.');
  const values=$('#values'),rates={...fx.rates,EUR:1};values.replaceChildren();
  if(!/^\d+(\.\d*)?$/.test(input)||Number(input)>1e12){values.textContent='Geçerli bir tutar girin.';return}
  for(const k of Object.keys(names)){
   if(k===unit.value)continue;
   const sum=Number(input)/rates[unit.value]*rates[k];
   const row=document.createElement('button');
   const n=sum.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:sum>0&&sum<1?4:2});
   row.innerHTML='<span>'+names[k]+'</span><strong>'+n+' '+k+'</strong>';
   row.title='Bu tutarı başka para birimlerine çevir';
   row.onclick=()=>{amount.value=sum.toFixed(6).replace('.',',');unit.value=k;convert()};
   values.append(row);
  }
 }
 function status(note){$('#rateDate').textContent=note+' · '+fx.date.split('-').reverse().join('.')}
 async function refresh(){
  if(!navigator.onLine){status('Çevrimdışı · kayıtlı kur');return}
  $('#renew').disabled=true;status('Kur kontrol ediliyor');
  try{
   const r=await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=TRY,CZK,HUF',{cache:'no-store',signal:AbortSignal.timeout(8000)});
   const f=await r.json();
   if(!r.ok||!valid(f)||f.date<fx.date)throw Error();
   fx=f;try{localStorage.setItem('trip-fx',JSON.stringify(f))}catch{}
   status('Son yayımlanan kur');convert();
  }catch{status('Güncellenemedi · kayıtlı kur')}
  finally{$('#renew').disabled=false}
 }
 $('#exchange').onclick=()=>{
  const k=view===1&&mapDay!==-2?city.key:cities[plan[day][0]].key;
  unit.value=({prag:'CZK',budapeste:'HUF'})[k]||'EUR';
  convert();cash.showModal();amount.select();refresh();
 };
 amount.oninput=unit.onchange=convert;$('#renew').onclick=refresh;
 cash.onclick=e=>{if(e.target===cash&&e.clientY<cash.getBoundingClientRect().top)cash.close()};
 const layer=L.layerGroup().addTo(map),box=$('#facilities'),sw=$('#wcSwitch');
 let entries=[],enabled=false,free=false,error=false;
 box.innerHTML='<div class="between"><strong id="wcTitle"></strong><label><input id="free" type="checkbox"> Ücretsiz</label></div><div id="wcList"></div><small>Kuş uçuşu mesafe. Erişim, saat ve ücret değişebilir. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap katkıcıları</a> · 18.12.2026 · <a href="wc.json">ODbL</a></small>';
 const fee=p=>p[2]==='yes'?'Ücretli':p[2]==='no'?'Ücretsiz':'Ücret bilinmiyor';
 function popup(p){
  const el=document.createElement('div');
  const h=document.createElement('strong');h.textContent=p[5]||'Tuvalet';el.append(h);
  for(const str of [fee(p),p[7]?'':'Erişim teyitsiz',p[3]==='yes'?'Tekerlekli sandalye erişimi var':'',p[4]||'Açılış saati bilinmiyor']){
   if(str){const line=document.createElement('div');line.textContent=str;el.append(line)}
  }
  el.insertAdjacentHTML('beforeend',link('Yürüyerek git',p.slice(0,2).join(','),'walking'));
  return el;
 }
 function openWC(p){
  const ll=p.slice(0,2);
  map.setView(ll,Math.max(17,map.getZoom()),{animate:false});
  L.popup({maxWidth:220,autoPan:false}).setLatLng(ll).setContent(popup(p)).openOn(map);
 }
 function display(){
  layer.clearLayers();if(!enabled)return;
  const center=map.getCenter(),gps=lastPos&&map.getBounds().contains(lastPos);
  const ref=gps?lastPos:center;
  const sorted=entries.filter(p=>!free||p[2]==='no').map(p=>[map.distance(ref,p.slice(0,2)),p]).sort((a,b)=>a[0]-b[0]);
  const zoom=map.getZoom(),limit=zoom<11?0:zoom<14?10:zoom<16?27:90;
  const visible=map.getBounds().pad(.05);
  const rows=$('#wcList');rows.replaceChildren();
  $('#wcTitle').textContent=error?'Kayıtlar yüklenemedi':zoom<11?'Şehre yakınlaştırın':gps?'Konumunuza yakın':'Harita merkezine yakın';
  let count=0;const drawn=[];
  for(const [m,p] of sorted){
   const ll=p.slice(0,2);
   const xy=map.latLngToContainerPoint(ll);
   if(count<limit&&visible.contains(ll)&&!drawn.some(q=>q.distanceTo(xy)<43)){
    drawn.push(xy);
    const icon=L.divIcon({className:'wcPin'+(p[2]==='no'?' noFee':''),html:'WC',iconSize:[31,26]});
    L.marker(ll,{icon,zIndexOffset:720,title:fee(p)}).on('click',()=>openWC(p)).addTo(layer);
    count++;
   }
   if(zoom>=11&&rows.childElementCount<3&&m<=10000){
    const b=document.createElement('button');
    b.textContent=(m<1000?Math.round(m)+' m':(m/1000).toLocaleString('tr-TR',{maximumFractionDigits:1})+' km')+' · '+fee(p)+(p[5]?' · '+p[5]:'');
    b.onclick=()=>{openWC(p);$('#map').scrollIntoView({block:'center'})};
    rows.append(b);
   }
   if(count>=limit&&rows.childElementCount>=3)break;
  }
  if(!rows.childElementCount&&zoom>=11)rows.textContent='Bu bölgede uygun kayıt bulunamadı.';
 }
 function set(on){
  enabled=on;$('#map').classList.toggle('wcMode',on);box.hidden=!on;sw.setAttribute('aria-pressed',on);$('#bath').setAttribute('aria-pressed',on);
  if(!on)map.closePopup();
  display();
 }
 sw.onclick=()=>{if(!enabled&&map.getZoom()<11)show(cityNow(),-1);set(!enabled)};
 $('#bath').onclick=()=>{
  if(view!==1)navigate(1,cityNow(),null,true);
  if(map.getZoom()<11)show(cityNow(),-1);
  set(true);$('.atlas').scrollIntoView({block:'start'});
 };
 $('#free').onchange=e=>{free=e.target.checked;map.closePopup();display()};
 map.on('moveend',display);window.addEventListener('tripview',()=>set(false));
 map.on('locationrefresh',()=>{if(enabled)display()});
 fetch('wc.json').then(r=>r.json()).then(data=>{entries=data.points;display()}).catch(()=>{error=true;display()});
})();

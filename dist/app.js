
const dog='cips.png',cat='pamuk.png';
function careEvent(title,text,visible=false,at=Date.now()){return {title,text,visible,at}}
function newCare(r,kind,mins){
 return {kind,staff:r.staff,due:Date.now()+60000*mins,closed:false,seen:false,request:false,events:[careEvent('Takip açıldı',kind)]}
}
function addCare(s){
 const [c,p,,z,l]=s.rows; l.care=newCare(l,'Yeni randevu',120);
 c.care=newCare(c,'İyileşme',180);
 p.care=newCare(p,'Yatış',-18);
 z.care=newCare(z,'Ziyaret sonrası',75);
 for(const [record,msg,minutes] of [[c,'İyileşmenin 8. haftasındayız. Kontrol randevunuz aile ekranında kayıtlı.',175],[p,'Pamuk mamasını yedi. Klinikte gözlemimiz sürüyor.',120],[z,'Kontrol tamamlandı. Görüşmeyle ilgili bir sorunuz varsa arama isteyebilirsiniz.',55]]){
  const t=Date.now()-minutes*60000;
  record.care.events[0].at=t-300000;
  record.care.events.push(careEvent('Klinik notu',msg,true,t));
  record.publicNote=msg
 }
 z.care.seen=true;z.care.events.push(careEvent('Aile okudu','Bilgi alındı.',true,Date.now()-1800000));
 return s
}
function completePromise(c,kind,due,at,fulfilled){
 c.promises??=[];
 c.promises.push({kind,due,at,fulfilled,onTime:fulfilled&&at<=due})
}
function careAction(s,r,a){
 const now=Date.now();
 if(a.type==='care-start'){
  assert(!r.care&&r.staff,'Bu takip zaten var veya sorumlu seçilmedi.');
  assert(['Yatış','İyileşme','Ziyaret sonrası','Yeni randevu'].includes(a.kind),'Takip türü seçin.');
  checkWhen(a.when);r.care=newCare(r,a.kind,(Date.parse(a.when)-now)/60000);if(r.publicNote)r.care.events.push(careEvent('Klinik notu',r.publicNote,true));r.history.push('Takip başlatıldı');return s
 }
 const c=r.care;assert(c&&!c.closed,'Bu takip kapalı.');
 const log=(title,text,visible=false)=>{c.events.push(careEvent(title,text,visible));r.history.push(title)};
 const txt=clean(a.text,480);
 switch(a.type){
 case 'care-edit':
  checkWhen(a.when);assert(['Cihan','Özlem','Resepsiyon'].includes(a.staff),'Sorumlu seçin.');
  if(field(c.due)!==a.when){
   completePromise(c,'Bilgi',c.due,now,false);
   log('Önceki saat değişti',stamp(c.due)+' için eski söz raporda korunur.')}
  c.staff=a.staff;if(field(c.due)!==a.when)c.due=Date.parse(a.when);log('Takip planı değişti',c.staff+' · '+pretty(a.when));break;
 case 'care-report':
  assert(a.confirm&&txt,'Aile notunu kontrol edip onaylayın.');checkWhen(a.when);
  completePromise(c,'Bilgi',c.due,now,true);c.due=Date.parse(a.when);c.seen=false;r.publicNote=txt;log('Klinik notu',txt,true);break;
 case 'care-read':
  assert(!c.seen&&r.publicNote,'Okunacak yeni not yok.');c.seen=true;log('Aile okudu','Bilgi alındı.',true);break;
 case 'care-request':
  assert(!c.request,'Mevcut arama talebi açık.');
  c.request=true;
  c.callDue=now+30*60000;log('Aile arama istedi',txt||'Geri dönüş bekleniyor.',true);break;
 case 'care-called':
  assert(c.request&&a.confirm,'Önce görüşmeyi teyit edin.');completePromise(c,'Arama',c.callDue,now,true);completePromise(c,'Bilgi',c.due,now,true);c.request=false;c.callDue=null;
  checkWhen(a.when);c.due=Date.parse(a.when);log('Görüşme yapıldı','Arama talebi karşılandı.',true);break;
 case 'care-finish':
  assert(!c.request,'Önce arama talebini sonuçlandırın.');
  assert(a.confirm&&txt,'Sonucu yazıp onaylayın.');completePromise(c,'Bilgi',c.due,now,false);c.closed=true;c.closedAt=now;log('Takip tamamlandı',txt);break;
 case 'care-rebook':{
  assert(!c.request&&r.status==='missed'&&!r.stopped&&a.confirm,'Önce açık aramayı tamamlayın, iletişim tercihini ve aile onayını kontrol edin.');
  checkWhen(a.when);assert(available(s,a.when,r.id),'Bu saat dolu.');
  assert(!s.rows.some(z=>active(z)&&z.phone===r.phone&&z.name===r.name&&z.kind===r.kind),'Bu iş için zaten açık bir kayıt var.');
  const child={id:++s.serial,owner:r.owner,name:r.name,phone:r.phone,staff:c.staff,kind:r.kind,when:a.when,status:'booked',source:'Takip',created:now,note:'',publicNote:'',requested:'',parent:r.id,history:['Takipten oluşturuldu #'+r.id,'Saat onaylandı']};
  completePromise(c,'Bilgi',c.due,now,true);c.closed=true;c.closedAt=now;c.child=child.id;log('Yeni randevu onaylandı',pretty(a.when),true);s.rows.unshift(child);break
 }
 default:throw Error('Bilinmeyen işlem.')
 }
 return s
}

const phases={new:'Bekliyor',booked:'Onaylı',change:'Değişiklik',done:'Geldi',cancelled:'İptal',missed:'Gelmedi',closed:'Arandı'};
const active=r=>['new','booked','change'].includes(r.status);
const two=n=>String(n).padStart(2,'0');
const dayOf=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
function future(n=1){let d=new Date();d.setDate(d.getDate()+n);return dayOf(d)}
function pretty(slot){if(!slot)return 'Saat seçilmedi';return new Date(slot).toLocaleString('tr-TR',{day:'numeric',month:'short',weekday:'short',hour:'2-digit',minute:'2-digit'})}
function seed(){
 const make=(id,name,kind,n,time,status,source,staff)=>({id,name,kind,when:future(n)+'T'+time,phone:'0500000000'+id,owner:'Örnek kişi '+id,staff,status,source,history:['Talep alındı',...(staff?['Sorumlu '+staff]:[]),...(status!=='new'?[phases[status]]:[])],publicNote:'',note:'',requested:'',created:Date.now()-3600000*id});
 const initial={rows:[make(1,'Cips','Kontrol',2,'10:30','booked','Hatırlatma','Cihan'),make(2,'Pamuk','Geri arama',-1,'11:30','closed','Kapı QR','Özlem'),make(3,'Mırmır','Aşı',1,'15:00','new','Web',''),make(4,'Zeytin','Kontrol',-1,'12:00','done','Hatırlatma','Cihan'),make(5,'Luna','Kontrol',-1,'13:00','missed','Web','Özlem'),make(6,'Tarçın','Geri arama',1,'11:00','new','Kapı QR','Resepsiyon')],updates:[],serial:6};return addCare(initial);
}
function assert(ok,message){if(!ok)throw Error(message)}
function clean(s,n=80){return String(s||'').trim().slice(0,n)}
function checkWhen(w){assert(typeof w==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(w)&&Number.isFinite(Date.parse(w))&&Date.parse(w)>Date.now()&&dayOf(new Date(w))===w.slice(0,10),'Gelecek bir gün ve geçerli saat seçin.')}
function available(s,when,id){return !s.rows.some(z=>z.id!==id&&(z.status==='booked'||(z.status==='change'&&z.hold))&&Math.abs(Date.parse(z.when)-Date.parse(when))<1800000)}
function openings(s,r){
 if(r.status!=='new'||!r.early||r.kind==='Geri arama'||r.stopped)return [];
 return s.rows.filter(z=>z.vacated&&z.kind===r.kind&&z.when<r.when&&Date.parse(z.when)>Date.now()&&available(s,z.when,r.id))
}
function apply(old,a){
 const S=structuredClone(old);
 if(a.type==='reset')return seed();
 if(a.type==='create'){
  let name=clean(a.name,48),owner=clean(a.owner,48),phone=clean(a.phone).replace(/\D/g,''),kind=a.kind,source=a.source;
  if(phone.length===10)phone='0'+phone;
  assert(name&&owner&&/^05\d{9}$/.test(phone),'İsimleri ve 05 ile başlayan örnek telefon numarasını kontrol edin.');
  assert(['Kontrol','Aşı','Geri arama','Muayene'].includes(kind)&&['Hatırlatma','Web','Kapı QR'].includes(source),'Geçersiz talep türü.');
  checkWhen(a.when);
  assert(!S.rows.some(r=>active(r)&&r.phone===phone&&r.name.toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')&&r.kind===kind&&r.when===a.when),'Bu talep zaten listede.');
  S.rows.unshift({id:++S.serial,owner,name,phone,kind,source,early:a.early===true&&kind!=='Geri arama',when:a.when,status:'new',staff:'',note:'',publicNote:'',requested:'',created:Date.now(),history:['Talep alındı']});return S;
 }
 let r=S.rows.find(r=>r.id===a.id);assert(r,'Kayıt bulunamadı.');
 if(a.type.startsWith('care-'))return careAction(S,r,a);
 let label=''; const phase=s=>{r.status=s;label=phases[s]};
 const need=()=>assert(active(r),'Bu işlem kapanmış.');
 switch(a.type){
 case 'assign':need();assert(['Cihan','Özlem','Resepsiyon'].includes(a.staff),'Sorumlu seçin.');r.staff=a.staff;label='Sorumlu '+r.staff;break;
 case 'note':r.note=clean(a.text,800);return S;
 case 'publish':assert(a.confirm===true&&clean(a.text,480),'Paylaşımı onaylayın ve metin ekleyin.');assert(!r.care?.closed,'Takip tamamlandı.');r.publicNote=clean(a.text,480);if(r.care&&!r.care.closed){r.care.events.push(careEvent('Klinik notu',r.publicNote,true));r.care.seen=false;} label='Aile için yeni not';break;
 case 'change':need();assert(r.kind!=='Geri arama','Saat değişikliği yalnızca randevular içindir.');checkWhen(a.when);assert(a.when!==r.when,'Farklı bir saat seçin.');r.requested=a.when;r.hold=!!r.hold||r.status==='booked';phase('change');label='Yeni saat talebi, '+pretty(a.when);break;
 case 'approve':assert(['new','change'].includes(r.status)&&r.kind!=='Geri arama','Önce açık talep seçin.');assert(r.staff,'Önce bir sorumlu atayın.');checkWhen(a.when);
  assert(available(S,a.when,r.id),'Bu saat dolu. En az 30 dakika aralık bırakın.');
  if(a.when!==(r.requested||r.when))assert(a.confirm===true,'Farklı saat için ailenin onayını doğrulayın.');
  r.refilled=!!openings(S,r).find(z=>z.when===a.when);
  for(const z of S.rows)if(z.vacated&&Math.abs(Date.parse(z.when)-Date.parse(a.when))<1800000)z.vacated=false;
  r.when=a.when;r.requested='';r.hold=false;phase('booked');label='Onaylandı, '+pretty(r.when);break;
 case 'retry':need();assert(r.kind==='Geri arama'&&r.staff,'Arama için sorumlu atayın.');checkWhen(a.when);assert(r.when!==a.when,'Yeni bir saat seçin.');r.when=a.when;label='Ulaşılamadı, tekrar ara '+pretty(r.when);break;
 case 'stop':need();r.stopped=!r.stopped;label=r.stopped?'Hatırlatma durduruldu':'Hatırlatma açıldı';break;
 case 'cancel':need();r.reason=clean(a.reason,60)||'Belirtilmedi';r.vacated=r.status==='booked'||!!r.hold;r.requested='';r.hold=false;phase('cancelled');label='İptal · '+r.reason;break;
 case 'close':need();assert(r.kind==='Geri arama'&&r.staff,'Sorumlu atanan bir arama seçin.');phase('closed');break;
 case 'done':case 'missed':assert(r.status==='booked','Yalnızca onaylı randevuyu sonuçlandırın.');phase(a.type);if(!r.care)r.care=newCare(r,a.type==='missed'?'Yeni randevu':'Ziyaret sonrası',a.type==='missed'?60:1440);else if(a.type==='missed'){r.care.closed=false;r.care.kind='Yeni randevu';r.care.due=Math.min(r.care.due,Date.now()+3600000);r.care.events.push(careEvent('Randevu kaçırıldı','Yeni saat için takip gerekiyor.'))}break;
 default:throw Error('İşlem tanımsız.');
 }
 r.history.push(label); S.updates.unshift({id:r.id,label,at:Date.now()});S.updates.length=Math.min(100,S.updates.length);return S
}
function reminder(r){if(r.status!=='booked'||r.stopped||Date.parse(r.when)<=Date.now())return '';return 'Merhaba '+r.owner+', '+r.name+' için '+pretty(r.when)+' tarihli '+r.kind.toLocaleLowerCase('tr')+' randevunuzu hatırlatırız. Değişiklik için kliniğe ulaşabilirsiniz. SuVita Veteriner Kliniği'}

const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',heart:'M12 21 4 13C-3 5 7-1 12 6 17-1 27 5 20 13Z',mail:'M4 4h16q2 0 2 2v10q0 2-2 2H9l-5 4v-4q-2 0-2-2V6q0-2 2-2 M7 9h10M7 13h6',chart:'M3 3v18h18 M8 16v-5m5 5V6m5 10v-4',arrow:'m9 6 6 6-6 6',time:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',person:'M5 21v-2a7 5 0 0 1 14 0v2M12 3a4 4 0 1 0 .01 0',check:'m4 12 5 5L20 6',plus:'M12 5v14M5 12h14',list:'M4 5h16M4 12h16M4 19h16'};
const icon=k=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const btn=(a,label,cls='',id='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" data-id="'+id+'">'+label+'</button>';
const options=(arr,cur)=>arr.map(t=>'<option '+(cur===t?'selected':'')+'>'+esc(t)+'</option>').join('');
const online=false;
let state=seed(),version=0,page='home',filter='Tümü',current=1,locked=false,timer;
const record=id=>state.rows.find(r=>r.id===id);
const tips=(msg)=>{clearTimeout(timer);$('toast').textContent=msg;timer=setTimeout(()=>$('toast').textContent='',3900)};
function fail(e){if($('modal').open){$('err').textContent=e.message;$('modal').scrollTop=0}else tips(e.message)}
async function sync(action){
 if(!online){if(action)state=apply(state,action);return}
 let res;try{res=await fetch('/api',action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version,action})}:{cache:'no-store'})}catch{throw Error('Yerel sunucuya erişilemedi. Bağlantıyı kontrol edin.')}
 const obj=await res.json();if(res.status===409){await sync();$('modal').close();render()}
 if(!res.ok)throw Error(obj.error||'Kayıt alınamadı.');state=obj.data;version=obj.version
}
function go(p){page=p;filter='Tümü';$('modal').close();render();window.scrollTo(0,0)}
paths.care='M7 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M8 2h8v5H8zM7 14l3 3 7-7';
const tabs={home:'Klinik',care:'Takip',heart:'Aile',mail:'Mesajlar',chart:'Katkı'};
const filters={'Tümü':()=>true,'Açık işler':active,'Yanıt bekleyen':r=>['new','change'].includes(r.status),'Onaylanan':r=>r.status==='booked','Sonuçlanan':r=>!active(r),'Geri arama':r=>r.kind==='Geri arama'&&active(r),'Atanmamış':r=>!r.staff&&active(r),'Geciken':r=>active(r)&&Date.parse(r.when)<Date.now()};
const rowsFor=f=>state.rows.filter(filters[f]);
const badge=r=>'<span class="badge '+r.status+'">'+phases[r.status]+'</span>';
const pet=r=>'<div class="row pet"><span class="avatar pet'+r.id+'">'+(r.id===1||r.id===2?'<img src="'+(r.id===1?dog:cat)+'" alt="">':esc(Array.from(r.name)[0]))+'</span><div><b>'+esc(r.name)+'</b><small>'+esc(r.kind)+' · '+esc(r.source)+'</small></div></div>';
function line(r){
 return btn('open',pet(r)+'<div class="stamp">'+pretty(r.requested||r.when)+'<small>'+(r.requested?'Yeni talep':r.status==='booked'?'Onaylanan saat':'Talep saati')+'</small></div><div class="who">'+esc(r.staff||'Atanmadı')+'</div>'+badge(r)+'','record',r.id)
}
function lead(title,desc,button=''){return '<div class="bar lead"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+button+'</div>'}
function home(){
 const metrics=['Açık işler','Yanıt bekleyen','Onaylanan','Sonuçlanan'].map((f,i)=>btn('metric','<span>'+f+'<b>'+rowsFor(f).length+'</b></span><i>'+icon(['list','time','person','check'][i])+'</i>','',i)).join('');
 const rows=rowsFor(filter).sort((a,b)=>Number(active(b))-Number(active(a))||(a.requested||a.when).localeCompare(b.requested||b.when));
 const c=record(1);
 return lead('Klinik masası',new Date().toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long'})+' · '+rowsFor('Geciken').length+' geciken talep · '+rowsFor('Atanmamış').length+' atama bekliyor',btn('create',icon('plus')+'Yeni talep','solid'))+
 '<div class="gap">'+careBanner()+(state.rows.some(r=>openings(state,r).length)?'<div class="info">Boş saat için uygun talep var. '+state.rows.filter(r=>openings(state,r).length).map(r=>btn('open',esc(r.name)+' · incele','',r.id)).join(' ')+'</div>':'')+'<div class="hero"><div class="kicker">Takip örneği &nbsp; / &nbsp; Cips</div><h2>'+(c.status==='change'?'Cips yeni bir saat istedi':c.status==='booked'?'Cips’in kontrolü planlandı':'Cips’in randevusu sonuçlandı')+'</h2><p>'+pretty(c.requested||c.when)+' · '+esc(c.staff)+'<br>'+(c.status==='change'?'Eski saat, onaya kadar korunuyor.':c.status==='booked'?'Ailenin saat değişikliği talebini deneyin.':'Sonuç kaydedildi. Hatırlatma kapalı.')+'</p>'+btn(c.status==='booked'?'family':'open',(c.status==='booked'?'Aile ekranını aç':'Kaydı aç')+'','butter',1)+'<img src="'+dog+'" alt="Cips"></div><div class="metrics">'+metrics+'</div><div class="card list" id="queue"><div class="bar"><h2>İş listesi</h2><input id="query" type="search" autocomplete="off" aria-label="İş listesinde ara" placeholder="Hayvan, kişi veya telefon" value="'+esc(query)+'"><select id="filter"  aria-label="İş listesini filtrele">'+options(Object.keys(filters),filter)+'</select></div>'+(rows.map(r=>matchesSearch(r)?line(r):line(r).replace('<button ','<button hidden ')).join('')||'<div class="empty">Bu grupta kayıt yok.</div>')+'</div></div>'
}
const dateInput=(v,t='Tercih edilen tarih ve saat')=>'<label>'+t+'<input required type="datetime-local" name="when" value="'+v+'" min="'+future(0)+'T00:00"></label>';
const form=(type,content,label,id='')=>'<form class="gap" data-type="'+type+'" data-id="'+id+'">'+content+'<div class="actions"><button class="solid" type="submit">'+label+'</button></div></form>';
function family(){
 const r=record(current)||record(1);
 return lead('Hayvan sahibi','SuVita Veteriner Kliniği · Kumbaba Cd. No 14/1, Şile',btn('create',icon('plus')+'Yeni talep','solid'))+'<div class="two"><div class="card gap"><label>Örnek aile kaydı<select id="family">'+state.rows.map(z=>'<option value="'+z.id+'" '+(z.id===r.id?'selected':'')+'>'+esc(z.name)+' · '+esc(z.kind)+' #'+z.id+'</option>').join('')+'</select></label><div class="bar">'+pet(r)+badge(r)+'</div><hr><h3>'+pretty(r.when)+'</h3><p>'+(r.requested?'Yeni tercih '+pretty(r.requested)+(r.hold?'. Önceki saatiniz onaya kadar korunur.':'. Klinik onayı bekleniyor.'):r.status==='new'?'Talep alındı. Ekibin yanıtı bekleniyor.':r.status==='booked'?'Randevunuz onaylandı.':r.care&&!r.care.closed?'Randevu veya arama kaydı kapandı. Takip sürüyor.':'Bu kayıt kapandı.')+'</p>'+familyCare(r)+(r.publicNote&&!r.care?'<div class="info"><b>Klinikten not</b>\n'+esc(r.publicNote)+'</div>':'')+(active(r)?'<div class="actions">'+(r.kind!=='Geri arama'?btn('move','Saat değişikliği iste','solid',r.id):'')+btn('cancel','İptal et','danger',r.id)+'</div>':'')+btn('backoffice','Klinik ekranında incele '+'','',r.id)+'</div><div class="gap"><div class="hero"><div class="kicker">Kapı QR</div><h2>Size dönelim</h2><p>Aranmak istediğiniz saati ekibe iletin.</p>'+btn('callback','Beni arayın','butter')+'<img src="'+cat+'" alt="Pamuk"></div><p class="info">Bu ekran bir simülasyondur. Acil başvuru alınmaz. Gerçek bilgi girmeyin.</p></div></div>'
}
function messages(){
 const sent=state.rows.filter(r=>reminder(r));
 return lead('Hatırlatmalar','Yalnızca önizleme · WhatsApp bağlı değil')+'<div class="gap"><div class="info"><b>Gün özeti</b>\n'+rowsFor('Yanıt bekleyen').length+' talep yanıt bekliyor. '+rowsFor('Geri arama').length+' açık arama ve '+rowsFor('Geciken').length+' geciken iş var.\nSayılar iş listesinden hesaplanır. Metinler şablondur.</div><div class="two">'+(sent.map(r=>'<div class="card gap"><div class="bar">'+pet(r)+badge(r)+'</div><p class="wrap">'+esc(reminder(r))+'</p>'+btn('open','Kaydı incele '+'','',r.id)+'</div>').join('')||'<div class="card">Önizlenebilecek hatırlatma yok.</div>')+'</div><p>Onay bekleyen, durdurulan, iptal edilen ve geçmiş kayıtların taslakları gösterilmez. Mevcut mesaj sisteminiz bu demodan etkilenmez.</p></div>'
}
function summary(){
 const count=phase=>state.rows.filter(r=>r.status===phase).length;
 const visits=count('done'),missed=count('missed'),all=visits+missed;
 const recovered=state.rows.filter(r=>r.refilled&&r.status==='done').length;
 return lead('Ziyaret sonuçları','Tüm örnek kayıtlar · Tamamlanan aramalar ayrı sayılır')+'<div class="card gap"><div class="actions"><span class="badge done">'+visits+' geldi</span><span class="badge missed">'+missed+' gelmedi</span><span class="badge">'+count('cancelled')+' iptal</span><span class="badge">'+count('closed')+' arama tamamlandı</span></div><h3>'+(all?'Katılım %'+Math.round(100*visits/all):'Henüz sonuç yok')+' · '+recovered+' boş saat doldurulup ziyarete dönüştü</h3><p>Katılım yalnızca geldi ve gelmedi olarak işaretlenen randevular üzerinden hesaplanır. Dolan her boşluk ek gelir sağlamayabilir. Aşağıdaki tahmin bu kayıtlardan bağımsızdır.</p></div><br>'
}
function render(){
 $('nav').innerHTML=Object.entries(tabs).map(([k,v])=>btn('nav',icon(k)+v,page===k?'sel':'',k)).join('');
 $('nav').querySelector('.sel').setAttribute('aria-current','page');
 $('mode').innerHTML='<span class="dot"></span>'+(online?'Yerel demo':'Örnek veriler');$('refresh').hidden=!online;
 $('app').innerHTML=page==='home'?home():page==='heart'?family():page==='mail'?messages():page==='care'?carePage():outcomePage()+summary();$('frame').hidden=page!=='chart'
}
function show(t,html){$('title').textContent=t;$('err').textContent='';$('detail').innerHTML=html;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
function create(callback){
 show(callback?'Geri arama isteği':'Yeni talep','<small>Yalnızca örnek bilgiler kullanın. Bu form gerçek bir kliniğe ulaşmaz.</small>'+form('create','<label>Hayvanın adı<input name="name" maxlength="48" value="Limon" required></label><label>Hayvan sahibi<input name="owner" maxlength="48" value="Örnek kişi" required></label><label>Örnek telefon<input type="tel" name="phone" value="05000000009" maxlength="15" required></label><label>Başvuru kanalı<select name="source">'+options(['Web','Kapı QR','Hatırlatma'],callback?'Kapı QR':'Web')+'</select></label><label>Talep<select name="kind">'+options(['Muayene','Kontrol','Aşı','Geri arama'],callback?'Geri arama':'Muayene')+'</select></label>'+dateInput(future(1)+'T14:00')+'<label class="check"><input type="checkbox" name="early">Daha erken bir randevu açılırsa haber almak istiyorum.</label>','Talebi oluştur'))
}
function openRecord(r){
 const call=r.kind==='Geri arama',isOpen=active(r);let html='<div class="bar">'+pet(r)+badge(r)+'</div><p class="wrap">'+esc(r.owner)+' · '+esc(r.phone)+'</p><div class="info"><b>'+pretty(r.when)+'</b>'+(r.requested?'\nYeni tercih '+pretty(r.requested)+(r.hold?'\nEski saat, onaya kadar ayrıldı.':''):'')+'</div>';
 if(isOpen){
 html+=form('assign','<label>Sorumlu<select name="staff" required><option value="">Seçin</option>'+options(['Cihan','Özlem','Resepsiyon'],r.staff)+'</select></label>','Sorumluyu kaydet',r.id);
 if(!r.staff&&openings(state,r).length)html+='<div class="info">Daha erken bir saat açıldı. Ayrıntılar için sorumlu atayın.</div>';
 if(!r.staff)html+='<small>Devam etmek için sorumlu atayın.</small>';
 else if(call)html+=btn('close','Arama tamamlandı','solid',r.id)+'<details><summary>Ulaşılamadı</summary>'+form('retry',dateInput(future(2)+'T14:30','Tekrar aranacak saat'),'Tekrar planla',r.id)+'</details>';
 else if(r.status==='booked')html+='<div class="actions">'+btn('done','Geldi','solid',r.id)+btn('missed','Gelmedi','',r.id)+btn('move','Saati değiştir','',r.id)+'</div><small>Sonuç düğmeleri ziyaret gününü canlandırır.</small>';
 else {
 const empty=openings(state,r)[0];
 if(empty)html+='<div class="info"><b>Uygun bir saat boşaldı</b>\n'+pretty(empty.when)+' · Aile daha erken gelmek istiyor. Önce arayıp teyit edin.</div>';
 html+=form('approve',dateInput(empty?.when||r.requested||r.when,'Onaylanacak saat')+'<label class="check"><input type="checkbox" name="confirm">Tercihten farklı bir saat için aileden onay aldım.</label>','Randevuyu onayla',r.id)
 }
 html+='<div class="actions">'+btn('cancel','İptal et','danger',r.id)+(call?'':btn('stop',r.stopped?'Hatırlatmayı aç':'Hatırlatmayı durdur','',r.id))+'</div>'
 }
 if(r.reason)html+='<p>İptal nedeni · '+esc(r.reason)+'</p>';
 if(r.care)html+=btn('care-show',r.care.closed?'Takip dosyasını aç':'Takip ve aileye bilgi','soft',r.id);
 else if(r.staff)html+=btn('care-start','Takip başlat','soft',r.id);
 html+='<hr><details><summary>Klinik içi not'+(r.note?' · Kayıtlı':'')+'</summary>'+form('note','<label>Aile ekranında gösterilmez<textarea maxlength="800" name="text">'+esc(r.note)+'</textarea></label>','Notu kaydet',r.id)+'</details><details '+(r.id===2?'open':'')+'><summary>Aileye bilgi</summary>'+form('publish','<label>Aile ekranında görünecek metin<textarea name="text" maxlength="480" required>'+esc(r.publicNote||(r.id===2?'Pamuk mamasını yedi. Bir sonraki güncellemeyi saat 17.00’de paylaşacağız.':''))+'</textarea></label><label class="check"><input type="checkbox" name="confirm" required>Metni kontrol ettim. Aile ekranında gösterilsin.</label>','Aile ekranında göster',r.id)+'</details>'+btn('family','Aile görünümü '+'','',r.id)+'<details><summary>İşlem geçmişi</summary><ol>'+r.history.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol></details>';
 show('Kayıt #'+r.id,html);if(r.care)$('detail').querySelector('form[data-type=publish]')?.closest('details')?.remove()
}
async function save(a){
 if(locked)return;locked=true;
 try{
 await sync(a);$('modal').close();
 if(a.type==='reset'){current=1;selectedCare=2;careFilter='Açık';query='';go('home')}
 else if(a.type.startsWith('care-')){selectedCare=a.id;if(a.type==='care-rebook'){query='';go('home');openRecord(record(state.serial))}else if(page==='heart')render();else{careFilter=record(a.id).care.closed?'Biten':'Açık';go('care');scrollCare()}}
 else if(a.type==='create'){current=state.serial;query='';filter='Tümü';render();if(page==='home')openRecord(record(current))}
 else {render();if(['assign','retry','note','publish','stop'].includes(a.type))openRecord(record(a.id))}
 if(!$('modal').open)tips(({approve:'Saat onaylandı.',change:'Yeni saat talebi alındı.',create:'Talebiniz kaydedildi.',cancel:'İptal edildi.',reset:'Örnekler geri yüklendi.'})[a.type]||'Kayıt güncellendi.')
 else $('detail').insertAdjacentHTML('afterbegin','<div class="info" role="status">Kaydedildi.</div>')
 }catch(e){fail(e)}finally{locked=false}
}
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;save({type:f.dataset.type,id:Number(f.dataset.id),...Object.fromEntries(new FormData(f)),early:!!f.querySelector('input[name=early]:checked'),confirm:!!f.querySelector('input[name=confirm]:checked')})});
document.addEventListener('change',e=>{if(e.target.id==='filter'){filter=e.target.value;render()}if(e.target.id==='family'){current=Number(e.target.value);render()}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||locked)return;
 const a=b.dataset.act,key=b.dataset.id,id=Number(key),r=record(id);
 switch(a){
 case 'nav':query='';if(key==='care'){careFilter='Açık';selectedCare=null}go(key);break;
 case 'care-show':if(page!=='care'||!careSets[careFilter](r))careFilter=r.care.closed?'Biten':'Açık';selectedCare=id;go('care');scrollCare();break;
 case 'care-filter':careFilter=key;selectedCare=null;render();break;
 case 'care-called':case 'care-edit':case 'care-start':case 'care-report':case 'care-finish':case 'care-rebook':case 'care-request':careForm(a,r);break;
 case 'care-read':await save({type:a,id});break;
 case 'care-download':downloadStats();break;
 case 'reset':show('Örneklere dön','<p>Eklediğiniz tüm örnekler silinecek. İlk altı kayıt yeniden oluşturulacak.</p>'+btn('do-reset','Sıfırla','danger'));break;
 case 'do-reset':await save({type:'reset'});break;
 case 'refresh':try{await sync();render();tips('Güncellendi.')}catch(e){fail(e)}break;
 case 'dismiss':$('modal').close();break;
 case 'metric':query='';filter=Object.keys(filters)[id+1];render();$('queue').scrollIntoView({block:'nearest'});break;
 case 'open':openRecord(r);break;
 case 'family':current=id;go('heart');break;
 case 'backoffice':go('home');openRecord(r);break;
 case 'create':case 'callback':create(a==='callback');break;
 case 'move':show('Yeni saat iste',form('change',dateInput((r.when===future(3)+'T15:00'?future(4):future(3))+'T15:00','Yeni tercih')+'<small>Yeni saat klinik onayından sonra geçerli olur.</small>','Değişiklik iste',id));break;
 case 'cancel':show('İptal nedeni',form('cancel','<b>'+esc(r.name)+' · '+pretty(r.when)+'</b><label>Neden (isteğe bağlı)<select name="reason">'+options(['Belirtilmedi','Saat uymuyor','Ulaşım','Başka güne ertelendi','İhtiyaç kalmadı','Diğer'])+'</select></label>','İptali onayla',id));break;
 case 'missed':case 'done':case 'close':show('İşlemi doğrula','<p class="wrap">'+esc(r.name)+' · '+pretty(r.when)+'</p><p>Bu kayıt kapanacak. İşlemi onaylıyor musunuz?</p>'+btn('do-'+a,({cancel:'İptali onayla',missed:'Gelmedi olarak kaydet',done:'Geldi olarak kaydet',close:'Aramayı kapat'})[a],'solid',id));break;
 default:await save({type:a.replace(/^do-/,''),id})
 }
});



let selectedCare=2,careFilter='Açık',query='';
const stamp=t=>new Date(t).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const field=t=>{let d=new Date(t);return dayOf(d)+'T'+two(d.getHours())+':'+two(d.getMinutes())};
const deadline=r=>r.care.request?Math.min(r.care.callDue,r.care.due):r.care.due;
const late=r=>!r.care.closed&&deadline(r)<=Date.now();
const careRows=()=>state.rows.filter(r=>r.care);
const outstanding=()=>careRows().filter(r=>!r.care.closed);
const careSets={'Açık':r=>!r.care.closed,'Geciken':late,'Arama':r=>r.care.request,'Biten':r=>r.care.closed};
function matchesSearch(r){return [r.name,r.owner,r.phone,r.staff,r.kind,r.source].join(' ').toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR').trim())}
function scrollCare(){if(window.innerWidth<940)document.getElementById('focusCare')?.scrollIntoView({block:'start'})}
function dueLabel(r){
 const c=r.care;
 if(c.closed)return 'Tamamlandı';
 const delta=(deadline(r)-Date.now())/60000;
 const m=Math.ceil(Math.abs(delta));
 const text=m>=1440?Math.floor(m/1440)+' gün':m>=60?Math.floor(m/60)+' sa '+(m%60)+' dk':m+' dk';
 return delta<=0?text+' gecikti':text+' kaldı'
}
function careBanner(){
 const list=outstanding().sort((a,b)=>deadline(a)-deadline(b));
 const r=list.find(x=>x.care.request)||list[0];
 if(!r)return '<div class="info">Tüm takipler tamamlandı.</div>';
 return '<div class="notify bar"><div class="row"><i>'+icon('care')+'</i><div><b>'+esc(r.name)+(r.care.request?' için arama bekleniyor':late(r)?' için bilgi saati geçti':' için sıradaki takip')+'</b><small>'+esc(r.care.staff)+' · '+dueLabel(r)+' · '+list.length+' açık takip</small></div></div>'+btn('care-show','Takibi aç','',r.id)+'</div>'
}
function avatar(r){
 const n=r.parent||r.id;
 return '<span class="avatar pet'+n+'">'+(n===1||n===2?'<img alt="" src="'+(n===1?dog:cat)+'">':esc(Array.from(r.name)[0]))+'</span>'
}
function carePage(){
 const rows=careRows().filter(careSets[careFilter]).sort((a,b)=>Number(b.care.request)-Number(a.care.request)||deadline(a)-deadline(b));
 const r=rows.find(z=>z.id===selectedCare)||rows[0];
 const num=k=>careRows().filter(careSets[k]).length;
 const tabs=Object.keys(careSets).map(k=>btn('care-filter',k+' <b>'+num(k)+'</b>',k===careFilter?'chosen':'',k)).join('');
 const list=rows.map(z=>btn('care-show',avatar(z)+'<div class="wrap"><b>'+esc(z.name)+'</b><small>'+z.care.kind+' · '+esc(z.care.staff)+'</small><span class="'+(late(z)?'hot':'ok')+'">'+(z.care.request?'Arama bekliyor · ':'')+dueLabel(z)+'</span></div>',z.id===r.id?'case picked':'case',z.id)).join('');
 return lead('Takip merkezi','Aileye bir sonraki bilgiyi kim, ne zaman verecek?',btn('nav','Sonuçları gör','soft','chart'))+
 '<div class="gap"><div class="chooser">'+tabs+'</div>'+(r?'<div class="work"><div class="card cases">'+list+'</div><div id="focusCare" class="card gap">'+careDetail(r)+'</div></div>':'<div class="card empty">Bu grupta takip yok.</div>')+'</div>'
}
function careDetail(r){
 const c=r.care;
 return '<div class="bar"><div class="row wrap">'+avatar(r)+'<div><h2>'+esc(r.name)+'</h2><small>'+c.kind+' · '+esc(c.staff)+'</small></div></div>'+btn('family','Aile ekranı','',r.id)+'</div>'+
 (!c.closed?'<div class="promise '+(late(r)?'urgent':'')+'"><small>'+(c.request&&c.callDue<c.due?'Arama için hedef saat':'Sonraki bilgilendirme')+'</small><strong>'+stamp(deadline(r))+'</strong><span>'+icon('time')+' '+dueLabel(r)+'</span></div>':'<div class="info">Takip kapandı · '+stamp(c.closedAt)+'</div>')+
 (c.request?'<div class="callout"><b>Arama talebi · '+stamp(c.callDue)+' öncesi</b><p>'+esc(c.events.findLast(x=>x.title==='Aile arama istedi')?.text)+'</p>'+btn('care-called','Görüşmeyi kaydet','solid',r.id)+'</div>':'')+
 (r.publicNote?'<div class="update"><div class="bar"><b>Son aile notu</b><span class="badge '+(c.seen?'done':'new')+'">'+(c.seen?'Okundu':'Okunmadı')+'</span></div><p class="wrap">'+esc(r.publicNote)+'</p></div>':'')+
 (!c.closed?'<div class="actions">'+(r.status==='missed'&&!r.stopped&&!c.request?btn('care-rebook','Yeni randevu ver','solid',r.id):'')+btn('care-report','Bilgi paylaş','solid',r.id)+btn('care-edit','Devir ve saat','',r.id)+(!c.request?btn('care-finish','Takibi bitir','',r.id):'')+'</div>':'')+
 (c.child?btn('open','Yeni randevu #'+c.child,'solid',c.child):'')+'<hr><h3>Takip geçmişi</h3>'+timeline(c.events)+btn('open','İlgili kayıt #'+r.id,'quiet',r.id)
}
function timeline(events){
 return '<div class="timeline">'+events.slice().reverse().map(e=>'<div><small>'+stamp(e.at)+'</small><b>'+esc(e.title)+'</b><p class="wrap">'+esc(e.text)+'</p></div>').join('')+'</div>'
}
function familyCare(r){
 const c=r.care;if(!c)return '';
 const items=c.events.filter(e=>e.visible);
 return '<section class="gap familycare"><div class="bar"><h3>'+c.kind+'</h3><span class="badge '+(c.closed?'done':'booked')+'">'+(c.closed?'Kapandı':'Takip sürüyor')+'</span></div>'+
 (r.publicNote?'<div class="update"><b>Klinikten son bilgi</b><p class="wrap">'+esc(r.publicNote)+'</p></div>':'')+
 (!c.closed?'<div class="promise"><small>'+(c.request?'Arama talebiniz alındı':'Sonraki bilgilendirme')+'</small><strong>'+stamp(c.request?c.callDue:c.due)+'</strong>'+((c.request?c.callDue:c.due)<Date.now()?'<span>Ekibin güncellemesi bekleniyor.</span>':'')+'</div><div class="actions">'+(r.publicNote?(c.seen?'<span class="badge done">Okudunuz</span>':btn('care-read','Okudum','solid',r.id)):'')+(!c.request?btn('care-request','Aranmak istiyorum','',r.id):'')+'</div>':'')+
 (c.child?btn('family','Yeni randevumu aç','solid',c.child):'')+
 (items.length?'<details><summary>Aile geçmişi</summary>'+timeline(items)+'</details>':'')+
 btn('care-show','Klinikte takibi gör','soft',r.id)+'</section>'
}
function careForm(action,r){
 const c=r.care;
 const next=dateInput(field(action==='care-edit'&&c.due>Date.now()+60000?c.due:Math.max(c?.due||0,Date.now()+60*60000)),'Sonraki bilgilendirme saati');
 const note=(label,required=true)=>'<label>'+label+'<textarea '+(required?'required':'')+' name="text" maxlength="480" placeholder="Örnek bilgi kullanın"></textarea></label>';
 const check=label=>'<label class="check"><input required type="checkbox" name="confirm">'+label+'</label>';
 const open=(t,html,txt)=>show(t,'<b class="wrap">'+esc(r.name)+'</b>'+form(action,html,txt,r.id));
 switch(action){
 case 'care-start':return open('Takip başlat','<label>Takip türü<select name="kind">'+options(['Yatış','İyileşme','Ziyaret sonrası','Yeni randevu'])+'</select></label>'+next,'Takibi oluştur');
 case 'care-edit':return open('Takibi devret','<label>Takip sorumlusu<select name="staff">'+options(['Cihan','Özlem','Resepsiyon'],c.staff)+'</select></label>'+next+'<small>Takip devri randevudaki görevliyi değiştirmez. Eski saat değişirse raporda ertelenmiş olarak kalır.</small>','Planı kaydet');
 case 'care-report':return open('Aileye bilgi ver',note('Aile ekranında gösterilecek not')+next+check('Metni kontrol ettim. Aile ekranında paylaşılmasını onaylıyorum.'),'Aile ekranında göster');
 case 'care-request':return open('Arama iste','<p>Bu örnek form gerçek bir kliniğe ulaşmaz. Acil başvuru için kullanmayın.</p>'+note('Konuyu ekleyin (isteğe bağlı)',false),'Arama talebi oluştur');
 case 'care-called':return open('Görüşmeyi kaydet',check('Aileye ulaştım ve görüştüm.')+next,'Arama talebini kapat');
 case 'care-finish':return open('Takibi tamamla',note('Klinik içi sonuç')+check('Açık bir takip işi kalmadı.'),'Takibi bitir');
 case 'care-rebook':return open('Yeni randevu ver',dateInput(future(2)+'T14:00','Yeni randevu')+check('Aile yeni tarihi ve saati onayladı.'),'Randevuyu onayla')
 }
}
function commitments(){
 const past=careRows().flatMap(r=>r.care.promises||[]);
 const result={timely:0,late:0,changed:0,open:0,pending:0};
 for(const a of past){if(a.onTime)result.timely++;else if(a.fulfilled)result.late++;else result.changed++}
 for(const r of outstanding()){
  const c=r.care;
  for(const due of c.request?[c.due,c.callDue]:[c.due])result[due<=Date.now()?'open':'pending']++
 }
 return result
}
function promiseCard(){
 const m=commitments(),total=m.timely+m.late+m.changed+m.open;
 return '<section class="card gap promiseCard"><div class="bar"><h3>Verilen sözler</h3><b>'+(total?'%'+Math.round(m.timely*100/total)+' zamanında':'Henüz sonuç yok')+'</b></div><div class="actions"><span class="badge done">'+m.timely+' zamanında</span><span class="badge new">'+m.late+' geç tamamlandı</span><span class="badge cancelled">'+m.open+' gecikti</span><span class="badge">'+m.changed+' ertelendi veya kaldırıldı</span><span class="badge">'+m.pending+' süresi var</span></div><details><summary>Nasıl ölçülüyor?</summary><p>Aileye bilgi ve arama ayrı sözlerdir. Zamanında yerine getirilenleri, sonuçlanan ya da süresi dolan tüm sözlere böleriz. Henüz süresi dolmayan açık işler hesaba girmez. Saati değiştirmek eski sözü silmez. Görüşme kaydı, arama ve bilgilendirme sözünü birlikte karşılar. Yalnızca bu demo oturumu ölçülür.</p></details></section><br>'
}
function outcomePage(){
 const closed=careRows().filter(r=>r.care.closed),notes=careRows().filter(r=>r.publicNote);
 const missed=state.rows.filter(r=>r.status==='missed'),newVisits=state.rows.filter(r=>r.parent),came=newVisits.filter(r=>r.status==='done');
 const bars=[['Gelmedi',missed.length],['Yeni randevu aldı',newVisits.length],['Sonradan geldi',came.length]].map(([k,v])=>'<div class="progress"><div class="bar"><span>'+k+'</span><b>'+v+'</b></div><div><i style="width:'+100*v/Math.max(1,missed.length)+'%"></i></div></div>').join('');
 const reasons=[...new Set(state.rows.filter(r=>r.status==='cancelled').map(r=>r.reason))];
 return lead('Takip sonuçları','Bu oturumdaki örnek kayıtlar',btn('care-download','Özeti indir','solid'))+promiseCard()+'<div class="two"><div class="card gap"><h3>Kaçan randevular</h3>'+bars+'<small>Yeni randevuyu yalnızca gerçekleştiğinde dönüş olarak sayıyoruz.</small></div><div class="card gap"><h3>Aile iletişimi</h3><div class="bar">Okunan son notlar <b>'+notes.filter(r=>r.care.seen).length+' / '+notes.length+'</b></div><div class="bar">Geciken bilgi veya arama <b>'+outstanding().filter(late).length+'</b></div><div class="bar">Tamamlanan takip <b>'+closed.length+' / '+careRows().length+'</b></div>'+btn('nav','Takip merkezine dön','','care')+'</div></div>'+(reasons.length?'<br><div class="card gap"><h3>İptal nedenleri</h3>'+reasons.map(k=>'<div class="bar">'+esc(k)+'<b>'+state.rows.filter(r=>r.reason===k).length+'</b></div>').join('')+'</div>':'')+'<br>'
}
function downloadStats(){
 const m=commitments();const data=[['Gösterge','Adet'],['Zamanında',m.timely],['Geç tamamlandı',m.late],['Ertelendi veya kaldırıldı',m.changed],['Gecikti',m.open],['Süresi var',m.pending],...Object.entries(phases).map(([k,v])=>[v,state.rows.filter(r=>r.status===k).length]),['Açık takip',outstanding().length],['Geciken takip',outstanding().filter(late).length],['Okunan son not',careRows().filter(r=>r.care.seen).length],['Yeni randevu',state.rows.filter(r=>r.parent).length],['Sonradan geldi',state.rows.filter(r=>r.parent&&r.status==='done').length]];
 const url=URL.createObjectURL(new Blob(['\ufeff'+data.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=url;a.download='SuVita-ornek-ozet-'+future(0)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
}
document.addEventListener('input',e=>{
 if(e.target.id==='query'){
  query=e.target.value;
  const screen=$('queue');let visible=0;
  for(const el of screen.querySelectorAll('.record')){el.hidden=!matchesSearch(record(Number(el.dataset.id)));if(!el.hidden)visible++}
  let msg=screen.querySelector('.empty');
  if(!msg){msg=document.createElement('div');msg.className='empty';screen.appendChild(msg)}
  msg.hidden=!!visible;msg.textContent='Eşleşen kayıt bulunamadı.'
 }
});
setInterval(()=>{if(!document.hidden&&!$('modal').open&&!['INPUT','SELECT','TEXTAREA','BUTTON','SUMMARY'].includes(document.activeElement.tagName)&&['home','care'].includes(page))render()},60000);
sync().then(render).catch(e=>{$('app').textContent=e.message+' Sayfayı yeniden açın.'});

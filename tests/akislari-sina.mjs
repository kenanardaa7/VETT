import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const files=['app.js','takip.js'].map(n=>readFileSync('dist/'+n,'utf8')).join('\n');
const stub={addEventListener(){},getElementById(){return {querySelector(){return {setAttribute(){}}}}}};
function scenario(s){const ctx=vm.createContext({structuredClone,document:stub,setInterval(){}});return vm.runInContext(files+'\n;'+s,ctx)}
const run=body=>scenario(`const when=future(3)+'T14:30';const op=(type,id=2,more={})=>state=apply(state,{type:'care-'+type,id,...more});${body}`)
test('Altı örnek ve dört açık takip',()=>assert.equal(run('outstanding().length'),4))
test('Beş ekranın içeriği üretilir',()=>assert.ok(run('[home(),family(),carePage(),messages(),outcomePage()].every(x=>x.length>100)')))
test('Okundu onayı sıfırlanır',()=>assert.equal(run("op('read');op('report',2,{when,text:'örnek',confirm:true});record(2).care.seen"),false))
test('Onaysız bilgi reddedilir',()=>assert.throws(()=>run("op('report',2,{when,text:'örnek'})"),/onaylayın/))
test('Arama süresi geciken bilgiden bağımsızdır',()=>assert.ok(run("op('request');record(2).care.callDue>Date.now()&&late(record(2))")))
test('Mükerrer arama açılmaz',()=>assert.throws(()=>run("op('request');op('request')"),/açık/))
test('Arama kapanmadan takip bitmez',()=>assert.throws(()=>run("op('request');op('finish',2,{confirm:true,text:'kapandı'})"),/arama/))
test('Görüşme zamanında, eski bilgi geç',()=>assert.equal(run("op('request');op('called',2,{when,confirm:true});commitments().timely===1&&commitments().late===1"),true))
test('Erteleme geçmişi silmez',()=>assert.equal(run("op('edit',2,{when,staff:'Cihan'});commitments().changed"),1))
test('Devir saati değiştirmezse yeni söz sayılmaz',()=>assert.equal(run("op('edit',1,{when:field(record(1).care.due),staff:'Özlem'});commitments().changed"),0))
test('Aile iç not ve kapanış sonucunu görmez',()=>assert.equal(run("op('finish',2,{confirm:true,text:'gizlilik'});current=2;family().includes('gizlilik')"),false))
test('Kapanan işe yeniden işlem yok',()=>assert.throws(()=>run("op('finish',2,{confirm:true,text:'kapandı'});op('read')"),/kapalı/))
test('Aile kararı olmadan yeniden planlama yapılamaz',()=>assert.throws(()=>run("op('rebook',5,{when})"),/onayını/))
test('Dolu saatte telafi engellenir',()=>assert.throws(()=>run("op('rebook',5,{when:record(1).when,confirm:true})"),/dolu/))
test('Yeni randevuda eski gelmedi bilgisi korunur',()=>assert.ok(run("op('rebook',5,{when,confirm:true});record(5).status==='missed'&&record(7).parent===5&&record(7).status==='booked'")))
test('Gerçekleşen ziyaret ayrıca sayılır',()=>assert.ok(run("op('rebook',5,{when,confirm:true});state=apply(state,{type:'done',id:7});state.rows.filter(r=>r.parent&&r.status==='done').length===1")))
test('Aile metni HTML olarak işlenmez',()=>assert.ok(run("op('report',2,{when,text:'<i>DENEME',confirm:true});current=2;family().includes('&lt;i&gt;DENEME')")))
test('İptal sonrası hatırlatma kapanır',()=>assert.equal(run("state=apply(state,{type:'cancel',id:1,reason:'Ulaşım'});reminder(record(1))"),''))
test('Değişiklikte eski saate çakışan onay engellenir',()=>assert.ok(run("state=apply(state,{type:'change',id:1,when});!available(state,record(1).when,5)")))
test('Sıfırla ilk örneklere döner',()=>assert.equal(run("op('rebook',5,{when,confirm:true});state=apply(state,{type:'reset'});state.rows.length"),6))

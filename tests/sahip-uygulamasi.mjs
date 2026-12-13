import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const html = readFileSync('dist/sahip.html', 'utf8')
const index = readFileSync('dist/index.html', 'utf8')
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1]
const cut = (start, end) => {
  const a = script.indexOf(start)
  const b = script.indexOf(end, a)
  assert.ok(a >= 0 && b > a, `${start} bulunamadı`)
  return script.slice(a + start.length - 1, b + 1)
}
const FEAT = vm.runInNewContext('(' + cut('const FEAT=[', '];\nconst GROUPS') + ')')
const EXPL = vm.runInNewContext('(' + cut('const EXPL={', '};\nconst ORDER') + ')')
const scrKeys = [...cut('const SCR={', '};').matchAll(/'([a-z]+\/[a-z]+)':/g)].map(m => m[1])

test('Sahip uygulamasının betiği hatasız derlenir', () => {
  assert.doesNotThrow(() => new vm.Script(script))
})

test('En az 65 özellik, her biri yedi alanlı', () => {
  assert.ok(FEAT.length >= 65, `özellik sayısı ${FEAT.length}`)
  for (const f of FEAT) assert.equal(f.length, 7, f[3])
})

test('Özellik kimlikleri benzersiz', () => {
  const ids = FEAT.map(f => f[1])
  assert.equal(new Set(ids).size, ids.length)
})

test('Her özelliğin "ne işe yarar" ve "kurtardığı yük" metni var', () => {
  for (const f of FEAT) {
    assert.ok(f[4].length > 15, `${f[3]}: açıklama kısa`)
    assert.ok(f[5].length > 10, `${f[3]}: yük metni kısa`)
  }
})

test('Her özellik var olan bir ekrana gider', () => {
  for (const f of FEAT) {
    const key = f[6].split('@')[0]
    assert.ok(EXPL[key], `${f[3]} → ${key} açıklaması yok`)
    assert.ok(scrKeys.includes(key), `${f[3]} → ${key} ekranı yok`)
  }
})

test('Her ekranın açıklaması ve en az bir özelliği var', () => {
  for (const key of Object.keys(EXPL)) {
    assert.ok(scrKeys.includes(key), `${key} ekranı yok`)
    assert.ok(FEAT.some(f => f[6].split('@')[0] === key), `${key} ekranında özellik yok`)
  }
})

test('Konuşmada ve araştırmada kararlaştırılan özellikler kaybolmadı', () => {
  const names = FEAT.map(f => f[3]).join('|')
  const required = ['NFC künye', 'Dijital sağlık karnesi', 'Aşı geri sayımı', 'Yatan hasta', 'Ameliyat sonrası',
    'Cinse özel', 'Beslenme programı', 'Egzersiz programı', 'Mama ve ürün siparişi', 'Kayıp hayvan modu',
    'Kapıdaki QR', 'WhatsApp otomatik asistan', 'Yaz sezonu', 'kazanç hesabı', 'Personel yetkileri', 'KVKK',
    'Google reklamı', 'Instagram', 'Barınak', 'PETVET kaydı', 'E-reçete', 'Sigorta', 'Vefat',
    'Akıllı takip merkezi', 'Resmi WhatsApp', 'Duyuru ve reklam uyumu', 'Asgari ücret tarifesi']
  for (const r of required) assert.ok(names.includes(r), `${r} eksik`)
})

test('İki uygulama birbirine bağlı', () => {
  assert.ok(index.includes('href="sahip.html"'))
  assert.ok(html.includes('href="index.html"'))
})

test('Kişisel veri uyarıları sayfada duruyor', () => {
  for (const t of ['örnek', 'teşhis değildir', 'Bakanlığın'])
    assert.ok(html.includes(t), `"${t}" ifadesi yok`)
})

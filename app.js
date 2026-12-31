{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const GUN=864e5;
// Aşamalar: 1 fotoğraf, 2 AI görsel, 3 online açılış, 4 tamamlandı
const AD=['Ürün Girişi','Fotoğraf Çekimi','AI Görsel','Online Açılış','Tamamlandı'];
const BEK=['','fotoğraf çekimi bekliyor','AI görsel hazırlanmasını bekliyor','online açılış bekliyor'];
const ISLEM=['',['Fotoğraf çekilecek','Fotoğraf çekiliyor'],['AI görsel hazırlanacak','AI görsel hazırlanıyor'],['Online açılacak','Online açılıyor']];
const KANAL={b2c:'Web sitesi (B2C)',b2b:'B2B',ty:'Trendyol',hb:'Hepsiburada',az:'Amazon'};
const VARS={sari:1,turuncu:3,kirmizi:5,yeni:7,sorumlu:{talep:'Ürün ekibi',1:'Fotoğraf ekibi',2:'Görsel ekibi',3:'E-Ticaret'}};

let temel=[], kayit={}, ayar=VARS, db=null, hazir=false, benId=null, kisiler={}, userApi=null;
let F={kpi:'top',kim:'',kat:'',ara:'',gor:'tablo'}, acik=null, hepsi=false, sonOdak=null;
try{F={...F,...JSON.parse(localStorage.getItem('surec-gorunum')||'{}'),ara:''}}catch{}
const sakla=()=>{try{localStorage.setItem('surec-gorunum',JSON.stringify({kpi:F.kpi,kim:F.kim,kat:F.kat,gor:F.gor}))}catch{}};

// "2026-12-30" yerel gün, sayı ise an
const an=t=>t==null?null:typeof t==='number'?t:new Date(t+'T00:00').getTime();
const gunu=t=>t==null?'Tarih yok':new Date(an(t)).toLocaleDateString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric'});
const zaman=t=>t==null?'Tarih yok':typeof t==='number'?new Date(t).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):gunu(t);
const sure=ms=>{const d=Math.max(1,ms/6e4);return d<60?`${Math.floor(d)} dakika`:d<1440?`${Math.floor(d/60)} saat`:`${Math.floor(d/1440)} gün`};
const ek=s=>s.replace(/dakika$/,'dakikadır').replace(/saat$/,'saattir').replace(/gün$/,'gündür');

// Excel'den gelen başlangıç + panelde yapılan değişiklik
function birlesik(){
 const m=new Map(temel.map(p=>[p.id,p]));
 for(const [id,k] of Object.entries(kayit)) m.set(id,{log:[],vis:[],st:1,...m.get(id),...k,id});
 const simdi=Date.now();
 return [...m.values()].filter(p=>!p.silindi).map(p=>{
  p={...p,ad:p.ad||'Ürün adı girilmemiş',log:p.log||[],vis:p.vis||[],kanal:p.kanal||[],barkod:p.barkod||[]};
  const v=p.vis.find(x=>x[0]===p.st&&x[2]==null);
  p.bas=an(v?.[1]??(p.st===1&&!v?.[1]?p.ekl:null));
  p.bekle=p.st<4&&p.bas!=null?simdi-p.bas:null;
  const g=p.bekle/GUN;
  p.renk_=p.st===4?'wd':p.bekle==null?'':g>ayar.kirmizi?'w3':g>=ayar.turuncu?'w2':g>=ayar.sari?'w1':'w0';
  p.gec=p.renk_==='w3';
  p.yeni=p.ekl!=null&&simdi-an(p.ekl)<=ayar.yeni*GUN;
  const talepsiz=p.st===1&&!p.talep;
  p.islem=p.st===4?'İşlem yok':p.sorun?'Sorun çözülecek':talepsiz?'Fotoğraf talebi açılacak':ISLEM[p.st][p.basladi?1:0];
  p.kimde=p.st===4?'':p.sorumlu||ayar.sorumlu[talepsiz?'talep':p.st]||'Atanmadı';
  const n=[...p.log].reverse().find(l=>l[3]!==undefined&&(l[1]==='not'||l[1]==='sorun'));
  p.son=n?n[2]:p.sonnot||'';
  return p;
 }).sort((a,b)=>(a.st===4)-(b.st===4)||b.gec-a.gec||(b.bekle??-1)-(a.bekle??-1)||(an(b.ekl)??0)-(an(a.ekl)??0)||a.ad.localeCompare(b.ad,'tr'));
}
const KPI=[['top','Toplam Ürün','kutu',()=>true],['yeni','Yeni Eklenenler','yeni',p=>p.yeni],['s1','Fotoğraf Çekimi Bekleyenler','foto',p=>p.st===1],['s2','AI Görsel Bekleyenler','ai',p=>p.st===2],['s3','Online Açılış Bekleyenler','web',p=>p.st===3],['gec','Geciken Ürünler','saat',p=>p.gec],['tam','Tamamlanan Ürünler','tik',p=>p.st===4]];
const norm=s=>String(s).toLocaleLowerCase('tr');
function suz(L,kpi=true,kim=true){
 const q=norm(F.ara).split(/\s+/).filter(Boolean),f=KPI.find(k=>k[0]===F.kpi)?.[3];
 return L.filter(p=>(!kpi||!f||f(p))&&(!kim||!F.kim||p.kimde===F.kim)&&(!F.kat||p.kat===F.kat)&&(!q.length||q.every(w=>norm([p.ad,p.stok,p.uretim,...p.barkod].join(' ')).includes(w))));
}

const FAYDA=['Warm','Fresh','Relax','Care'];
const gorselAdres=p=>p.gorsel||'';
const resim=p=>/^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+|https:\/\/[^"'()\s]+)$/.test(gorselAdres(p))?`<span class="th" style="background:#fff url('${esc(gorselAdres(p))}') center/contain no-repeat"></span>`:p.img!=null?`<span class="th" style="background-size:1000% 800%;background-position:${p.img%10/9*100}% ${Math.floor(p.img/10)/7*100}%"></span>`:`<span class="th" style="background-image:none">${esc((p.stok||p.ad).slice(0,3))}</span>`;
const KISA=['Giriş','Fotoğraf','AI görsel','Online'],IKON=['kutu','foto','ai','web'],BITIR=['','Çekim tamamlandı','Görsel hazır','Online açıldı'];
// sr verilirse (ürün detayı) her adımda geçen süre de yazar
const adimlar=(p,sr)=>`<ol class="adim" aria-label="Süreç, şu an: ${esc(AD[p.st])}">`+KISA.map((a,i)=>{const s=i<p.st?'ok':i===p.st?(p.sorun?'sorun':'simdi'+(p.basladi?' surer':'')):'',ms=sr?.[i-1]?.[1];return `<li class="${s}" title="${AD[i]}">${ic(i<p.st?'tik':i===p.st&&p.sorun?'bay':IKON[i])}<span>${a}</span>${i===p.st?`<small>${p.sorun?'Sorun var':p.basladi?'Sürüyor':'Şimdi'}</small>`:sr?`<small>${i<p.st?(ms!=null?sure(ms):'Bitti'):'Sırada'}</small>`:''}</li>`}).join('')+'</ol>';
const bekleme=p=>`<span class="pill ${p.renk_}">${p.st===4?'Tamamlandı':p.bekle==null?'Tarih yok':sure(p.bekle)}</span>`;
const dugme=p=>{const k=hazir?'':'disabled',b=p.st===4;return `<div class="is">${b?'':`<button class="ana" data-is="tamam" aria-label="Aşamayı Tamamla: ${BITIR[p.st]}" ${k}>${ic('tik')}${BITIR[p.st]}</button>`}<button data-is="basla" aria-label="İşleme Başla" ${b||p.basladi||p.sorun?'disabled':k}>${ic('bas')}</button><button data-is="not" aria-label="Not Ekle" ${k}>${ic('not')}</button><button data-is="${p.sorun?'coz':'sorun'}" aria-label="${p.sorun?'Sorun Çözüldü':'Sorun Bildir'}" ${b?'disabled':k}>${ic('bay')}</button><button data-is="geri" aria-label="Önceki Aşamaya Gönder" ${p.st<2?'disabled':k}>${ic('geri')}</button></div>`};
const kodlar=p=>String(p.stok||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
const stokK=p=>{const k=kodlar(p);return k.length?k[0]+(k.length>1?` +${k.length-1}`:''):'Kod yok'};
const barkod=p=>p.barkod.length?esc(p.barkod[0])+(p.barkod.length>1?` +${p.barkod.length-1}`:''):'Barkod yok';

function ciz(){
 const L=birlesik(),K=suz(L,false),G=suz(L);
 const od=document.activeElement?.closest?.('[data-id]')&&[document.activeElement.closest('[data-id]').dataset.id,document.activeElement.dataset.is];
 $('#kpis').innerHTML=KPI.map(([k,t,i,f])=>{const x=K.filter(f),m=Math.max(-1,...x.filter(p=>p.st<4).map(p=>p.bekle??-1));
  const alt=k==='top'?`${x.filter(p=>p.st<4).length} devam ediyor`:k==='yeni'?`Son ${ayar.yeni} günde`:k==='tam'?`%${K.length?Math.round(x.length/K.length*100):0} tamamlandı`:k==='gec'?`${ayar.kirmizi} günü geçenler`:m>=0?`En uzun ${sure(m)}`:'Bekleyen yok';
  return `<button class="kpi k-${k}" data-kpi="${k}" aria-pressed="${F.kpi===k}"><b>${x.length}</b><span class="ic">${ic(i)}</span><span class="t">${t}</span><small>${alt}</small></button>`}).join('');
 const say={};suz(L,true,false).forEach(p=>{if(p.kimde)say[p.kimde]=(say[p.kimde]||0)+1});if(F.kim&&!say[F.kim])say[F.kim]=0;
 $('#kim').innerHTML='<span>Sıradaki işlem kimde</span>'+Object.entries(say).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<button class="chip" data-kim="${esc(k)}" aria-pressed="${F.kim===k}">${esc(k)} <b>${n}</b></button>`).join('')+(Object.keys(say).length?'':'<span>Bekleyen işlem yok</span>');
 const kt=[...new Set(L.map(p=>p.kat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
 if($('#kat').options.length!==kt.length+1)$('#kat').innerHTML='<option value="">Tüm kategoriler</option>'+kt.map(k=>`<option>${esc(k)}</option>`).join('');
 $('#kat').value=F.kat;
 $$('[data-gor]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gor===F.gor));
 $('#tablo').hidden=F.gor!=='tablo';$('#pano').hidden=F.gor!=='pano';
 if(F.gor==='tablo'){
  $('#satir').innerHTML=G.map(p=>`<tr data-id="${esc(p.id)}" class="${acik===p.id?'sec':''}"><td class="t-ur"><div class="ur">${resim(p)}<div><button data-is="ac">${esc(p.ad)}</button><small>${esc([p.alt||p.kat,p.tip].filter(Boolean).join(' · '))}</small></div></div></td>
<td class="t-kd kd"><b>${esc(stokK(p))}</b><small>${barkod(p)}</small></td><td class="t-tr"><span class="m">Eklenme</span>${p.ekl!=null?gunu(p.ekl):'<span style="color:var(--mut)">Tarih yok</span>'}</td><td class="t-ad">${adimlar(p)}</td>
<td class="t-be"><span class="m">Beklenen işlem</span>${esc(p.islem)}</td><td class="t-so"><span class="m">Sorumlu</span><b style="font-weight:600">${esc(p.kimde||'–')}</b></td><td class="t-su">${bekleme(p)}</td><td class="t-nt"><div class="nt">${esc(p.son)}</div></td><td class="t-is">${dugme(p)}</td></tr>`).join('');
  $('#bos').hidden=G.length>0;if(!G.length&&temel.length)$('#bos').innerHTML='<b>Bu filtrede ürün yok</b><button class="btn" data-temiz>Filtreleri temizle</button>';
 }else{
  const kol=[['1','Fotoğraf Bekliyor',p=>p.st===1&&!p.sorun],['2','AI Görsel Bekliyor',p=>p.st===2&&!p.sorun],['3','Online Açılış Bekliyor',p=>p.st===3&&!p.sorun],['sorun','Sorunlu Ürünler',p=>p.st<4&&p.sorun],['4','Tamamlananlar',p=>p.st===4]],sol=$('#pano').scrollLeft;
  $('#pano').innerHTML=kol.map(([k,t,f])=>{const x=G.filter(f),y=k==='4'&&!hepsi?x.slice(0,8):x;return `<section class="kol s-${k}" data-kol="${k}"><h2>${t}<span>${x.length}</span></h2>${y.map(p=>`<article class="kart" draggable="${hazir}" data-id="${esc(p.id)}"><div class="ur">${resim(p)}<div><button data-is="ac">${esc(p.ad)}</button><small>${esc(stokK(p))}</small></div></div><div class="alt"><b style="font-weight:600">${esc(p.kimde||'İşlem yok')}</b>${bekleme(p)}</div>${p.son?`<div class="nt">${esc(p.son)}</div>`:''}${dugme(p)}</article>`).join('')||'<div class="bk">Ürün yok</div>'}${y.length<x.length?`<button class="btn" style="width:100%" data-hepsi>${x.length-y.length} ürün daha göster</button>`:''}</section>`}).join('');
  $('#pano').scrollLeft=sol;
 }
 if(od&&!$('#dlg').open&&!acik){const r=$$('[data-id]').find(e=>e.dataset.id===od[0]);(r?.querySelector(`[data-is="${od[1]}"]:not(:disabled)`)||r?.querySelector('[data-is=ac]'))?.focus({preventScroll:true})}
 if(acik)detay(L.find(p=>p.id===acik));
 return L;
}

function detay(p){
 const e=$('#pan');if(!p){kapat();return}
 const a=document.activeElement,odak=e.contains(a)&&a.id?[a.id,a.value]:null,yaz={};e.querySelectorAll('input[id],textarea[id]').forEach(i=>{if(e.dataset.p===p.id&&i.value!==i.defaultValue)yaz[i.id]=i.value});
 const top=e.dataset.p===p.id?e.scrollTop:0;e.dataset.p=p.id;
 const S=Date.now(),sr=[1,2,3].map(s=>{const v=p.vis.filter(x=>x[0]===s&&x[1]!=null&&(x[2]!=null||s===p.st));return [s,v.length||(s===p.st&&p.bas)?(v.length?v.reduce((t,x)=>t+(an(x[2])??S)-an(x[1]),0):S-p.bas):null]}),mx=Math.max(1,...sr.map(x=>x[1]||0));
 const ilk=an(p.ekl)??Math.min(...p.vis.map(x=>an(x[1])??Infinity)),son=p.st<4?S:Math.max(0,...p.vis.filter(x=>x[0]===3&&x[2]!=null).map(x=>an(x[2])))||null;
 const topl=isFinite(ilk)&&son&&son>=ilk?sure(son-ilk):null,k=hazir?'':'disabled';
 const kim=l=>l[3]?kisiler[l[3]]||'Ekip üyesi':'';
 const lk=[p.drive&&['Drive klasörü',p.drive],...(p.linkler||[]).map((u,i)=>[`Drive bağlantısı ${i+(p.drive?2:1)}`,u]),p.site&&['Site sayfası',p.site]].filter(x=>x&&/^https:\/\//.test(x[1]));
 const bilgi=[['Excel sütunu',p.excel],['Üretim kodu',p.uretim],['Barkod',p.barkod.join('\n')],['Kategori',[p.kat,p.alt].filter(Boolean).join(' / ')],['Cinsiyet',p.cins],['Renk',p.renk],['Beden',p.beden],['Fayda ailesi',p.fayda],['Segment',p.seg],['Üretim adedi',p.adet?.toLocaleString('tr-TR')],['Eklenme',p.ekl!=null&&gunu(p.ekl)],['Ana unsur',p.one],['Kompozisyon',p.komp],['Özellikler',p.ozellik],['Etiket maddeleri',p.etiket]].filter(x=>x[1]);
 e.innerHTML=`<header>${resim(p)}<div><h2>${esc(p.ad)}</h2><small style="color:var(--mut);font-size:14px">${esc(p.stok||'Kod yok')}</small></div><button class="kapa" data-kapat aria-label="Kapat">${ic('x')}</button></header>
<section>${adimlar(p,sr)}<div class="durum ${p.sorun?'w3':p.renk_||'pill0'}" style="${p.renk_||p.sorun?'':'background:var(--soft)'}"><b>${p.st===4?'Süreç tamamlandı':p.bekle==null?`Aşama: ${AD[p.st]}`:esc(ek(sure(p.bekle)).replace(/^./,c=>c.toUpperCase())+' '+BEK[p.st])}</b><span>${p.sorun?'Sorun: '+esc(p.sorun):p.st===4?'Sırada bekleyen işlem yok':esc(p.islem)+' · '+esc(p.kimde)}</span></div>
<div class="isl">${p.st<4?`<button class="btn pri" data-is="tamam" ${k}>${ic('tik')}${BITIR[p.st]}</button><button class="btn" data-is="basla" ${p.basladi||p.sorun?'disabled':k}>${ic('bas')}${p.basladi?'İşlem sürüyor':'İşleme başla'}</button><button class="btn red" data-is="${p.sorun?'coz':'sorun'}" ${k}>${ic('bay')}${p.sorun?'Sorun çözüldü':'Sorun bildir'}</button>`:''}${p.st>1?`<button class="btn" data-is="geri" ${k}>${ic('geri')}Önceki aşama</button>`:''}<button class="btn" data-is="duzen" ${k}>${ic('ayar')}Bilgileri düzenle</button></div></section>
<section><h3>${topl?`Toplam geçen süre: ${topl}`:'Aşama süreleri'}</h3>${sr.map(([s,ms])=>`<div class="sur ${s===p.st?'sim':''}"><span>${AD[s]}</span><u>${ms!=null?`<s style="width:${ms/mx*100}%"></s>`:''}</u><em>${ms!=null?sure(ms):s>p.st?'Başlamadı':'Kayıt yok'}</em></div>`).join('')}</section>
${p.st<4?`<section><h3>Sorumlu kişi</h3><form class="sat" data-frm="sorumlu"><input class="in" id="d-sor" list="d-kisi" value="${esc(p.sorumlu||'')}" placeholder="${esc(p.kimde)}" aria-label="Sorumlu kişi" ${k}><datalist id="d-kisi">${[...new Set(Object.values(ayar.sorumlu))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><button class="btn" ${k}>Ata</button></form></section>`:''}
<section><h3>Bağlantılar</h3>${lk.map(([t,u])=>`<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener">${ic(t.startsWith('Site')?'web':'klas')}${t}</a>`).join('')||'<p style="margin:0 0 10px;color:var(--mut)">Bu ürün için Drive klasörü bulunamadı.</p>'}<form class="sat" data-frm="link"><input class="in" id="d-link" placeholder="https://drive.google.com/…" aria-label="Drive bağlantısı" ${k}><button class="btn" ${k}>Ekle</button></form></section>
<section><h3>Yayına alınan satış kanalları</h3><div class="kan">${Object.entries(KANAL).map(([q,t])=>{const o=p.kanal.includes(q);return `<button class="chip" data-kanal="${q}" aria-pressed="${o}" ${k}>${o?ic('tik'):''}${t}</button>`}).join('')}</div></section>
<section><h3>Notlar ve işlem geçmişi</h3><form class="sat" data-frm="not"><input class="in" id="d-not" placeholder="Not yaz" aria-label="Not" ${k}><button class="btn pri" ${k}>Ekle</button></form><ol class="cizgi">${[...p.log].reverse().map(l=>`<li class="${esc(l[1])}"><p>${esc(l[2])}</p><small>${zaman(l[0])}${kim(l)?' · '+esc(kim(l)):''}</small></li>`).join('')||'<li><p>Henüz kayıt yok</p></li>'}</ol></section>
${p.takvim?.length?`<section><h3>Üretim takvimi</h3><dl style="grid-template-columns:170px 1fr">${p.takvim.map(([t,v])=>`<dt>${esc(t)}</dt><dd>${esc(/^\d{4}-\d\d-\d\d$/.test(v)?gunu(v):v)}</dd>`).join('')}</dl></section>`:''}
<section style="border:0"><h3>Ürün bilgileri</h3><dl>${bilgi.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></section>`;
 e.scrollTop=top;for(const[i,v]of Object.entries(yaz)){const n=document.getElementById(i);if(n)n.value=v}
 if(odak)document.getElementById(odak[0])?.focus({preventScroll:true});
}
function ac(id){sonOdak=id;acik=id;$('#pan').classList.add('ac');$('#perde').classList.add('ac');ciz();$('#pan').scrollTop=0;$('#pan').focus({preventScroll:true})}
function kapat(){if(!acik)return;acik=null;$('#pan').classList.remove('ac');$('#perde').classList.remove('ac');ciz();$$('[data-id]').find(e=>e.dataset.id===sonOdak)?.querySelector('[data-is=ac]')?.focus({preventScroll:true})}

// Kayıt
const kuyruk={};let tz;
function tost(t,geri){const e=$('#tost');e.firstElementChild.textContent=t;e.lastElementChild.hidden=!geri;e.lastElementChild.onclick=()=>{e.classList.remove('ac');geri()};e.classList.add('ac');clearTimeout(tz);tz=setTimeout(()=>e.classList.remove('ac'),12000)}
const ALAN=['st','vis','log','talep','basladi','sorun','sorumlu','kanal','linkler','ad','stok','barkod','ekl','kat','alt','fayda','excel','gorsel','eklendi','silindi'];
function yolla(id,veri){
 const once=kayit[id];
 if(veri)kayit={...kayit,[id]:veri};else{kayit={...kayit};delete kayit[id]}
 ciz();
 const d=db.collection('items').doc(id);
 kuyruk[id]=(kuyruk[id]||Promise.resolve()).then(()=>veri?d.set(veri):d.delete()).catch(e=>{
  if(once)kayit={...kayit,[id]:once};else{kayit={...kayit};delete kayit[id]}ciz();
  if(e?.code==='invalid_argument'){hazir=false;uyar('Bu paneli yalnızca görüntüleyebilirsin. Değişiklik için panel sahibinden "Contributor" yetkisi iste.');ciz()}else tost('Kaydedilemedi, tekrar dene.');
 });
}
function degis(id,fn,mesaj){
 if(!hazir)return;
 const p=birlesik().find(x=>x.id===id);if(!p)return;
 const once=kayit[id],n=JSON.parse(JSON.stringify(Object.fromEntries(ALAN.filter(a=>p[a]!==undefined).map(a=>[a,p[a]]))));
 if(!n.vis.some(v=>v[0]===n.st&&v[2]==null)&&n.st<4)n.vis.push([n.st,n.ekl??null,null]);
 const log=(tur,t)=>{n.log.push([Date.now(),tur,t,benId||'']);n.log=n.log.slice(-400)};
 fn(n,log,p);
 for(const a in n)if(n[a]===undefined||n[a]===null)delete n[a];
 yolla(id,n);if(mesaj)tost(mesaj,()=>yolla(id,once));
}
function gec(n,h){const t=Date.now();n.vis.forEach(v=>{if(v[0]===n.st&&v[2]==null){if(v[1]==null)v[1]=n.ekl??t;v[2]=t}});n.st=h;if(h<4)n.vis.push([h,t,null]);n.basladi=false;n.sorun=null;n.sorumlu=null}
const kisa=p=>kodlar(p)[0]||p.ad;
const IS={
 ac:p=>ac(p.id),
 basla:p=>degis(p.id,(n,l)=>{n.basladi=true;if(n.st===1)n.talep=true;l('surec',`${AD[n.st]} başladı`)},`${kisa(p)}: ${AD[p.st]} başladı`),
 tamam:p=>p.st===3?sorKanal(p):degis(p.id,(n,l)=>{l('tamam',`${AD[n.st]} tamamlandı`);if(n.st===1)n.talep=true;gec(n,n.st+1)},`${kisa(p)}: ${AD[p.st]} tamamlandı, sırada ${AD[p.st+1]}`),
 not:p=>sor('Not ekle',p.ad,'Not','Kaydet',true,t=>degis(p.id,(n,l)=>l('not',t),'Not eklendi')),
 sorun:p=>sor('Sorun bildir',p.ad,'Sorun ne?','Bildir',true,t=>degis(p.id,(n,l)=>{n.sorun=t;l('sorun','Sorun: '+t)},`${kisa(p)} sorunlu olarak işaretlendi`)),
 coz:p=>degis(p.id,(n,l)=>{n.sorun=null;l('tamam','Sorun çözüldü')},`${kisa(p)}: sorun çözüldü`),
 geri:p=>sor(`${AD[p.st-1]} aşamasına gönder`,p.ad,'Neden (isteğe bağlı)','Gönder',false,t=>geriAl(p,p.st-1,t)),
 duzen:p=>form(p)
};
const geriAl=(p,h,t)=>degis(p.id,(n,l)=>{l(t?'not':'surec',`${AD[h]} aşamasına geri gönderildi${t?': '+t:''}`);gec(n,h)},`${kisa(p)}: ${AD[h]} aşamasına gönderildi`);
let gonder=null;
function pencere(html,fn){$('#frm').innerHTML=html;gonder=fn;$('#dlg').showModal()}
const hatali=t=>{$('#f-hata').textContent=t;return false};
const alt=t=>`<p id="f-hata" role="alert"></p><div class="alt2"><button type="button" class="btn" data-vaz>Vazgeç</button><button class="btn pri">${t}</button></div>`;
function sor(b,a,et,dg,zor,fn){pencere(`<h2>${esc(b)}</h2><p>${esc(a)}</p><label>${et}<textarea class="in" id="f-metin" rows="3" maxlength="600" ${zor?'required':''}></textarea></label>${alt(dg)}`,()=>{const t=$('#f-metin').value.trim();if(zor&&!t)return false;fn(t)})}
function sorKanal(p){pencere(`<h2>Online açılışı tamamla</h2><p>${esc(p.ad)}</p><div class="kan" id="f-kan">${Object.entries(KANAL).map(([k,t])=>`<button type="button" class="chip" data-sec="${k}" aria-pressed="${p.kanal.includes(k)||k==='b2c'}">${t}</button>`).join('')}</div>${alt('Tamamla')}`,()=>{const k=$$('#f-kan [aria-pressed=true]').map(b=>b.dataset.sec);if(!k.length)return hatali('En az bir satış kanalı seç.');degis(p.id,(n,l)=>{n.kanal=k;l('tamam','Online açılış tamamlandı: '+k.map(x=>KANAL[x]).join(', '));gec(n,4)},`${kisa(p)} yayında, süreç tamamlandı`)})}
const bugun=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const tarihe=t=>{if(t==null)return'';if(typeof t==='string')return t;const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
// Seçilen fotoğrafı küçük bir kare görsele çevirir
async function kucult(f){
 const u=URL.createObjectURL(f);
 try{
  const im=new Image();im.src=u;await im.decode();
  const c=document.createElement('canvas'),N=c.width=c.height=176,x=c.getContext('2d'),o=Math.min(N/im.naturalWidth,N/im.naturalHeight),w=im.naturalWidth*o,b=im.naturalHeight*o;
  x.fillStyle='#fff';x.fillRect(0,0,N,N);x.imageSmoothingQuality='high';x.drawImage(im,(N-w)/2,(N-b)/2,w,b);
  let q=.85,d;do{d=c.toDataURL('image/jpeg',q);q-=.15}while(d.length>40000&&q>.2);return d;
 }finally{URL.revokeObjectURL(u)}
}
function form(p){
 const y=!p,q=p||{barkod:[]},kt=[...new Set([...birlesik().map(x=>x.kat),'Çorap','İç Giyim','Ev Giyim'].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
 let yeniGor=null;
 pencere(`<h2>${y?'Ürün ekle':'Bilgileri düzenle'}</h2><p>${y?'Ürün doğrudan fotoğraf aşamasına düşer.':esc(q.ad)}</p>
<label>Stok kodu (kodları)<textarea class="in" id="f-stok" rows="2" required maxlength="600" placeholder="Birden fazlaysa virgülle ayır: DMO-101, DMO-102">${esc(q.stok)}</textarea></label>
<label>Ürün adı<input class="in" id="f-ad" required maxlength="160" value="${esc(q.ad)}"></label>
<div class="iki"><label>Excel sütunu<input class="in" id="f-exc" maxlength="60" value="${esc(q.excel)}"></label><label>Kategori<input class="in" id="f-kat" list="f-katl" value="${esc(q.kat)}" placeholder="Seç veya yaz"><datalist id="f-katl">${kt.map(k=>`<option value="${esc(k)}">`).join('')}</datalist></label>
${y?'':`<label>Barkod<input class="in" id="f-bar" value="${esc(q.barkod.join(', '))}"></label><label>Eklenme tarihi<input class="in" type="date" id="f-ekl" max="${bugun()}" value="${tarihe(q.ekl)}"></label>`}</div>
<div class="alan" role="group" aria-labelledby="f-gt"><b id="f-gt">Mini görsel</b><label class="yuk"><span id="f-on">${y?`<span class="th" style="background-image:none">${ic('foto')}</span>`:resim(q)}</span><span id="f-gy">${y?'Görsel seç veya buraya bırak':'Görseli değiştir'}</span><input type="file" id="f-gor" accept="image/*"></label></div>
<div class="alan" role="group" aria-labelledby="f-ft"><b id="f-ft">Fayda ailesi</b><div class="kan" id="f-fay">${FAYDA.map(f=>`<button type="button" class="chip" data-fayda="${f}" aria-pressed="${q.fayda===f}">${f}</button>`).join('')}</div></div>${alt(y?'Ekle':'Kaydet')}`,()=>{
  const v={ad:$('#f-ad').value.trim(),stok:kodlar({stok:$('#f-stok').value}).join(', '),excel:$('#f-exc').value.trim(),kat:$('#f-kat').value.trim(),fayda:$('#f-fay [aria-pressed=true]')?.dataset.fayda||''};
  if(!v.stok||!v.ad)return hatali('Stok kodu ve ürün adı gerekli.');
  if(yeniGor)v.gorsel=yeniGor;
  if(y){const t=Date.now(),id='yeni-'+t.toString(36)+Math.random().toString(36).slice(2,6);v.barkod=[];yolla(id,{...v,ekl:t,eklendi:t,st:1,vis:[[1,t,null]],log:[[t,'giris','Ürün eklendi',benId||'']],kanal:[]});Object.assign(F,{kpi:'yeni',kim:'',kat:'',ara:''});$('#ara').value='';sakla();ciz();tost(`${kodlar(v)[0]} eklendi`,()=>yolla(id,null))}
  else{v.barkod=$('#f-bar').value.split(/[,\s]+/).filter(Boolean);const e=$('#f-ekl').value;degis(p.id,(n,l)=>{Object.assign(n,v);if(e&&e!==tarihe(p.ekl)){n.ekl=e;n.vis.forEach(x=>{if(x[1]==null)x[1]=e})}l('surec','Ürün bilgileri güncellendi')},'Bilgiler kaydedildi')}
 });
 const al2=async f=>{if(!f)return;hatali('');$('#f-gy').textContent='Hazırlanıyor…';try{yeniGor=await kucult(f);$('#f-on').innerHTML=resim({gorsel:yeniGor});$('#f-gy').textContent='Görsel hazır, değiştirmek için tıkla'}catch{$('#f-gy').textContent='Görsel seç veya buraya bırak';hatali('Bu görsel açılamadı. JPG veya PNG seç.')}},k=$('.yuk');
 $('#f-gor').onchange=e=>al2(e.target.files[0]);
 k.ondragover=e=>{e.preventDefault();k.classList.add('ust')};k.ondragleave=()=>k.classList.remove('ust');k.ondrop=e=>{e.preventDefault();k.classList.remove('ust');al2(e.dataTransfer.files[0])};
}
function ayarlar(){
 const s=ayar.sorumlu,sy=(i,t,v)=>`<label>${t}<input class="in" type="number" id="${i}" min="0" max="365" step="0.5" required value="${v}"></label>`,m=(i,t,v)=>`<label>${t}<input class="in" id="${i}" maxlength="40" value="${esc(v)}"></label>`;
 pencere(`<h2>Ayarlar</h2><p>Bekleme süreleri gün cinsindendir ve herkes için geçerlidir.</p><div class="iki">${sy('a-s','Sarı başlangıcı',ayar.sari)}${sy('a-t','Turuncu başlangıcı',ayar.turuncu)}${sy('a-k','Kırmızı ve gecikme sınırı',ayar.kirmizi)}${sy('a-y','"Yeni" sayılma süresi',ayar.yeni)}</div><h2 style="font-size:16px;margin:6px 0 10px">Varsayılan sorumlular</h2><div class="iki">${m('a-0','Fotoğraf talebi',s.talep)}${m('a-1','Fotoğraf çekimi',s[1])}${m('a-2','AI görsel',s[2])}${m('a-3','Online açılış',s[3])}</div>${alt('Kaydet')}`,()=>{
  const g=i=>+$(i).value,y={sari:g('#a-s'),turuncu:g('#a-t'),kirmizi:g('#a-k'),yeni:g('#a-y'),sorumlu:{talep:$('#a-0').value.trim(),1:$('#a-1').value.trim(),2:$('#a-2').value.trim(),3:$('#a-3').value.trim()}};
  if(!(y.sari<y.turuncu&&y.turuncu<y.kirmizi))return hatali('Sınırlar sırayla artmalı: sarı, turuncu, kırmızı.');
  const once=ayar;ayar=y;ciz();db.doc('ayar/genel').set(y).then(()=>tost('Ayarlar kaydedildi')).catch(()=>{ayar=once;ciz();tost('Ayarlar kaydedilemedi.')});
 });
}
function uyar(t){$('#uyari').hidden=!t;$('#uyari .wrap').textContent=t||''}

// Olaylar
document.addEventListener('click',e=>{
 const t=e.target,b=s=>t.closest?.(s);let x;
 if(x=b('[data-kpi]')){F.kpi=F.kpi===x.dataset.kpi?'top':x.dataset.kpi;sakla();ciz();$(`[data-kpi="${x.dataset.kpi}"]`).focus({preventScroll:true})}
 else if(x=b('[data-kim]')){F.kim=F.kim===x.dataset.kim?'':x.dataset.kim;sakla();ciz()}
 else if(x=b('[data-gor]')){F.gor=x.dataset.gor;sakla();ciz()}
 else if(b('[data-temiz]')){Object.assign(F,{kpi:'top',kim:'',kat:'',ara:''});$('#ara').value='';sakla();ciz()}
 else if(b('[data-hepsi]')){hepsi=true;ciz()}
 else if(b('[data-kapat]')||t.id==='perde')kapat();
 else if(b('[data-vaz]')||t.id==='dlg')$('#dlg').close();
 else if(x=b('[data-sec]'))x.setAttribute('aria-pressed',x.getAttribute('aria-pressed')!=='true');
 else if(x=b('[data-fayda]')){const s=x.getAttribute('aria-pressed')!=='true';$$('[data-fayda]').forEach(q=>q.setAttribute('aria-pressed','false'));x.setAttribute('aria-pressed',s)}
 else if(x=b('[data-kanal]')){const k=x.dataset.kanal;degis(acik,(n,l)=>{const o=n.kanal.includes(k);n.kanal=o?n.kanal.filter(q=>q!==k):[...n.kanal,k];l('surec',`${KANAL[k]} ${o?'kapalı':'açık'} olarak işaretlendi`)})}
 else if(b('#b-ayar'))ayarlar();else if(b('#b-yeni'))form();
 else if(x=b('[data-is]')){const id=b('#pan')?acik:b('[data-id]').dataset.id,p=birlesik().find(q=>q.id===id);if(p)IS[x.dataset.is](p)}
 else if((x=b('[data-id]'))&&!b('.is')&&!String(getSelection()))ac(x.dataset.id);
});
$('#frm').addEventListener('submit',e=>{e.preventDefault();if(gonder?.()!==false)$('#dlg').close()});
$('#pan').addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.frm,i=e.target.querySelector('input'),v=i.value.trim(),id=acik;
 if(f==='sorumlu'){i.defaultValue=i.value;degis(id,(n,l)=>{n.sorumlu=v||null;l('surec',v?`Sorumlu: ${v}`:'Sorumlu varsayılana döndü')},'Sorumlu güncellendi');return}
 if(!v)return;
 if(f==='link'&&!/^https:\/\/\S+$/.test(v)){tost('Bağlantı https:// ile başlamalı.');return}
 i.value='';if(f==='not')degis(id,(n,l)=>l('not',v),'Not eklendi');else degis(id,(n,l)=>{n.linkler=[...(n.linkler||[]),v];l('surec','Drive bağlantısı eklendi')},'Bağlantı eklendi')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&acik&&!$('#dlg').open)kapat();
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='f-metin')$('#frm').requestSubmit();
 if(e.key==='Tab'&&acik&&!$('#dlg').open){const o=[...$('#pan').querySelectorAll('button:not(:disabled),input:not(:disabled),a')],a=document.activeElement;if(e.shiftKey&&(a===o[0]||a===$('#pan'))){e.preventDefault();o.at(-1).focus()}else if(!e.shiftKey&&a===o.at(-1)){e.preventDefault();o[0].focus()}}});
$('#ara').addEventListener('input',e=>{F.ara=e.target.value;ciz()});
$('#kat').addEventListener('change',e=>{F.kat=e.target.value;sakla();ciz()});
// Panoda sürükle bırak
let sur=null;const pn=$('#pano');
pn.addEventListener('dragstart',e=>{const k=e.target.closest('.kart');if(k){sur=k.dataset.id;e.dataTransfer.setData('text/plain',sur);k.classList.add('tut')}});
pn.addEventListener('dragend',()=>{sur=null;$$('.tut,.ust').forEach(x=>x.classList.remove('tut','ust'))});
pn.addEventListener('dragover',e=>{const k=e.target.closest('.kol');if(sur&&k){e.preventDefault();$$('.ust').forEach(x=>x!==k&&x.classList.remove('ust'));k.classList.add('ust')}});
pn.addEventListener('drop',e=>{const k=e.target.closest('.kol');if(!sur||!k)return;e.preventDefault();const p=birlesik().find(x=>x.id===sur),h=k.dataset.kol;sur=null;$$('.ust,.tut').forEach(x=>x.classList.remove('ust','tut'));if(!p)return;
 if(h==='sorun'){if(p.st<4&&!p.sorun)IS.sorun(p);return}
 const s=+h;if(s===p.st){if(p.sorun)IS.coz(p);return}
 if(s===4){sorKanal(p);return}
 if(s<p.st)geriAl(p,s,'');else degis(p.id,(n,l)=>{l('tamam',`${AD[n.st]} tamamlandı, ${AD[s]} aşamasına alındı`);n.talep=true;gec(n,s)},`${kisa(p)}: ${AD[s]} aşamasına alındı`)});
const mesgul=()=>$('#dlg').open||sur||($('#pan').contains(document.activeElement)&&document.activeElement.tagName==='INPUT');
setInterval(()=>{if(!document.hidden&&!mesgul()&&!String(getSelection()))ciz()},60000);

// Başlangıç
$('#b-yeni').disabled=$('#b-ayar').disabled=true;
async function adlar(){if(!userApi)return;const s=[...new Set(Object.values(kayit).flatMap(k=>(k.log||[]).map(l=>l[3])).filter(Boolean))].filter(i=>!(i in kisiler));if(!s.length)return;try{const r=await userApi.profiles(s);s.forEach(i=>kisiler[i]=r?.[i]?.name||'');if(acik)ciz()}catch{}}
async function baslat(){
 try{temel=await (await fetch('sample-products.json')).json()}catch{$('#bos').innerHTML='<b>Ürün listesi yüklenemedi</b>Sayfayı yenileyip tekrar dene.';return}
 ciz();
 const z=setTimeout(()=>uyar('Kayıtlı değişikliklere henüz ulaşılamadı. Liste başlangıç verisini gösteriyor olabilir.'),10000);
 const al=n=>window.claude?.use?window.claude.use(n).catch(()=>null):null;
 [db,userApi]=await Promise.all([al('db'),al('user')]);
 if(!db){clearTimeout(z);uyar('Kayıt bağlantısı yok, panel yalnızca görüntüleniyor.');return}
 benId=await userApi?.id?.()??null;const yaz=await userApi?.can?.('data.write')??null;
 const hata=()=>{clearTimeout(z);hazir=false;$('#b-yeni').disabled=$('#b-ayar').disabled=true;uyar('Kayıt bağlantısı kesildi. Sayfayı yenileyip tekrar dene.');ciz()};
 db.doc('ayar/genel').onSnapshot(s=>{const d=s.exists?s.data():null;ayar=d?{...VARS,...d,sorumlu:{...VARS.sorumlu,...d.sorumlu}}:VARS;ciz()},hata);
 db.collection('items').onSnapshot(s=>{
  kayit=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
  if(!s.metadata.fromCache&&!hazir){clearTimeout(z);if(yaz===false)uyar('Bu paneli görüntüleme yetkin var. Değişiklik yapmak için panel sahibinden yetki iste.');else{uyar('');hazir=true;$('#b-yeni').disabled=$('#b-ayar').disabled=false}}
  ciz();adlar();
 },hata);
}
baslat();
}

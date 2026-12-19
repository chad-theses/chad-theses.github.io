import { firebaseConfig, uploadUrl } from './firebase-config.js?v=202612191552';

const DEG=['دكتوراه','ماجستير','بحث محكّم','بكالوريوس / ليسانس','دبلوم عالٍ','كتاب'];
const SPEC=['التفسير وعلوم القرآن','الحديث وعلومه','العقيدة','الفقه وأصوله','الدعوة والثقافة الإسلامية','اللغة العربية وآدابها','النحو والصرف','الأدب والنقد','التاريخ والحضارة','التربية','الاقتصاد الإسلامي','القانون والشريعة','العلوم الاجتماعية','الإعلام والاتصال','العلوم السياسية والعلاقات الدولية','الجغرافيا','العلوم البحتة والتطبيقية','الحاسوب وتقنية المعلومات','الإدارة والاقتصاد','العلوم الصحية والطبية','أخرى'];
const KEYS=['title','author','degree','spec','sup','uni','fac','country','year','link','abs'];
const MAX={title:400,author:200,degree:60,spec:80,sup:200,uni:200,fac:200,country:80,year:40,link:500,abs:5000};
const PER=12;
const SDK='https://www.gstatic.com/firebasejs/10.12.2/';

let F=null,fs=null,auth=null;            // firebase modules + instances
let rows=[],page=1,cur=null,admin=false,user=null;
let subs=[],edit=null,unsubAdmin=[],imports=[];
let ready=null;                          // null loading, true ok, false failed

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();
const opts=(arr,first)=>(first?'<option value="">'+first+'</option>':'')+arr.map(v=>'<option>'+esc(v)+'</option>').join('');
const ms=t=>!t?0:typeof t==='number'?t:t.toMillis?t.toMillis():0;
const fmtDate=t=>ms(t)?new Date(ms(t)).toLocaleDateString('ar',{year:'numeric',month:'long',day:'numeric'}):'';
const pick=x=>{const r={};KEYS.forEach(k=>r[k]=String(x[k]||'').slice(0,MAX[k]));return r};

const ICONS={
'التفسير وعلوم القرآن':'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v9c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v9M5 21l14-5M19 21L5 16',
'الحديث وعلومه':'M8 3h11a2 2 0 0 1 0 4H17M8 3a2 2 0 0 0-2 2v14a2 2 0 0 1-2 2h11a2 2 0 0 0 2-2V5M10 10h4M10 14h4',
'العقيدة':'M6 6h12v12H6zM12 3.5 20.5 12 12 20.5 3.5 12z',
'الفقه وأصوله':'M12 3v17M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z',
'الدعوة والثقافة الإسلامية':'M5 21v-9a7 7 0 0 1 14 0v9M3 21h18M12 2v3M10 21v-4a2 2 0 0 1 4 0v4',
'اللغة العربية وآدابها':'M12 19l7-7 3 3-7 7zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6M11 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
'النحو والصرف':'M4 7V4h16v3M9 20h6M12 4v16',
'الأدب والنقد':'M20 3C12 3 6 9 6 17v4M6 17c6 0 10-4 12-10M15 9L4 20',
'التاريخ والحضارة':'M6 2h12M6 22h12M7 2v4a5 5 0 0 0 10 0V2M7 22v-4a5 5 0 0 1 10 0v4',
'التربية':'M22 9 12 4 2 9l10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
'الاقتصاد الإسلامي':'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
'القانون والشريعة':'M14 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8',
'العلوم الاجتماعية':'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
'الإعلام والاتصال':'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8',
'العلوم السياسية والعلاقات الدولية':'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
'الجغرافيا':'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
'العلوم البحتة والتطبيقية':'M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3L14 9V3M7 15h10',
'الحاسوب وتقنية المعلومات':'M4 5h16v10H4zM2 19h20M10 9l-2 1.5 2 1.5M14 9l2 1.5-2 1.5',
'الإدارة والاقتصاد':'M3 3v18h18M7 15l4-4 3 3 5-6M15 8h4v4',
'العلوم الصحية والطبية':'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'};
const icon=s=>{const d=ICONS[s];if(!d)return '';const u="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='"+d+"'/></svg>";return ' style="--ic:url(data:image/svg+xml,'+encodeURIComponent(u).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')+')"'};
/* ---------- forms ---------- */
const UPMB=25,UPTYPES=/\.(pdf|docx?)$/i;
function upload(file,title,onPct){
  return new Promise((res,rej)=>{
    const rd=new FileReader();
    rd.onerror=()=>rej('تعذّرت قراءة الملف.');
    rd.onload=async()=>{
      try{
        const data=String(rd.result).split(',')[1]||'';
        const r=await fetch(uploadUrl,{method:'POST',body:JSON.stringify({name:file.name,type:file.type,title,data})});
        const j=await r.json();
        if(j&&j.ok&&/^https:\/\//.test(j.url))res(j.url);else rej((j&&j.error)||'تعذّر رفع الملف.');
      }catch(_){rej('تعذّر رفع الملف؛ تحقق من الاتصال وأعد المحاولة.')}
    };
    rd.readAsDataURL(file);
  });
}
const FIELDS=[['title','عنوان الرسالة / البحث',1,'full'],['author','اسم الباحث',1],['degree','الدرجة',1,'',DEG],['spec','التخصص',1,'',SPEC],['sup','المشرف'],['uni','الجامعة',1],['fac','الكلية / القسم'],['country','البلد'],['year','سنة المناقشة / النشر'],['link','رابط التحميل أو الاطلاع (يبدأ بـ https://)',0,'full'],['abs','الملخص',0,'full','ta']];
const extra={uni:' list="uniList"',country:' list="countryList" placeholder="تشاد"',year:' placeholder="مثل: 1445ﻫ - 2023م"',link:' type="url" dir="ltr"'};
function buildForm(p,btn,more){
  return FIELDS.map(([k,l,r,c,t])=>'<label class="'+(c||'')+'"><span class="lt">'+l+(r?'<span class="req">*</span>':'')+'</span>'+
    (Array.isArray(t)?'<select id="'+p+k+'">'+opts(t,'اختر…')+'</select>':t==='ta'?'<textarea id="'+p+k+'" maxlength="'+MAX[k]+'"></textarea>':'<input id="'+p+k+'" maxlength="'+MAX[k]+'"'+(extra[k]||'')+'>')+'</label>').join('')+
    (p==='i_'&&uploadUrl?'<label class="full upl"><span class="lt">ملف الرسالة أو البحث (اختياري)</span><input type="file" id="i_file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"><small>PDF أو Word، وحجمه إلى '+UPMB+' ميغابايت. يُحفظ الملف ويُرفق رابطه بالرسالة عند نشرها.</small></label>':'')+
    (p==='i_'?'<input id="i_hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip-path:inset(50%);pointer-events:none">':'')+
    '<div class="full" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn red" type="submit" id="'+p+'save">'+btn+'</button>'+(more||'')+'<span class="msg" id="'+p+'msg" role="status"></span></div>';
}
function readForm(p){
  const rec={};KEYS.forEach(k=>rec[k]=$(p+k).value.trim());rec.country=rec.country||'تشاد';
  if(!rec.title||!rec.author||!rec.degree||!rec.spec||!rec.uni)return 'أكمل الحقول المعلّمة بنجمة.';
  if(rec.link&&!/^https:\/\//i.test(rec.link))return 'الرابط يجب أن يبدأ بـ https://';
  return pick(rec);
}
function fillForm(p,rec){KEYS.forEach(k=>{const el=$(p+k);const v=rec?.[k]||'';el.value=v;if(el.tagName==='SELECT'&&v&&el.value!==v){el.insertAdjacentHTML('beforeend','<option>'+esc(v)+'</option>');el.value=v}})}
function say(p,t,c){const m=$(p+'msg');m.style.color=c||'';m.textContent=t}

$('f').innerHTML=buildForm('i_','إرسال للمراجعة');
$('af').innerHTML=buildForm('a_','نشر في الفهرس','<button class="ghost" type="button" id="aCancel" hidden>إلغاء التعديل</button>');
$('fDeg').innerHTML=opts(DEG,'الكل');$('fSpec').innerHTML=opts(SPEC,'الكل');
$('quick').innerHTML=SPEC.slice(0,6).map(s=>'<button type="button" data-s="'+esc(s)+'">'+esc(s)+'</button>').join('');

/* filters: open on wide screens, folded on phones */
{const mq=matchMedia('(min-width:901px)');const sync=()=>{if(mq.matches)$('flt').open=true;else $('flt').open=false};sync();mq.addEventListener?.('change',sync)}
/* ---------- catalog ---------- */
const tagCls=d=>d==='دكتوراه'?'tag d':d==='ماجستير'?'tag':'tag b';
const uniq=k=>[...new Set(rows.map(r=>(r[k]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
function refreshSelect(id,vals){const el=$(id),v=el.value;el.innerHTML=opts(vals,'الكل');if(vals.includes(v))el.value=v}
const metaLine=(x,ns)=>'<span class="meta">'+(x.degree?'<span class="'+tagCls(x.degree)+'">'+esc(x.degree)+'</span>':'')+'<span>'+esc(x.author)+'</span>'+(x.uni?'<span>'+esc(x.uni)+'</span>':'')+(x.year?'<span>'+esc(x.year)+'</span>':'')+(x.spec&&!ns?'<span>'+esc(x.spec)+'</span>':'')+'</span>';

function filtered(){
  const q=norm($('q').value).split(/\s+/).filter(Boolean),d=$('fDeg').value,s=$('fSpec').value,u=$('fUni').value,c=$('fCountry').value;
  const r=rows.filter(x=>(!d||x.degree===d)&&(!s||x.spec===s)&&(!u||x.uni===u)&&(!c||x.country===c)&&q.every(w=>norm([x.title,x.author,x.sup,x.uni,x.fac,x.abs,x.year].join(' ')).includes(w)));
  const y=x=>parseInt((String(x.year||'').match(/\d{4}/g)||[0]).slice(-1)[0])||0;
  const so=$('sort').value;
  r.sort(so==='old'?(a,b)=>y(a)-y(b):so==='title'?(a,b)=>String(a.title).localeCompare(String(b.title),'ar'):so==='added'?(a,b)=>ms(b.added)-ms(a.added):(a,b)=>y(b)-y(a));
  return r;
}
function fCount(){const n=['fDeg','fSpec','fUni','fCountry'].filter(id=>$(id).value).length;$('fN').textContent=n||''}
function render(){fCount();
  const r=filtered(),pages=Math.max(1,Math.ceil(r.length/PER));if(page>pages)page=pages;
  $('count').textContent=rows.length?('يُعرض '+r.length+' من '+rows.length):ready===false?'تعذّر الاتصال بقاعدة البيانات':ready===null?'جارٍ التحميل…':'';
  if(!rows.length){
    $('list').innerHTML=ready===null?'':'<div class="empty"><svg width="60" height="60" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" fill="#0b2a6f"/><rect x="12" width="12" height="36" fill="#f5b800"/><rect x="24" width="12" height="36" fill="#d11a3f"/><path d="M8 25V11l5 3 5-3 5 3 5-3v14l-5 3-5-3-5 3z" fill="#fff" opacity=".92"/></svg><h3>الفهرس ينتظر أول رسالة</h3><p>لم تُنشر رسائل بعد. كن أول من يقترح رسالته أو بحثه.</p><a class="btn red" href="#add">أضف رسالة</a></div>';
    $('pager').innerHTML='';return;
  }
  if(!r.length){$('list').innerHTML='<div class="empty"><h3>لا نتائج مطابقة</h3><p>جرّب كلمة أخرى أو امسح التصفية.</p></div>';$('pager').innerHTML='';return}
  $('list').innerHTML=r.slice((page-1)*PER,page*PER).map(x=>'<button class="item d-'+(x.degree==='دكتوراه'?'phd':x.degree==='ماجستير'?'ma':'ot')+'" type="button" data-id="'+esc(x.id)+'"><span class="spine"></span><span>'+(x.spec?'<span class="kick">'+esc(x.spec)+'</span>':'')+'<h3>'+esc(x.title)+'</h3>'+metaLine(x,1)+'</span><span class="go" aria-hidden="true">‹</span></button>').join('');
  $('pager').innerHTML=pages>1?Array.from({length:pages},(_,i)=>'<button type="button" class="'+(i+1===page?'btn':'ghost')+'" data-p="'+(i+1)+'">'+(i+1)+'</button>').join(''):'';
}
function renderMeta(){
  $('sAll').textContent=rows.length;$('sPhd').textContent=rows.filter(r=>r.degree==='دكتوراه').length;
  $('sMa').textContent=rows.filter(r=>r.degree==='ماجستير').length;$('sBa').textContent=rows.filter(r=>/بكالوريوس|ليسانس/.test(r.degree||'')).length;$('sUni').textContent=uniq('uni').length;
  refreshSelect('fUni',uniq('uni'));refreshSelect('fCountry',uniq('country'));
  $('uniList').innerHTML=uniq('uni').map(v=>'<option value="'+esc(v)+'">').join('');
  $('countryList').innerHTML=[...new Set(['تشاد','السودان','السعودية','مصر','المغرب','الجزائر','ليبيا','الأردن','ماليزيا','تركيا',...uniq('country')])].map(v=>'<option value="'+esc(v)+'">').join('');
  $('specGrid').innerHTML=SPEC.map(s=>'<button class="field" type="button"'+icon(s)+' data-s="'+esc(s)+'"><b>'+esc(s)+'</b><span>'+rows.filter(r=>r.spec===s).length+'</span></button>').join('');
}

/* ---------- visitor's own submissions (kept in this browser) ---------- */
const MINE='chadTheses.mine';
const loadMine=()=>{try{return JSON.parse(localStorage.getItem(MINE)||'[]')}catch(_){return[]}};
const saveMine=a=>{try{localStorage.setItem(MINE,JSON.stringify(a.slice(-50)))}catch(_){}};
function renderMine(){
  const mine=loadMine();if(!mine.length){$('mine').innerHTML='';return}
  const pub=new Set(rows.map(r=>r.id));
  $('mine').innerHTML='<h3 style="margin-top:18px;font-size:22px">ما أرسلتَه من هذا الجهاز</h3>'+mine.slice().reverse().map(x=>'<div class="row"><b>'+esc(x.title)+'</b><span class="meta"><span class="'+(pub.has(x.id)?'tag':'tag b')+'">'+(pub.has(x.id)?'منشورة':'قيد المراجعة')+'</span><span>'+esc(fmtDate(x.at))+'</span></span></div>').join('');
}

/* ---------- dialog ---------- */
const citation=x=>[x.author,'، ',x.title,x.degree?'، '+x.degree:'',x.fac?'، '+x.fac:'',x.uni?'، '+x.uni:'',x.country?'، '+x.country:'',x.year?'، '+x.year:'','.'].join('');
function openItem(id){
  const x=rows.find(r=>r.id===id);if(!x)return;cur=x;
  $('dTitle').textContent=x.title;$('dSub').textContent=x.author;
  const f=[['الدرجة',x.degree],['التخصص',x.spec],['المشرف',x.sup],['الجامعة',x.uni],['الكلية / القسم',x.fac],['البلد',x.country],['السنة',x.year]].filter(p=>p[1]);
  $('dList').innerHTML=f.map(p=>'<dt>'+esc(p[0])+'</dt><dd>'+esc(p[1])+'</dd>').join('');
  $('dAbs').innerHTML=x.abs?'<b>الملخص</b><p style="margin:4px 0 0;white-space:pre-line">'+esc(x.abs)+'</p>':'';
  $('dCite').textContent=citation(x);
  const ok=/^https:\/\//i.test(x.link||'');$('dLink').style.display=ok?'':'none';if(ok)$('dLink').href=x.link;
  $('dDel').style.display=admin?'':'none';$('dDel').textContent='تعديل في لوحة التحكم';$('dCopy').textContent='نسخ التوثيق';
  $('dlg').showModal();
}
function goSpec(s){$('fSpec').value=s;page=1;render();$('catalog').scrollIntoView()}

/* ---------- admin ---------- */
const pending=()=>subs.filter(s=>(s.status||'pending')==='pending'&&!s.id.startsWith('imp-'));
function renderAdmin(){
  if(!admin)return;
  const pub=new Set(rows.map(r=>r.id));
  const rej=new Set(subs.filter(z=>z.id.startsWith('imp-')).map(z=>z.id.slice(4)));
  const imp=imports.filter(x=>x&&x.id&&!pub.has(x.id)&&!rej.has(String(x.id)));
  const pend=pending().sort((a,b)=>ms(a.submitted)-ms(b.submitted));
  $('kPend').textContent=pend.length+imp.length;$('kPub').textContent=rows.length;
  $('kRej').textContent=subs.filter(s=>s.status==='rejected').length;
  $('navPend').textContent=(pend.length+imp.length)||'';
  const all=[...imp.map(x=>({...x,_k:'imp'})),...pend.map(x=>({...x,_k:'sub'}))];
  const row=x=>'<div class="row"><span class="src '+x._k+'">'+(x._k==='imp'?'مُجهّزة للإضافة':'مقترحة من زائر')+'</span><h3>'+esc(x.title)+'</h3>'+metaLine(x)+
    (x.sup||x.fac?'<p>'+esc([x.sup?'المشرف: '+x.sup:'',x.fac].filter(Boolean).join(' — '))+'</p>':'')+
    (x.abs?'<p>'+esc(x.abs.length>260?x.abs.slice(0,260)+'…':x.abs)+'</p>':'')+
    (/^https:\/\//i.test(x.link||'')?'<p><a href="'+esc(x.link)+'" target="_blank" rel="noopener">الرابط المرفق</a></p>':'')+
    (x._k==='sub'?'<p>أُرسلت في '+esc(fmtDate(x.submitted))+'</p>':'')+
    '<div class="acts"><button class="btn ok" type="button" data-a="ok" data-k="'+x._k+'" data-id="'+esc(x.id)+'">قبول ونشر</button><button class="btn" type="button" data-a="ed" data-k="'+x._k+'" data-id="'+esc(x.id)+'">تعديل ثم نشر</button><button class="ghost" type="button" data-a="no" data-k="'+x._k+'" data-id="'+esc(x.id)+'">رفض</button></div></div>';
  $('t_pend').innerHTML=all.length?
    '<div class="allbar"><span>بانتظار المراجعة: <b>'+all.length+'</b></span><button class="btn ok" type="button" id="allGo">قبول ونشر الكل ('+all.length+')</button><span class="msg" id="allMsg" role="status"></span></div>'+all.map(row).join('')
    :'<div class="empty"><h3>لا رسائل بانتظار المراجعة</h3><p>ستظهر هنا الرسائل التي يقترحها الزوار.</p></div>';
  const q=norm($('pq').value);
  const pr=rows.filter(x=>!q||norm([x.title,x.author,x.uni].join(' ')).includes(q)).sort((a,b)=>ms(b.added)-ms(a.added));
  $('pubList').innerHTML=pr.length?pr.map(x=>'<div class="row"><h3>'+esc(x.title)+'</h3>'+metaLine(x)+'<div class="acts"><button class="btn" type="button" data-a="pe" data-id="'+esc(x.id)+'">تعديل</button><button class="ghost" type="button" data-a="pd" data-id="'+esc(x.id)+'">حذف</button></div></div>').join(''):'<div class="empty"><h3>لا شيء منشور بعد</h3></div>';
}
function tab(t){document.querySelectorAll('#tabs button[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));['pend','new','txt','pub','vis','vol'].forEach(k=>$('t_'+k).hidden=k!==t);if(t==='vis')loadVisits();if(t==='vol')loadVolunteers()}
function startEdit(src,x){
  edit={src,id:x.id};fillForm('a_',x);
  $('editBanner').hidden=false;$('editBanner').textContent=src!=='pub'?'تعدّل رسالة مقترحة؛ ستُنشر بعد الحفظ.':'تعدّل رسالة منشورة.';
  $('a_save').textContent=src!=='pub'?'حفظ ونشر':'حفظ التعديل';$('aCancel').hidden=false;say('a_','');
  tab('new');$('admin').scrollIntoView();
}
function endEdit(){edit=null;fillForm('a_',null);$('editBanner').hidden=true;$('a_save').textContent='نشر في الفهرس';$('aCancel').hidden=true}
async function approve(id,rec,submitted){
  const b=F.writeBatch(fs);
  b.set(F.doc(fs,'theses',id),{...pick(rec),added:F.serverTimestamp(),submitted:submitted||null});
  b.update(F.doc(fs,'submissions',id),{status:'approved'});
  await b.commit();
}
const armed={};
function confirm2(btn,key,label){if(armed[key])return true;armed[key]=1;btn.textContent='اضغط مرة أخرى للتأكيد';setTimeout(()=>{delete armed[key];if(btn.isConnected)btn.textContent=label},4000);return false}

/* ---------- events ---------- */
['q','fDeg','fSpec','fUni','fCountry','sort'].forEach(id=>$(id).addEventListener('input',()=>{page=1;render()}));
$('reset').addEventListener('click',()=>{['q','fDeg','fSpec','fUni','fCountry'].forEach(id=>$(id).value='');page=1;render()});
$('heroSearch').addEventListener('submit',e=>{e.preventDefault();$('q').value=$('q0').value;page=1;render();$('catalog').scrollIntoView()});
$('quick').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)goSpec(b.dataset.s)});
$('specGrid').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)goSpec(b.dataset.s)});
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openItem(b.dataset.id)});
$('pager').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){page=+b.dataset.p;render();$('catalog').scrollIntoView()}});
$('dClose').addEventListener('click',()=>$('dlg').close());
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))$('dlg').close()});
$('dCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('dCite').textContent);$('dCopy').textContent='تم النسخ'}catch(_){$('dCopy').textContent='تعذّر النسخ، انسخه يدويًا'}});
$('dDel').addEventListener('click',()=>{$('dlg').close();if(cur)startEdit('pub',cur)});

$('f').addEventListener('submit',async e=>{
  e.preventDefault();
  if($('i_hp').value)return;                       // spam trap
  const rec=readForm('i_');if(typeof rec==='string')return say('i_',rec,'var(--red)');
  if(!ready)return say('i_','الموقع غير متصل بقاعدة البيانات الآن؛ أعد المحاولة لاحقًا.','var(--red)');
  const file=$('i_file')?.files?.[0];
  if(file){
    if(!UPTYPES.test(file.name))return say('i_','الملف يجب أن يكون PDF أو Word.','var(--red)');
    if(file.size>UPMB*1048576)return say('i_','حجم الملف أكبر من '+UPMB+' ميغابايت؛ ضع رابطه في خانة الرابط بدلًا من رفعه.','var(--red)');
  }
  $('i_save').disabled=true;say('i_',file?'جارٍ رفع الملف… قد يستغرق دقيقة':'جارٍ الإرسال…');
  try{
    if(file){
      let url;try{url=await upload(file,rec.title)}catch(m){say('i_',String(m),'var(--red)');$('i_save').disabled=false;return}
      if(rec.link&&rec.link!==url)rec.abs=(rec.abs+(rec.abs?'\n':'')+'رابط آخر: '+rec.link).slice(0,MAX.abs);
      rec.link=url;say('i_','رُفع الملف، جارٍ الإرسال…');
    }
    const ref=await F.addDoc(F.collection(fs,'submissions'),{...rec,status:'pending',submitted:F.serverTimestamp()});
    saveMine([...loadMine(),{id:ref.id,title:rec.title,at:Date.now()}]);renderMine();
    fillForm('i_',null);if($('i_file'))$('i_file').value='';say('i_','وصلت رسالتك، وستُنشر بعد مراجعة الإدارة. جزاك الله خيرًا.','#1f7a4a');
  }catch(err){console.error(err);say('i_','لم تُرسل؛ تحقق من الاتصال وأعد المحاولة.','var(--red)')}
  $('i_save').disabled=false;
});

async function publishImport(x,rec){await F.setDoc(F.doc(fs,'theses',String(x.id)),{...pick(rec||x),added:F.serverTimestamp()})}
async function rejectImport(x){
  const ref=F.doc(fs,'submissions','imp-'+x.id);
  await F.setDoc(ref,{...pick(x),status:'pending',submitted:F.serverTimestamp()});
  await F.updateDoc(ref,{status:'rejected'});
}
$('t_pend').addEventListener('click',async e=>{
  if(e.target.id==='allGo'){
    const btn=e.target;if(!confirm2(btn,'all',btn.textContent))return;btn.disabled=true;$('allMsg').textContent='جارٍ النشر…';
    try{
      const pub=new Set(rows.map(r=>r.id)),rej=new Set(subs.filter(z=>z.id.startsWith('imp-')).map(z=>z.id.slice(4)));
      const ops=[];
      for(const x of imports)if(x&&x.id&&!pub.has(x.id)&&!rej.has(String(x.id)))ops.push(b=>b.set(F.doc(fs,'theses',String(x.id)),{...pick(x),added:F.serverTimestamp()}));
      for(const x of pending())ops.push(b=>{b.set(F.doc(fs,'theses',x.id),{...pick(x),added:F.serverTimestamp(),submitted:x.submitted||null});b.update(F.doc(fs,'submissions',x.id),{status:'approved'})});
      for(let i=0;i<ops.length;i+=200){const b=F.writeBatch(fs);ops.slice(i,i+200).forEach(f=>f(b));await b.commit()}
      $('allMsg').textContent='نُشرت '+ops.length+' رسالة.';
    }catch(err){console.error(err);btn.disabled=false;$('allMsg').textContent='تعذّر النشر.'}
    return;
  }
  const b=e.target.closest('[data-a]');if(!b)return;
  const imp=b.dataset.k==='imp';const x=imp?imports.find(s=>String(s.id)===b.dataset.id):subs.find(s=>s.id===b.dataset.id);if(!x)return;
  try{
    if(b.dataset.a==='ok'){b.disabled=true;imp?await publishImport(x):await approve(x.id,x,x.submitted)}
    else if(b.dataset.a==='ed')startEdit(imp?'imp':'sub',x);
    else if(b.dataset.a==='no'){if(!confirm2(b,'no'+x.id,'رفض'))return;b.disabled=true;imp?await rejectImport(x):await F.updateDoc(F.doc(fs,'submissions',x.id),{status:'rejected'})}
  }catch(err){console.error(err);b.disabled=false;b.textContent='تعذّر التنفيذ'}
});
$('pubList').addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const x=rows.find(s=>s.id===b.dataset.id);if(!x)return;
  if(b.dataset.a==='pe')return startEdit('pub',x);
  if(!confirm2(b,'pd'+x.id,'حذف'))return;
  try{b.disabled=true;await F.deleteDoc(F.doc(fs,'theses',x.id))}catch(err){console.error(err);b.disabled=false;b.textContent='تعذّر الحذف'}
});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)tab(b.dataset.t)});
$('pq').addEventListener('input',renderAdmin);
$('aCancel').addEventListener('click',()=>{endEdit();tab('pend')});
$('af').addEventListener('submit',async e=>{
  e.preventDefault();const rec=readForm('a_');if(typeof rec==='string')return say('a_',rec,'var(--red)');
  $('a_save').disabled=true;say('a_','جارٍ الحفظ…');
  try{
    if(edit?.src==='sub'){const x=subs.find(s=>s.id===edit.id);await approve(edit.id,rec,x?.submitted);endEdit();say('a_','نُشرت الرسالة.','#1f7a4a');tab('pend')}
    else if(edit?.src==='imp'){const x=imports.find(z=>String(z.id)===String(edit.id));await publishImport(x||{id:edit.id},rec);endEdit();say('a_','نُشرت الرسالة.','#1f7a4a');tab('pend')}
    else if(edit?.src==='pub'){await F.updateDoc(F.doc(fs,'theses',edit.id),{...rec,edited:F.serverTimestamp()});endEdit();say('a_','حُفظ التعديل.','#1f7a4a')}
    else{await F.addDoc(F.collection(fs,'theses'),{...rec,added:F.serverTimestamp()});fillForm('a_',null);say('a_','نُشرت الرسالة في الفهرس.','#1f7a4a')}
  }catch(err){console.error(err);say('a_','لم يُحفظ: تأكد أن حسابك مسجّل مشرفًا.','var(--red)')}
  $('a_save').disabled=false;
});

/* ---------- add from pasted text ---------- */
const SPEC_MAP=[[/عقيد|اعتقاد|فرق|أديان|ملل/,'العقيدة'],[/سنة|سنّة|حديث/,'الحديث وعلومه'],[/قرآن|تفسير|قراءات/,'التفسير وعلوم القرآن'],[/أصول الفقه|فقه|قضاء|أسرة|أحوال شخصية/,'الفقه وأصوله'],[/دعوة|ثقافة/,'الدعوة والثقافة الإسلامية'],[/نحو|صرف/,'النحو والصرف'],[/أدب|نقد|بلاغة/,'الأدب والنقد'],[/لغة|عربية/,'اللغة العربية وآدابها'],[/تاريخ|حضارة|سيرة/,'التاريخ والحضارة'],[/تربي/,'التربية'],[/اقتصاد|مصرف/,'الاقتصاد الإسلامي'],[/أنظمة|نظام|قانون|سياسة شرعية/,'القانون والشريعة'],[/اجتماع/,'العلوم الاجتماعية']];
const mapSpec=t=>{for(const [re,v] of SPEC_MAP)if(re.test(t))return v;return ''};
const isDeg=c=>/^(ال)?(ماجستير|ماجيستير|دكتوراه|دكتوراة|ليسانس|بكالوريوس|دبلوم|بحث تخرج|بحث التخرج|تخرج)/.test(c);
const normDeg=c=>/ماج/.test(c)?'ماجستير':/دكتور/.test(c)?'دكتوراه':/ليسانس|بكالوريوس|تخرج/.test(c)?'بكالوريوس / ليسانس':/دبلوم/.test(c)?'دبلوم عالٍ':c;
const isSup=c=>/^(أ\s*\.?\s*د|أ\.د|د\s*\.|د\/|أ\s*\.|الدكتور|الأستاذ|بروف)/.test(c);
const isSpecCell=c=>c.split(/\s+/).length<=4&&!!mapSpec(c)&&!isSup(c)&&!isDeg(c);
function parseLine(line){
  let cells=line.includes('\t')?line.split('\t'):line.includes('|')?line.split('|'):line.split(/\s{2,}/);
  cells=cells.map(c=>c.replace(/\s+/g,' ').trim()).filter(c=>c&&!/^\d+$/.test(c));
  if(!cells.length)return null;
  const r={title:'',author:'',degree:'',spec:'',sup:'',fac:''},used=new Set();
  const di=cells.findIndex(isDeg);if(di>=0){r.degree=normDeg(cells[di]);used.add(di)}
  const si=cells.findIndex((c,i)=>!used.has(i)&&isSup(c));if(si>=0){r.sup=cells[si];used.add(si)}
  // specialty: first short cell that maps to a known field (usually the first column)
  const pi=cells.findIndex((c,i)=>!used.has(i)&&isSpecCell(c)&&(i===0||i<di||di<0));
  if(pi>=0){r.spec=mapSpec(cells[pi]);used.add(pi)}
  let rest=cells.map((c,i)=>[c,i]).filter(([,i])=>!used.has(i));
  if(rest.length){const t=rest.reduce((a,b)=>b[0].length>a[0].length?b:a);r.title=t[0];used.add(t[1]);rest=rest.filter(x=>x[1]!==t[1])}
  // author: the cell just before the degree, otherwise the shortest name-like cell before the title
  let ai=rest.find(([,i])=>di>=0&&i===di-1)||rest.find(([c])=>c.split(' ').length<=6);
  if(ai){r.author=ai[0];used.add(ai[1]);rest=rest.filter(x=>x[1]!==ai[1])}
  if(rest.length)r.fac=rest.map(x=>x[0]).join('، ');
  if(!r.spec)r.spec=mapSpec(r.fac+' '+r.title)||'أخرى';
  if(!r.degree)r.degree='ماجستير';
  return r;
}
let txRows=[];
const TXK=[['title','العنوان','full'],['author','الباحث'],['degree','الدرجة','',DEG],['spec','التخصص','',SPEC],['sup','المشرف'],['uni','الجامعة'],['fac','الكلية / المسار'],['country','البلد'],['year','السنة']];
const titleKey=t=>norm(t).replace(/[^\p{L}\p{N}]+/gu,'');
function renderTx(){
  const have=new Set(rows.map(r=>titleKey(r.title)));
  if(!txRows.length){$('txOut').innerHTML='';return}
  $('txOut').innerHTML='<div class="txhead" style="margin:16px 0 8px"><b>النتيجة: '+txRows.length+' رسالة</b><span class="note">راجع الخانات وصحّح ما يلزم قبل النشر.</span></div>'+
    txRows.map((r,i)=>'<div class="row" data-i="'+i+'"><div class="txhead"><b>'+(i+1)+'</b>'+(have.has(titleKey(r.title))?'<span class="warn">منشورة سابقًا في الفهرس</span>':'')+'<button class="ghost" type="button" data-del="'+i+'">حذف من القائمة</button></div><div class="txrow">'+
    TXK.map(([k,l,c,opt])=>'<label class="'+(c||'')+'">'+l+(opt?'<select data-k="'+k+'">'+[...new Set([r[k],...opt])].filter(Boolean).map(v=>'<option'+(v===r[k]?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':'<input data-k="'+k+'" value="'+esc(r[k]||'')+'">')+'</label>').join('')+
    '</div></div>').join('')+
    '<div class="acts"><button class="btn ok" type="button" id="txPub">نشر '+txRows.length+' في الفهرس</button><span class="msg" id="txMsg" role="status"></span></div>';
}
const remember=(k,v)=>{try{localStorage.setItem('chadTheses.'+k,v)}catch(_){}};
const recall=(k,d)=>{try{return localStorage.getItem('chadTheses.'+k)??d}catch(_){return d}};
$('txUni').value=recall('txUni','جامعة القصيم');$('txCountry').value=recall('txCountry','السعودية');
$('txGo').addEventListener('click',()=>{
  const uni=$('txUni').value.trim(),country=$('txCountry').value.trim();remember('txUni',uni);remember('txCountry',country);
  txRows=$('txIn').value.split(/\r?\n/).map(parseLine).filter(r=>r&&r.title).map(r=>({...r,uni,country,year:''}));
  if(!txRows.length){$('txOut').innerHTML='<p class="warn">لم أجد أسطرًا صالحة؛ تأكد أن كل رسالة في سطر مستقل.</p>';return}
  renderTx();
});
$('txClear').addEventListener('click',()=>{$('txIn').value='';txRows=[];renderTx()});
$('txOut').addEventListener('input',e=>{const el=e.target.closest('[data-k]');if(!el)return;const i=+el.closest('[data-i]').dataset.i;txRows[i][el.dataset.k]=el.value});
$('txOut').addEventListener('click',async e=>{
  const d=e.target.closest('[data-del]');if(d){txRows.splice(+d.dataset.del,1);renderTx();return}
  if(e.target.id!=='txPub')return;
  const btn=e.target,m=$('txMsg');
  const bad=txRows.findIndex(r=>!r.title||!r.author);if(bad>=0){m.style.color='var(--red)';m.textContent='الرسالة '+(bad+1)+' ينقصها العنوان أو اسم الباحث.';return}
  btn.disabled=true;m.style.color='';m.textContent='جارٍ النشر…';
  try{
    for(let s=0;s<txRows.length;s+=400){const b=F.writeBatch(fs);txRows.slice(s,s+400).forEach(r=>b.set(F.doc(F.collection(fs,'theses')),{...pick(r),added:F.serverTimestamp()}));await b.commit()}
    const n=txRows.length;txRows=[];$('txIn').value='';renderTx();
    $('txOut').innerHTML='<p class="msg" style="color:#1f7a4a">نُشرت '+n+' رسالة في الفهرس.</p>';
  }catch(err){console.error(err);btn.disabled=false;m.style.color='var(--red)';m.textContent='تعذّر النشر؛ تأكد أنك داخل بحساب المشرف.'}
});

/* login */
function showLogin(){ $('login').hidden=false;$('login').scrollIntoView() }
function route(){ const vs=location.hash==='#volunteer';if(vs&&$('volunteer').hidden){$('volunteer').hidden=false;setTimeout(()=>$('volunteer').scrollIntoView({behavior:'smooth'}),30)}
  if(location.hash==='#login'||location.hash==='#admin'){ if(admin){$('admin').hidden=false;$('admin').scrollIntoView()} else showLogin() } }
window.addEventListener('hashchange',route);
$('loginBtn').addEventListener('click',async()=>{
  if(!ready){$('loginTxt').textContent='قاعدة البيانات غير متصلة.';return}
  try{await F.signInWithPopup(auth,new F.GoogleAuthProvider())}
  catch(err){console.error(err);$('loginTxt').textContent='تعذّر الدخول: '+(err.code||'خطأ غير معروف')}
});
const doLogout=()=>F&&F.signOut(auth);
$('logout').addEventListener('click',doLogout);$('logout2').addEventListener('click',doLogout);

async function onUser(u){
  user=u;unsubAdmin.forEach(f=>f());unsubAdmin=[];admin=false;subs=[];
  $('admin').hidden=true;$('navAdmin').hidden=true;$('uidBox').hidden=true;$('logout2').hidden=!u;$('loginBtn').hidden=!!u;
  if(!u){$('loginTxt').textContent='سجّل الدخول بحساب Google المعتمد مشرفًا على الموقع.';return}
  try{admin=(await F.getDoc(F.doc(fs,'admins',u.uid))).exists()}catch(_){admin=false}
  if(!admin){
    $('loginTxt').textContent='هذا الحساب لا يملك صلاحية الإدارة.';
    const box=$('uidBox');box.hidden=false;
    box.innerHTML='<span>معرّف الحساب:</span><code dir="ltr" id="uidTxt"></code><button class="ghost" type="button" id="uidCopy">نسخ</button>';
    $('uidTxt').textContent=u.uid;
    $('uidCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(u.uid);$('uidCopy').textContent='تم النسخ'}catch(_){}});
    return;
  }
  $('login').hidden=true;$('admin').hidden=false;$('navAdmin').hidden=false;
  watchTheses();loadVolunteers();
  unsubAdmin.push(F.onSnapshot(F.collection(fs,'submissions'),snap=>{subs=snap.docs.map(d=>({...d.data(),id:d.id}));renderAdmin()},err=>console.error(err)));
  try{const r=await fetch('imports.json?v='+Date.now());if(r.ok){const a=await r.json();if(Array.isArray(a))imports=a.slice(0,500)}}catch(_){}
  renderAdmin();route();
}

/* ---------- visits (every page load counts, Chad time) ---------- */
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Ndjamena',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
// counted over plain HTTPS (REST), so it works even when the Firebase SDK cannot load
const RB=()=>'https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents';
async function countVisit(){
  if(!firebaseConfig||!firebaseConfig.projectId)return;
  const d=today(),path=id=>'projects/'+firebaseConfig.projectId+'/databases/(default)/documents/stats/'+id;
  try{
    if(!navigator.webdriver){
      await fetch(RB()+':commit',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({writes:['d-'+d,'total'].map(id=>({transform:{document:path(id),fieldTransforms:[{fieldPath:'n',increment:{integerValue:'1'}}]}}))})});
    }
    const g=async id=>{const r=await fetch(RB()+'/stats/'+id);if(!r.ok)return 0;const j=await r.json();return +((j.fields&&j.fields.n&&j.fields.n.integerValue)||0)};
    const [a,b]=await Promise.all([g('d-'+d),g('total')]);
    $('vToday').textContent=a.toLocaleString('ar');$('vTotal').textContent=b.toLocaleString('ar');$('visits').hidden=false;
  }catch(err){console.warn('visits',err)}
}
async function loadVisits(){
  try{
    const snap=await F.getDocs(F.collection(fs,'stats'));let total=0;const days=[];
    snap.forEach(x=>{const n=x.data().n||0;if(x.id==='total')total=n;else if(x.id.startsWith('d-'))days.push([x.id.slice(2),n])});
    days.sort((p,q)=>q[0].localeCompare(p[0]));const last=days.slice(0,30),mx=Math.max(1,...last.map(x=>x[1]));
    const wk=days.slice(0,7).reduce((s,x)=>s+x[1],0);
    $('visList').innerHTML='<div class="vsum"><div>اليوم<b>'+((days[0]&&days[0][0]===today())?days[0][1]:0)+'</b></div><div>آخر 7 أيام<b>'+wk+'</b></div><div>الإجمالي<b>'+total+'</b></div></div>'+
      (last.length?last.map(([d,n])=>'<div class="vrow"><span>'+esc(new Date(d+'T12:00:00Z').toLocaleDateString('ar',{weekday:'short',day:'numeric',month:'long'}))+'</span><i style="width:'+Math.max(2,n/mx*100)+'%"></i><b>'+n+'</b></div>').join(''):'<p class="note">لا زيارات مسجّلة بعد.</p>')+
      '<p class="note" style="margin-top:10px">تُحسب كل زيارة (كل فتح للموقع)، واليوم بتوقيت تشاد.</p>';
  }catch(err){console.error(err);$('visList').innerHTML='<p class="note">تعذّر تحميل الإحصاءات؛ تأكد من تحديث قواعد Firestore.</p>'}
}

/* ---------- catalog: theses bundled into a few docs (few reads per visit) ---------- */
let thesesUnsub=null,catMeta=null,syncT=null;
function setRows(r,isLive){if(isLive)live=true;rows=r;renderMeta();render();renderMine();renderAdmin()}
function watchTheses(){
  if(thesesUnsub)return;
  thesesUnsub=F.onSnapshot(F.collection(fs,'theses'),snap=>{
    setRows(snap.docs.map(d=>({...d.data(),id:d.id})),true);
    if(admin)scheduleSync();
  },err=>{console.error(err);if(!rows.length)ready=false;render()});
}
async function loadCatalog(){
  const snap=await F.getDocs(F.collection(fs,'catalog'));
  const chunks=snap.docs.filter(d=>/^c\d+$/.test(d.id)).sort((a,b)=>a.id.slice(1)-b.id.slice(1));
  if(!chunks.length){watchTheses();return}      // not built yet: read theses directly
  if(!thesesUnsub)setRows(chunks.flatMap(d=>d.data().items||[]),true);
}
const hashStr=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)+'-'+t.length};
function scheduleSync(){clearTimeout(syncT);syncT=setTimeout(()=>syncCatalog().catch(err=>console.error('catalog',err)),1500)}
async function syncCatalog(){
  if(!admin)return;
  const items=rows.map(r=>{const o={id:String(r.id)};KEYS.forEach(k=>{if(r[k])o[k]=String(r[k])});o.added=ms(r.added)||0;return o}).sort((a,b)=>b.added-a.added||a.id.localeCompare(b.id));
  const enc=new TextEncoder(),chunks=[];let cur=[],size=0;
  for(const it of items){const n=enc.encode(JSON.stringify(it)).length+16;if(cur.length&&size+n>700000){chunks.push(cur);cur=[];size=0}cur.push(it);size+=n}
  if(cur.length)chunks.push(cur);
  const sig=hashStr(JSON.stringify(chunks));
  if(!catMeta){try{const m=await F.getDoc(F.doc(fs,'catalog','meta'));catMeta=m.exists()?m.data():{}}catch(_){catMeta={}}}
  if(catMeta.sig===sig)return;
  const b=F.writeBatch(fs);
  chunks.forEach((c,i)=>b.set(F.doc(fs,'catalog','c'+i),{items:c}));
  for(let i=chunks.length;i<(catMeta.chunks||0);i++)b.delete(F.doc(fs,'catalog','c'+i));
  const meta={chunks:chunks.length,count:items.length,sig,updated:F.serverTimestamp()};
  b.set(F.doc(fs,'catalog','meta'),meta);await b.commit();catMeta=meta;
}


/* ---------- volunteers ---------- */
const VAREAS=['جمع البيانات','الإدخال والتدقيق','التواصل','الإعلام والتصميم','الترجمة','التقنية'];
const VQUAL=['طالب بكالوريوس','بكالوريوس','طالب دراسات عليا','ماجستير','دكتوراه','غير ذلك'],VTIME=['ساعة إلى ساعتين أسبوعيًا','3 إلى 5 ساعات أسبوعيًا','أكثر من 5 ساعات أسبوعيًا'];
const VF=[['name','الاسم الكامل',1,'',120],['wa','رقم الواتساب مع رمز الدولة',1,'',30,' dir="ltr" inputmode="tel" placeholder="+235…"'],['email','البريد الإلكتروني',0,'',120,' type="email" dir="ltr"'],['place','بلد الإقامة والمدينة',1,'',120],
 ['qual','المؤهل العلمي',1,'sel',60,VQUAL],['specuni','التخصص والجامعة',0,'',200],['areas','مجالات التطوع التي ترغب فيها',1,'chk',600,VAREAS],['langs','اللغات التي تجيدها',0,'chk',200,['العربية','الفرنسية','الإنجليزية']],
 ['time','الوقت المتاح',1,'sel',60,VTIME],['unis','هل تعرف جامعة أو جهة فيها رسائل لتشاديين؟ اذكرها',0,'ta',1000],['skills','خبراتك أو مهاراتك ذات الصلة',0,'ta',1000],['notes','ملاحظات أو اقتراحات',0,'ta',1000]];
$('vf').innerHTML=VF.map(([k,l,r,t,mx,x])=>{const lt='<span class="lt">'+l+(r?'<span class="req">*</span>':'')+'</span>';
  if(t==='chk')return '<div class="full"><span class="lt" style="display:block;margin-bottom:8px;font-weight:500">'+l+(r?'<span class="req">*</span>':'')+'</span><div class="chks" id="v_'+k+'">'+x.map(v=>'<label><input type="checkbox" value="'+esc(v)+'">'+esc(v)+'</label>').join('')+'</div></div>';
  if(t==='sel')return '<label>'+lt+'<select id="v_'+k+'">'+opts(x,'اختر…')+'</select></label>';
  if(t==='ta')return '<label class="full">'+lt+'<textarea id="v_'+k+'" maxlength="'+mx+'"></textarea></label>';
  return '<label>'+lt+'<input id="v_'+k+'" maxlength="'+mx+'"'+(x||'')+'></label>'}).join('')+
  '<input id="v_hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip-path:inset(50%);pointer-events:none">'+
  '<div class="full" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn red" type="submit" id="v_save">أرسل طلب التطوع</button><span class="msg" id="v_msg" role="status"></span></div>';
const vread=k=>{const el=$('v_'+k);return el.classList.contains('chks')?[...el.querySelectorAll('input:checked')].map(i=>i.value).join('، '):el.value.trim()};
$('vf').addEventListener('submit',async e=>{
  e.preventDefault();if($('v_hp').value)return;
  const rec={};VF.forEach(([k])=>{const v=vread(k);if(v)rec[k]=v});
  if(VF.some(([k,,r])=>r&&!rec[k]))return say('v_','أكمل الحقول المعلّمة بنجمة، واختر مجالًا واحدًا على الأقل.','#b3262e');
  if(!/^\+?[\d\s()-]{6,30}$/.test(rec.wa))return say('v_','اكتب رقم الواتساب بالأرقام مع رمز الدولة.','#b3262e');
  if(rec.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email))return say('v_','البريد الإلكتروني غير صحيح.','#b3262e');
  rec.status='new';
  const btn=$('v_save');btn.disabled=true;say('v_','جارٍ الإرسال…');
  try{
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,10);
    const name='projects/'+firebaseConfig.projectId+'/databases/(default)/documents/volunteers/'+id;
    const fields={};Object.entries(rec).forEach(([k,v])=>fields[k]={stringValue:v});
    const r=await fetch(RB()+':commit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name,fields},updateTransforms:[{fieldPath:'submitted',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
    if(!r.ok)throw new Error('HTTP '+r.status);
    $('vf').reset();say('v_','✓ وصل طلبك، جزاك الله خيرًا، وسنتواصل معك قريبًا إن شاء الله.','#138a52');
  }catch(err){console.error(err);say('v_','تعذّر الإرسال، حاول مرة أخرى بعد قليل.','#b3262e')}
  finally{btn.disabled=false}
});
async function loadVolunteers(){
  const box=$('volList');
  try{
    const snap=await F.getDocs(F.collection(fs,'volunteers'));
    const L=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>ms(b.submitted)-ms(a.submitted));
    const nw=L.filter(x=>x.status!=='done').length;$('volN').textContent=nw||'';
    const lab={wa:'واتساب',email:'البريد',place:'الإقامة',qual:'المؤهل',specuni:'التخصص والجامعة',areas:'المجالات',langs:'اللغات',time:'الوقت المتاح',unis:'جامعات يعرفها',skills:'الخبرات',notes:'ملاحظات'};
    box.innerHTML=L.length?'<p class="note" style="margin-bottom:12px">عدد الطلبات: '+L.length+' (جديد: '+nw+')</p>'+L.map(x=>{
      const wa=String(x.wa||'').replace(/[^\d]/g,'');
      return '<div class="vrow'+(x.status==='done'?' done':'')+'"><h4>'+esc(x.name)+'</h4><span class="note">'+(ms(x.submitted)?new Date(ms(x.submitted)).toLocaleDateString('ar',{day:'numeric',month:'long',year:'numeric'}):'')+(x.status==='done'?' · تم التواصل':' · جديد')+'</span><dl>'+
      Object.keys(lab).filter(k=>x[k]).map(k=>'<dt>'+lab[k]+'</dt><dd>'+(k==='wa'?'<a href="https://wa.me/'+wa+'" target="_blank" rel="noopener" dir="ltr">'+esc(x.wa)+'</a>':k==='email'?'<a href="mailto:'+esc(x.email)+'" dir="ltr">'+esc(x.email)+'</a>':esc(x[k]))+'</dd>').join('')+
      '</dl><div class="acts"><button class="ghost" type="button" data-v="st" data-id="'+esc(x.id)+'" data-s="'+(x.status==='done'?'new':'done')+'">'+(x.status==='done'?'إرجاعه إلى جديد':'تم التواصل ✓')+'</button><button class="ghost" type="button" data-v="del" data-id="'+esc(x.id)+'">حذف</button></div></div>'}).join(''):'<p class="note">لا طلبات تطوع بعد.</p>';
  }catch(err){console.error(err);box.innerHTML='<p class="note">تعذّر تحميل طلبات التطوع؛ تأكد من تحديث قواعد Firestore.</p>'}
}
$('volList').addEventListener('click',async e=>{
  const b=e.target.closest('[data-v]');if(!b||!admin)return;const ref=F.doc(fs,'volunteers',b.dataset.id);
  try{
    if(b.dataset.v==='del'){if(!confirm2(b,'vd'+b.dataset.id,'حذف'))return;await F.deleteDoc(ref)}
    else await F.updateDoc(ref,{status:b.dataset.s});
    loadVolunteers();
  }catch(err){console.error(err);b.textContent='تعذّر'}
});

$('vClose').addEventListener('click',()=>{$('volunteer').hidden=true;history.replaceState(null,'',location.pathname+location.search);scrollTo({top:0,behavior:'smooth'})});
/* ---------- boot ---------- */
{const y=document.getElementById('yr');if(y)y.textContent=new Date().getFullYear()}
{const qs=new URLSearchParams(location.search).get('q');if(qs){$('q').value=qs;$('q0').value=qs}}
renderMeta();render();renderMine();route();
// نسخة محفوظة من الفهرس تظهر فورًا، ثم تُستبدل بالبيانات الحية إن اتصلت قاعدة البيانات
let live=false;
fetch('theses.json?v='+Date.now()).then(r=>r.ok?r.json():[]).then(a=>{if(!live&&Array.isArray(a)&&a.length)setRows(a)}).catch(()=>{});
countVisit();
(async()=>{
  try{
    if(!firebaseConfig||!firebaseConfig.projectId)throw new Error('missing firebase config');
    const [app,store,au]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-firestore.js'),import(SDK+'firebase-auth.js')]);
    F={...store,...au};
    const a=app.initializeApp(firebaseConfig);
    fs=store.getFirestore(a);auth=au.getAuth(a);
    ready=true;
    loadCatalog().catch(err=>{console.error(err);watchTheses()});
    au.onAuthStateChanged(auth,onUser);
    route();
  }catch(err){console.error(err);if(!rows.length)ready=false;render()}
})();

'use strict';
(()=>{
 const $=id=>document.getElementById(id),V=JarvisVersions;
 let en=false,live=null,candidate=null,plan=null,serial=0,timer=null,manager;
 const t=(tr,eng)=>en?eng:tr;
 const report=(code,msg)=>{$('status').dataset.code=code;$('status').textContent=msg};
 const drafts=JarvisDrafts.create(),owners=new WeakMap();
 function doc(){return live?.contentDocument}
 function profile(){return doc()?.getElementById('profile')?.value}
 function refreshDraft(){
  window.removeEventListener('beforeunload',warnDraft);
  if(drafts.dirty())window.addEventListener('beforeunload',warnDraft);
  const p=profile(),pending=p&&drafts.review(p);
  $('draftBox').hidden=!pending;
  $('draftHint').textContent=t('Bu profilde geçici taslak var. Hafızayı aç, varsa listeyi çöz ve boş bir taslak seç. Sayfayı kapatmadan önce kaydet.','Temporary draft available. Allow memory, unlock any list and select a blank draft. Save before closing.');
  $('draftRestore').textContent=t('Taslağı forma getir','Restore to form');
  $('draftDiscard').textContent=t('Taslağı sil','Discard draft');
 }
 function watchDraft(f){
  f.draftSession=Symbol();const d=f.contentDocument,el=k=>d.getElementById(k);
  function remember(){
   if(f!==live)return;
   const p=profile(),data=Object.fromEntries(JarvisDrafts.fields.map(k=>[k,el(k)?.value||'']));
   disk.observe(p);const old=drafts.review(p);
   if(old&&owners.get(old)!==f.draftSession)return;
   drafts.capture(p,data,localStorage.getItem(V.key(p))!==null);
   if(drafts.review(p))owners.set(drafts.review(p),f.draftSession);
   refreshDraft();
  }
  for(const ev of ['input','change','click'])d.addEventListener(ev,()=>{if(f===live)stopDisk()},true);
  d.addEventListener('input',e=>{if(JarvisDrafts.fields.includes(e.target.id))remember()},true);
  d.addEventListener('change',()=>{if(f===live)refreshDraft()});
  const observer=new MutationObserver(()=>{
   if(f!==live)return;
   const code=el('result').dataset.code;
   if(code==='draft')remember();
   if(code==='saved'){
    const p=profile(),ticket=drafts.review(p);
    if(ticket&&owners.get(ticket)===f.draftSession&&!ticket.row.text&&['task','note','rem'].every(k=>ticket.row[k]===el(k).value))drafts.clear(p);
   }
   refreshDraft();
  });
  observer.observe(el('result'),{attributes:true,attributeFilter:['data-code']});
  refreshDraft();
 }
 $('draftRestore').onclick=e=>{
  if(!e.isTrusted||document.hidden||!doc()||live.inert)return;
  const el=k=>doc().getElementById(k),p=profile(),ticket=drafts.review(p);
  if(!ticket)return;
  const unlocked=el('records')?.options.length>1&&el('records').value==='-1';
  const allowed=(localStorage.getItem(V.key(p))===null||unlocked)&&!el('editor').hidden&&!el('task').disabled&&(!el('records')||el('records').value==='-1');
  const empty=JarvisDrafts.fields.every(k=>el(k)&&!el(k).value);
  try{
   const data=drafts.take(p,ticket,allowed,unlocked,empty);
   for(const k of JarvisDrafts.fields)el(k).value=data[k];
   drafts.capture(p,data,ticket.bound);owners.set(drafts.review(p),live.draftSession);refreshDraft();el('note').focus();
  }catch{$('draftHint').textContent=t('Hafızayı aç ve varsa kayıtları parolayla yükle. Boş bir yeni taslak seç.','Open memory and unlock existing records. Select an empty new draft.')}
 };
 $('draftDiscard').onclick=e=>{
  if(e.isTrusted&&profile()&&!live.inert&&confirm(t('Geçici taslak silinsin mi?','Discard temporary draft?'))){drafts.clear(profile());refreshDraft()}
 };
 function warnDraft(e){if(drafts.dirty()){e.preventDefault();e.returnValue=true}}
 function resume(){
  reset();let n;
  try{n=manager.active()}catch{live?.remove();live=null;refreshDraft();report('error','Geçiş bilgisi bozuk · Invalid release');return}
  pause(n);
 }

 const disk=JarvisPersistent.create({liveKey:V.key,local:localStorage,crypto,locks:navigator.locks,fresh:p=>profile()===p&&!live.inert&&!document.hidden&&!doc().getElementById('editor').hidden});
 const merge=JarvisPersistent.merger({liveKey:V.key,local:localStorage,crypto,locks:navigator.locks,fresh:p=>profile()===p&&!live.inert&&!document.hidden&&!doc().getElementById('editor').hidden});
 const vault=JarvisPersistent.vault({serialAudit:true,yieldTask:auditPause,liveKey:V.key,local:localStorage,crypto,locks:navigator.locks,fresh:p=>profile()===p&&!live.inert&&!document.hidden&&!doc().getElementById('editor').hidden});
 let vaultTicket,restoring=false;
 const showVault=r=>[['source',t('Aktarılan','Exported')],['edit',t('Düzenlenen','Edited')]].map(([side,name])=>name+'\n'+Object.keys(fields).map(k=>t(...fields[k])+' · '+(r[side][k]||'—')).join('\n')).join('\n\n');
 function historyOptions(){
  const menu=$('savedPair');
  menu.replaceChildren(new Option(t('Şifreli arşiv seç','Choose encrypted archive'),''));
  for(const [i,id] of vault.list(profile()).sort().entries())menu.add(new Option((i+1)+' · '+id.slice(0,8)+' … '+id.slice(-6),id));
  if(menu.options.length===1)menu.options[0].textContent=t('Bu profilde arşiv yok','No archives for this profile');
 }
 let auditToken,auditView,auditSummary;
 const pageSize=25;
 function auditPause(phase,n,total){
  if(phase==='digest'&&n>8||phase==='scan'&&n>32&&n%128!==0)
   return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
  const messages={snapshot:t('Liste hazırlanıyor','Preparing list'),digest:t('Özetler karşılaştırılıyor','Comparing digests'),main:t('Ana taslak doğrulanıyor','Checking main draft'),scan:t('Kayıtlar taranıyor','Scanning records'),pair:t('Çift doğrulanıyor','Checking pair'),final:t('Değişiklikler denetleniyor','Checking changes')};
  $('auditProgress').textContent=messages[phase]+(total?' · '+n+'/'+total:'');
  return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
 }
 function busy(value){
  $('auditPair').disabled=value;
  $('auditProgress').hidden=$('auditCancel').hidden=!value;
  if(!value)$('auditProgress').textContent='';
 }
 function clearView(){
  auditView=null;
  $('auditNav').hidden=true;$('auditRange').textContent='';
 }
 function showRows(offset){
  if(!auditView||!auditToken)return;
  const {rows,names}=auditView;
  const first=Math.max(0,Math.min(offset,Math.floor(Math.max(rows.length-1,0)/pageSize)*pageSize));
  auditView.first=first;
  $('auditNav').hidden=rows.length<=pageSize;
  $('auditRange').textContent=(first+1)+'–'+Math.min(first+pageSize,rows.length)+' / '+rows.length;
  $('auditPrev').disabled=first===0;
  $('auditMore').disabled=first+pageSize>=rows.length;
  // One page of immutable status text, scoped to this audit and language.
  // The display stays empty until the next check has succeeded.
  if(auditSummary.first!==first){
   auditSummary.first=first;
   auditSummary.page=rows.slice(first,first+pageSize).map(r=>'#'+r.index+' '+(r.id||t('Geçersiz kimlik','Invalid ID'))+' · '+names[r.status]+(r.resume?t(' · Yarım aktarım eşleşti. Geri yüklemede bu kimliği seçin.',' · Interrupted transfer matches. Choose this ID for restore.'):'')+(r.duplicateOf?t(' · Mükerrer #',' · Duplicate #')+r.duplicateOf:'')).join('\n');
  }
  $('merged').textContent=auditSummary.page;
 }
 $('auditPrev').onclick=()=>{if(auditView)showRows(auditView.first-pageSize)};
 $('auditMore').onclick=()=>{if(auditView)showRows(auditView.first+pageSize)};
 $('auditCancel').onclick=e=>{
  if(!e.isTrusted||$('auditCancel').hidden)return;
  stopDisk();$('dm').textContent=t('Denetim iptal edildi.','Check cancelled.');
  $('auditPair').focus({preventScroll:true});
 };
 $('auditPair').onclick=$('auditNext').onclick=$('auditRetry').onclick=async e=>{
  if(!e.isTrusted)return;
  const args=[profile(),$('dp').value,$('peer').value,$('thirdPw').value];
  const action=e.currentTarget===$('auditPair')?'start':e.currentTarget===$('auditNext')?'next':'retry';
  const request={action,token:auditToken,index:Number($('auditChoice').value)};
  if(action==='start')stopDisk();
  else{
   if(!auditToken)return;
   clearTimeout(diskTimer);diskRevision++;auditToken=null;
   $('auditNext').hidden=$('auditChoice').hidden=$('auditRetry').hidden=true;
   $('dp').value=$('peer').value=$('thirdPw').value=$('merged').textContent='';
  }
  const rev=diskRevision,deadline=performance.now()+60000;
  const expire=()=>{
   if(rev!==diskRevision)return;
   stopDisk();
   $('dm').textContent=t('Denetim süresi doldu. Parolaları yeniden girip başlatın.','Check expired. Enter passwords again to restart.');
  };
  diskTimer=setTimeout(expire,60000);
  clearView();busy(true);
  $('dm').textContent=t('Arşivler denetleniyor…','Checking archives…');
  try{
   await auditPause('snapshot',0,0);
   if(rev!==diskRevision)return;
   if(performance.now()>=deadline)return expire();
   const {rows,token,cursor,total}=await vault.audit(...args,request);
   if(performance.now()>=deadline)return expire();
   if(rev!==diskRevision)return;
   auditToken=token;
   $('auditNext').hidden=cursor>=total;
   const choice=$('auditChoice');
   // Frozen rows are shared only when the displayed totals and options match.
   if(auditSummary?.rows!==rows||auditSummary.language!==t('tr','en')){
   choice.replaceChildren();
   const counts={pending:0,ok:0,broken:0,missing:0,unverified:0};
   let copies=0;
   const options=document.createDocumentFragment();
   for(const row of rows){
    counts[row.status]++;
    if(row.duplicateOf)copies++;
    if(row.status==='unverified')options.append(new Option('#'+row.index+' · '+row.id,String(row.index)));
   }
   choice.append(options);
   choice.hidden=$('auditRetry').hidden=!choice.length;
   const names={pending:t('Bekliyor','Pending'),ok:t('Sağlam','Verified'),broken:t('Bozuk','Broken'),missing:t('Eksik','Incomplete'),unverified:t('Doğrulanamadı · parola veya içerik','Unverified · password or data')};
   const summary=Object.entries(names).map(([key,label])=>label+' '+counts[key]);
   summary.push(t('Mükerrer','Duplicates')+' '+copies);
    auditSummary={rows,names,summary,language:t('tr','en')};
   }
   choice.hidden=$('auditRetry').hidden=!choice.length;
   const {names,summary}=auditSummary;
   $('dm').textContent=t('Salt okunur','Read only')+' · '+cursor+'/'+total+' | '+summary.join(' · ');
   auditView={rows,names};
   showRows(Math.floor((Math.max(1,action==='retry'?request.index:cursor)-1)/pageSize)*pageSize);
   busy(false);
  }catch{if(performance.now()>=deadline)return expire();if(rev===diskRevision){stopDisk();$('dm').textContent=t('Denetim tamamlanamadı. İzni ve ana parolayı kontrol edip yeniden deneyin.','Check incomplete. Verify permission and main password and retry.')}}
 };
 $('restorePair').onclick=$('pairList').onclick=e=>{if(e.isTrusted){stopDisk();restoring=e.currentTarget===$('restorePair');historyOptions();
  $('dm').textContent=restoring?t('Geri yükleme · Üç parolayı girip arşivi seçin.','Restore · Enter three passwords and choose an archive.'):t('Salt okunur · Üç parolayı girip arşivi seçin.','Read only · Enter three passwords and choose an archive.');$('savedPair').hidden=false}};
 $('savedPair').onchange=$('archivePair').onclick=async e=>{
  if(!e.isTrusted)return;
  const id=e.currentTarget===$('savedPair')?$('savedPair').value:null;
  const restore=restoring&&!!id;
  const args=[profile(),$('dp').value,$('peer').value,$('thirdPw').value,id];
  stopDisk();if(id==='')return;
  const rev=diskRevision;diskTimer=setTimeout(stopDisk,60000);
  try{
   const r=await (restore?vault.restore:vault.preview)(...args);
   if(rev!==diskRevision)return;
   $('merged').textContent=(restore?(r.resume?t('Yarım aktarım · yalnız eksik kaynak tamamlanacak.','Resume · only the missing source will be written.'):t('Çift boş köprüye geri yüklenecek. Arşiv korunur.','Restore pair to empty bridge. Archive stays intact.')):id?t('Salt okunur','Read only'):t('Arşivi doğruladıktan sonra yalnız köprüdeki iki alan boşaltılacak.','Only the two bridge slots will be cleared after archive verification.'))+'\n'+r.id+'\n'+showVault(r);
   if(!id||restore){vaultTicket=r;
    $('vaultOK').textContent=restore?t('Onayla ve köprüye geri yükle','Confirm bridge restore'):t('Onayla · arşivle, doğrula ve köprüyü boşalt','Confirm · archive, verify and clear bridge');$('vaultOK').hidden=false}
  }catch(err){if(rev===diskRevision){stopDisk();$('dm').textContent=err.message==='occupied'?t('Köprü dolu. Önce mevcut çifti arşivleyin.','Bridge occupied. Archive the existing pair first.'):t('Doğrulanamadı. Eşleşen çift, izin ve üç geçerli parola gerekir.','Unverified. Check matching pair, permission and all three passwords.')}}
 };
 $('vaultOK').onclick=async e=>{
  if(!e.isTrusted||!vaultTicket)return;
  const rev=diskRevision,r=vaultTicket;vaultTicket=null;$('vaultOK').hidden=true;
  try{
   await vault.confirm(r,true);
   if(rev===diskRevision){stopDisk();$('dm').textContent=r.restore?t('Köprü geri yüklendi. Arşiv korundu.','Bridge restored. Archive retained.'):t('Arşiv doğrulandı. Ayrı alana tekrar aktarabilirsiniz.','Archive verified. Bridge ready for reuse.')}
  }catch{if(rev===diskRevision){stopDisk();$('dm').textContent=t('İşlem tamamlanamadı. Depolamayı kontrol edip aynı parolalarla yeniden önizleyin.','Incomplete. Check storage and preview again with the same passwords.')}}
 };

 let pair,result;
 const fields={task:['Görev','Task'],note:['Not','Note'],rem:['Hatırlatıcı','Reminder'],at:['Tarih','Date'],text:['Konuşma','Conversation']};
 function failed(id){
  if(id===diskRevision){stopDisk();$('dm').textContent=t('Birleştirme durdu. İzinleri, parolaları ve iki kaydı denetle.','Merge stopped. Check permission, passwords and both drafts.')}
 }
 $('undoMerge').onclick=async e=>{
  if(!e.isTrusted)return;
  const pw=$('dp').value;stopDisk();const id=diskRevision;
  diskTimer=setTimeout(stopDisk,60000);
  try{
   const r=await merge.undo(profile(),pw);
   if(id!==diskRevision)return;
   result=r;$('merged').textContent=t('Bir adım geri · sonraki düzenlemeler korunur','Undo one step · later edits retained')+'\n'+Object.keys(fields).map(k=>t(...fields[k])+' · '+r[k]).join('\n');
   $('mergeConfirm').hidden=false;
  }catch{failed(id)}
 };
 let returning=false;
 $('readLinked').onclick=$('returnCopy').onclick=$('compare').onclick=async e=>{
  if(!e.isTrusted)return;
  const pw=$('dp').value,peer=$('peer').value,third=$('thirdPw').value;stopDisk();const id=diskRevision;
  diskTimer=setTimeout(stopDisk,60000);
  try{
   const linked=e.currentTarget.id==='readLinked';returning=linked||e.currentTarget.id==='returnCopy';
   const data=await (linked?merge.readLinked:returning?merge.returnCopy:merge.compare)(profile(),pw,peer,third);
   if(id!==diskRevision)return;
   pair=data;
   if(returning)$('match').textContent=linked?t('Aktarım kimlikleri eşleşti.','Transfer IDs match.'):t('Eski biçim. Eşleşme doğrulanamadı. Kaynakları elle kontrol edin.','Legacy format. Match unverified. Check sources manually.');
   for(const [k,label] of Object.entries(fields)){
    const line=document.createElement('div');
    line.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0';
    const title=document.createElement('strong');title.textContent=t(...label);
    if(returning){
     const old=data.third[k],live=data.main[k],edit=data.copy[k];
     title.textContent+=' · '+(live===edit?t('Aynı','Same'):old===live?t('Eski panelde değişti','Legacy edit'):old===edit?t('Ana değişti','Main edit'):t('Çakışma','Conflict'));
    }
    const sel=document.createElement('select');sel.id='pick'+k;sel.setAttribute('aria-label',title.textContent);
    sel.add(new Option(t('Seç','Choose'),''));
    line.append(title,sel);
    if(data.third)line.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';if(data.third)title.style.gridColumn='span 2';for(const side of Object.keys(data)){
     const name=returning&&side==='third'?t('Aktarılan','Exported'):returning&&side==='copy'?t('Düzenlenen','Edited'):side==='main'?t('Ana','Main'):side==='copy'?t('Kopya','Copy'):t('Üçüncü','Third');
     if(!returning||side!=='third')sel.add(new Option(name,side));
     const span=document.createElement('span');span.textContent=name+' · '+(data[side][k]||'—');line.append(span);
    }
    sel.onchange=()=>{result=null;$('merged').textContent='';$('mergeConfirm').hidden=true;$('mergePreview').disabled=Object.keys(fields).some(n=>!$('pick'+n).value)};
    $('choices').append(line);
   }
   $('mergePreview').hidden=false;$('mergePreview').disabled=true;
   }catch(err){failed(id);if(err.message==='mismatch')$('match').textContent=t('Aktarım kimlikleri uyuşmuyor. İşlem durdu.','Transfer IDs do not match. Stopped.')}
 };
 $('mergePreview').onclick=async e=>{
  if(!e.isTrusted||!pair)return;
  const id=diskRevision;
  $('choices').inert=true;$('mergePreview').hidden=true;
  try{
   const r=await merge.preview(pair,Object.fromEntries(Object.keys(fields).map(k=>[k,$('pick'+k).value])));
   if(id!==diskRevision)return;
   if(merge.drops(r))$('loss').hidden=false;
   result=r;$('merged').textContent=(returning?t('İki geri alma noktası korunur. Seçilen değişiklikler ana taslağa kaydedilir.','Both undo points retained. Selected edits update the main draft.')+'\n':'')+Object.keys(fields).map(k=>t(...fields[k])+' · '+(r[k]||'—')).join('\n');
   $('mergeConfirm').hidden=false;
  }catch{failed(id)}
 };
 let copying=false;
 $('sendLinked').onclick=$('legacyCopy').onclick=async e=>{
  if(!e.isTrusted)return;
  const pw=$('dp').value,target=$('thirdPw').value;stopDisk();const id=diskRevision;
  diskTimer=setTimeout(stopDisk,60000);
  try{
   const linked=e.currentTarget.id==='sendLinked';
   const r=await (linked?merge.sendLinked:merge.transfer)(profile(),pw,target);
   if(id!==diskRevision)return;
   copying=true;result=r;
   $('merged').textContent=(linked?t('Ayrı aktarım alanı · ','Separate transfer area · '):'')+t('rc.282 · Üçüncü taslağa geçmişsiz kopya. Ana kayıt korunur.','rc.282 · Copy without history to Third draft. Main stays unchanged.')+'\n'+Object.keys(fields).map(k=>t(...fields[k])+' · '+r[k]).join('\n');
   $('mergeConfirm').textContent=t('Kopyayı onayla','Confirm copy');$('mergeConfirm').hidden=false;
  }catch{if(id===diskRevision){stopDisk();$('dm').textContent=t('Boş üçüncü alan, ana parola ve farklı üçüncü parola gerekir. Boyutu ve izni kontrol et.','Check empty third slot, main password, distinct third password, size and permission.')}}
 };
 $('mergeConfirm').onclick=async e=>{
  if(!e.isTrusted||!result)return;
  const id=diskRevision;$('mergeConfirm').hidden=true;
  try{const copied=copying;await merge.confirm(result,true,$('lossOK').checked);if(id===diskRevision){stopDisk();$('dm').textContent=copied?t('Üçüncü taslak hazır','Third draft ready'):t('Ana taslak güncellendi. Boş forma yeniden aç.','Main draft updated. Reload into an empty form.')}}catch{failed(id)}
 };

 let diskTicket,diskTimer,diskRevision=0;
 function stopDisk(){
  busy(false);clearView();auditToken=null;auditSummary=null;$('auditNext').hidden=$('auditChoice').hidden=$('auditRetry').hidden=true;$('auditChoice').replaceChildren();
  vault.cancel();vaultTicket=null;restoring=false;$('vaultOK').hidden=$('savedPair').hidden=true;$('savedPair').replaceChildren();
  $('match').textContent='';returning=false;copying=false;$('loss').hidden=true;$('lossOK').checked=false;$('mergeConfirm').textContent=t('Onayla ve yalnız ana taslağı değiştir','Confirm and replace main draft only');
  merge.cancel();pair=result=null;$('choices').replaceChildren();$('choices').inert=false;$('thirdPw').value=$('peer').value=$('merged').textContent='';$('mergePreview').hidden=$('mergeConfirm').hidden=true;
  diskRevision++;disk.cancel();clearTimeout(diskTimer);diskTicket=null;
  $('dp').value='';$('dc').hidden=true;$('dm').textContent='';
 }
 function diskLabels(){
  $('auditCancel').textContent=t('Denetimi iptal et','Cancel check');
  $('auditPrev').textContent=t('Önceki sayfa','Previous page');
  $('auditMore').textContent=t('Sonraki sayfa','Next page');
  $('restorePair').textContent=t('Arşivden geri yükle · önizle','Restore from archive · preview');
  $('archivePair').textContent=t('Köprü çiftini arşivle · önizle','Archive bridge pair · preview');
  $('auditPair').textContent=t('Üç parolayı gir · ilk 5 kaydı denetle','Enter three passwords · check first 5');
  $('auditNext').textContent=t('Parolaları gir · sonraki 5','Enter passwords · next 5');
  $('auditChoice').setAttribute('aria-label',t('Doğrulanamayan arşiv','Unverified archive'));
  $('auditRetry').textContent=t('Parolaları gir · seçileni tekrar denetle','Enter passwords · retry selected');
  $('pairList').textContent=t('Arşivleri listele','List archives');
  $('savedPair').setAttribute('aria-label',t('Şifreli arşiv','Encrypted archive'));
  $('vaultOK').textContent=t('Onayla · arşivle, doğrula ve köprüyü boşalt','Confirm · archive, verify and clear bridge');
  $('sendLinked').textContent=t('Ayrı alana aktar · rc.282 Köprü','Send separately · rc.282 Bridge');
  $('readLinked').textContent=t('Köprü dönüşünü doğrula','Verify bridge return');
  $('returnCopy').textContent=t('rc.282 dönüşü · ana, düzenlenen ve aktarılanı karşılaştır','rc.282 return · compare main, edited and exported');
  $('legacyCopy').textContent=t('rc.282 için üçüncü alana kopyala · önizle','Preview copy to third slot for rc.282');
  $('lossText').textContent=t('Geçmiş dolu. En eski geri alma noktasının silinmesini kabul ediyorum.','History full. I accept deletion of the oldest undo point.');
  $('thirdPw').placeholder=t('Üçüncü parola (isteğe bağlı)','Third password (optional)');
  $('undoMerge').textContent=t('Son iki birleştirme · bir adım geri almayı önizle','Last two merges · preview one undo');
  $('destination').options[2].textContent=t('Üçüncü taslak','Third draft');
  $('peer').placeholder=t('Çakışma kopyası parolası','Conflict copy password');
  $('compare').textContent=t('Ana taslak ve kopyayı karşılaştır','Compare main and copy');
  $('mergePreview').textContent=t('Birleştirmeyi önizle','Preview merge');
  $('mergeConfirm').textContent=t('Onayla ve yalnız ana taslağı değiştir','Confirm and replace main draft only');
  $('destination').options[0].textContent=t('Ana taslak','Main draft');
  $('destination').options[1].textContent=t('Çakışma kopyası','Conflict copy');
  $('ds').textContent=t('Şifreli taslak · bu tarayıcı','Encrypted draft · this browser');
  $('dh').textContent=t('Hafızayı aç. Profil başına bir ana taslak ve iki ek taslak. Ayrı parola kullan (12–128 karakter). Kayıtlı taslağı boş forma getir.','Allow memory. One main draft and two extra slots per profile. Use a separate password (12–128 characters). Restore to an empty form.');
  $('dp').placeholder=t('Taslak parolası','Draft password');
  for(const [id,tr,eng] of [['save','Sakla','Save'],['load','Aç','Load'],['delete','Sil','Delete'],['dc','Onayla','Confirm'],['dx','İptal','Cancel']])$(id.length===2?id:'d'+id).textContent=t(tr,eng);
 }
 function form(){
  return Object.fromEntries(JarvisDrafts.fields.map(k=>[k,doc().getElementById(k).value]));
 }
 function emptyForm(){
  const d=doc(),r=d.getElementById('records');
  return !d.getElementById('task').disabled&&(!r||r.value==='-1')&&!Object.values(form()).some(Boolean)&&
   (localStorage.getItem(V.key(profile()))===null||r?.options.length>1);
 }
 for(const action of ['save','load','delete'])$('d'+action).onclick=async e=>{
  if(!e.isTrusted)return;
  const pw=$('dp').value;stopDisk();const id=diskRevision;
  try{
   if(action==='load'&&!emptyForm())throw Error();
   const ticket=await disk.preview(profile(),action,pw,action==='save'?form():null,$('destination').value==='third'?'third':$('destination').value==='copy');
   if(id!==diskRevision)return;
   diskTicket=ticket;$('dc').hidden=false;
   $('dm').textContent=(ticket.profile==='work'?t('İş','Work'):t('Kişisel','Personal'))+' · '+(ticket.replace?t('Önceki taslak değiştirilecek','Replace previous draft'):$( 'd'+action).textContent);
   if(ticket.branch==='third')$('dm').textContent+=' · '+$('destination').options[2].textContent;
   else if(ticket.branch){
    const why={changed:t('Taslak değişti','Draft changed'),deleted:t('Taslak silindi','Draft deleted'),live:t('Liste değişti','List changed'),unloaded:t('Ana taslak açılmadı','Main draft not loaded')};
    $('dm').textContent+=' · '+(why[ticket.reason]||'')+t(' · Yalnız çakışma kopyası. Ana taslak korunur.',' · Conflict copy only. Main draft stays unchanged.');
   }else $('dm').textContent+=t(' · Ana taslak',' · Main draft');
   diskTimer=setTimeout(stopDisk,60000);
  }catch(err){if(id===diskRevision)$('dm').textContent=err.message==='occupied'?t('Kopya dolu. Düzenlemen formda kaldı. Üçüncü taslak boşsa onu seç.','Copy occupied. Your edits remain in the form. Choose Third draft if available.'):err.message==='stale-delete'?t('Eski kopyadan silme engellendi. Ana taslağı yeniden aç.','Stale deletion blocked. Reload the main draft.'):t('İşlem durdu. İzni, parolayı, taslağı ve formu denetle.','Stopped. Check permission, password, draft and form.')}
 };
 $('dc').onclick=async e=>{
  if(!e.isTrusted||!diskTicket)return;
  const id=diskRevision,ticket=diskTicket;diskTicket=null;$('dc').hidden=true;
  try{
   const row=await disk.confirm(ticket,true);
   if(id!==diskRevision)return;
   if(row){
    if(!emptyForm())throw Error();
    for(const [k,v] of Object.entries(row))doc().getElementById(k).value=v;
    drafts.capture(profile(),row,localStorage.getItem(V.key(profile()))!==null);
    owners.set(drafts.review(profile()),live.draftSession);refreshDraft();
   }
   stopDisk();$('dm').textContent=t('Tamamlandı','Done');
  }catch{if(id===diskRevision){stopDisk();$('dm').textContent=t('İşlem doğrulanamadı. Yeniden denetle.','Unverified. Recheck.')}} 
 };
 $('destination').onchange=stopDisk;
 $('dx').onclick=stopDisk;$('dp').oninput=()=>{if(diskTicket)stopDisk()};
 $('disk').ontoggle=()=>{if(!$('disk').open)stopDisk()};

 function labels(){
  diskLabels();
  refreshDraft();
  if(archive)inventory();
  if(live?.dataset.locked){
   live.textContent=t('Panel durduruldu. Dolu profillerin parolalarıyla tekrar denetle veya rc.300 geçişini önizle.','Panel paused. Recheck each populated profile with its password or preview switching to rc.300.');
  }
  document.documentElement.lang=en?'en':'tr';
  for(const [id,a,b] of [
   ['language','EN','TR'],['caption','Güncelleme ve eski sürüme dönüş','Update and rollback'],
   ['help','Önce açık taslağı kaydet. Dolu profillerin liste parolalarını gir. Yalnızca deneme verisi kullan.','Save your draft first. Enter the list password for each nonempty profile. Use sample data only.'],
   ['targetText','Hedef sürüm','Target release'],['personalText','Kişisel','Personal'],['workText','İş','Work'],
   ['info','Geçiş, son şifreli geçiş yedeğinin yerini alır. Kaydedilmiş C03 listeleri ve uyarı bilgileri yerinde kalır.','Switching replaces the previous encrypted transition backup. Saved C03 lists and alert receipts stay in place.'],
   ['review','Uyumluluğu kontrol et','Check compatibility'],['apply','Yedekle ve geç','Back up and switch'],['cancel','İptal','Cancel']
  ])$(id).textContent=t(a,b);
  $('current').textContent=(live?.dataset.locked?t('Kilitli panel','Locked panel'):t('Etkin panel','Active panel'))+' · rc.'+(live?.dataset.version||'—');
  for(const [p,id] of [['personal','pLabel'],['work','wLabel']])$(id).hidden=localStorage.getItem(V.key(p))===null;
 }
 function reset(){
  stopDisk();
  clearRecovery();serial++;manager?.cancel();plan=null;clearTimeout(timer);candidate?.remove();candidate=null;
  $('personal').value=$('work').value='';$('apply').hidden=true;$('review').disabled=false;
  if(live)live.inert=false;
 }
 function valid(f,n){
  try{return !!(f?.isConnected&&f.contentWindow.JarvisTransfer&&f.contentDocument.querySelector('footer').textContent.includes('rc.'+n)&&
    f.contentDocument.getElementById('access').textContent&&f.contentWindow.localStorage.getItem(V.slot)===localStorage.getItem(V.slot))}catch{return false}
 }
 async function load(n){
  const f=document.createElement('iframe');f.hidden=true;f.dataset.version=n;f.title='Jarvis Community rc.'+n;
  const parts=[];
  for(const block of releaseData.releases[n]){
   for(const index of releaseData.blocks[block])parts.push(releaseData.lines[index]);
  }
  const html=parts.join('\n');
  await new Promise((ok,fail)=>{
   const timeout=setTimeout(()=>{f.remove();fail(Error('load'))},30000);
   f.onload=()=>{clearTimeout(timeout);if(valid(f,n))ok();else{f.remove();fail(Error('load'))}};
   f.srcdoc=html;$('stage').append(f);
  });
  if(en)f.contentDocument.getElementById('lang').click();
  return f;
 }
 function pause(n){
  reset();live?.remove();live=document.createElement('p');
  live.dataset.version=n;live.dataset.locked='1';$('stage').append(live);
  $('target').replaceChildren(new Option('rc.300','300'));if(n!==300)$('target').add(new Option('rc.'+n,''+n));
  labels();report('ready','');
 }
 const protectedKey=k=>V.profiles.some(p=>k===V.key(p)||k===V.key(p)+'.seen');
 const ownReceipts=new WeakMap();
 function protect(f){
  const store=f.contentWindow.Storage.prototype,put=store.setItem;
  const snapshot=()=>JSON.stringify(V.profiles.map(p=>[localStorage.getItem(V.key(p)),localStorage.getItem(V.key(p)+'.seen')]));
  let approved=snapshot();
  const own=new Map();ownReceipts.set(f,own);
  store.setItem=function(key,value){
   if(protectedKey(key)&&key.endsWith('.seen')){
    if(!f.isConnected||approved!==snapshot()||manager.active()!==Number(f.dataset.version))throw Error('stale');
    put.call(this,key,value);own.set(key,String(value));approved=snapshot();return;
   }
   return put.call(this,key,value);
  };
 }
 function show(f){
  if(Number(f.dataset.version)<275)protect(f);
  live?.remove();live=f;f.hidden=false;watchDraft(f);
  const editor=f.contentDocument.getElementById('editor');
  if(editor){
   const guard=new MutationObserver(()=>{if(live===f&&editor.hidden)stopDisk()});
   guard.observe(editor,{attributes:true,attributeFilter:['hidden']});
   f.contentWindow.addEventListener('pagehide',()=>guard.disconnect(),{once:true});
  }
  $('target').replaceChildren();
  for(const n of [300,299,298,297,296,295,294,293,292,291,290,289,288,287,286,285,284,283,282,281,280,279,278,277,276,275,274,273,272,271,270,269])if(n!==Number(f.dataset.version))$('target').add(new Option('rc.'+n,''+n));
  const resize=()=>{if(f.isConnected)f.style.height=f.contentDocument.body.scrollHeight+16+'px'};
  const observer=new ResizeObserver(resize);observer.observe(f.contentDocument.body);resize();
  f.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  labels();
 }
 function abort(){reset();report('cancel',t('Geçiş iptal edildi.','Switch cancelled.'))}
 async function review(){
  const passwords={personal:$('personal').value,work:$('work').value};
  reset();const id=serial,n=Number($('target').value);live.inert=true;$('review').disabled=true;
  report('checking',t('Hedef panel denetleniyor…','Checking target…'));
  try{
   const f=await load(n);if(id!==serial){f.remove();return}
   candidate=f;
   const again=!!live.dataset.locked&&Number(live.dataset.version)===n;
   const ticket=await manager.preview(n,row=>V.probe(f.contentWindow,n,row,passwords[row.profile]),again);
   if(id!==serial)return;
   $('apply').textContent=again?t('Yazmadan yeniden aç','Reopen without writing'):t('Yedekle ve geç','Back up and switch');
   plan=ticket;$('apply').hidden=false;
   const names={single:t('tek kayıt','single'),list:t('liste','list'),undo:t('etkin geri alma','active undo'),empty:t('boş','empty')};
   report('review',[again?t('Yedek ve liste değişmez.','Archive and list stay unchanged.'):t('Son geçiş yedeği değiştirilecek.','Last transition backup will be replaced.'),'rc.'+ticket.from+' → rc.'+ticket.target,...ticket.items.map(r=>$(r.profile+'Text').textContent+' · '+names[r.kind]+' · '+r.count),
    t('Uyumlu. 60 saniye içinde ayrıca onayla. Oturum ve taslaklar kapanır.','Compatible. Confirm within 60 seconds. Sessions and drafts will close.')].join('\n'));
   timer=setTimeout(abort,60000);
  }catch(e){
   if(id!==serial)return;reset();
   if(e.message==='duplicate-alarm'){
    report('blocked',t('Aynı kaynaktan gelen bir uyarı bu sürümde tekrar gösterilebilir. Kayıtlar korunuyor. rc.275 veya daha yenisini seç.','This version could repeat an alert from the same source. Records are unchanged. Select rc.275 or later.'));return;
   }
   const blocked=['incompatible','schema'].includes(e.message);
   report(blocked?'blocked':'error',blocked?t('Bu sürüm kayıt biçimini koruyamıyor. Daha yeni bir sürüm seç.','This version cannot preserve the format. Select a newer release.'):t('Geçiş durdu. Parolayı, kayıtları ve hedefi kontrol et.','Switch stopped. Check passwords, data and target.'));
  }finally{passwords.personal=passwords.work=''}
 }
 async function apply(){
  if(!plan||!candidate)return;
  const id=serial,f=candidate,ticket=plan;plan=null;$('apply').hidden=true;
  try{
   await manager.commit(ticket,true,n=>valid(f,n));
   if(id!==serial){if(drafts.dirty())resume();else location.reload();return}
   candidate=null;show(f);reset();report('done',t('Geçiş tamamlandı. Profilini yeniden aç.','Switch complete. Reopen your profile.'));
  }catch{if(id===serial){reset();report('error',t('Geçiş doğrulanamadı. Tekrarlamadan önce sayfayı yeniden aç.','Switch unverified. Reload before retrying.'))}}
 }
 $('cancel').onclick=abort;
 $('review').onclick=e=>{if(live&&e.isTrusted&&!document.hidden)review()};
 $('apply').onclick=e=>{if(e.isTrusted&&!document.hidden)apply()};
 $('language').onclick=()=>{reset();en=!en;labels();report('','')};
 $('target').onchange=()=>{reset();report('','')};
 for(const k of V.profiles)$(k).oninput=()=>{if(plan||candidate)abort()};
 $('switch').ontoggle=()=>{if(!$('switch').open)reset();else labels()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')abort()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()});
 window.addEventListener('pagehide',()=>reset());
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
 window.addEventListener('storage',e=>{
  stopDisk();
  const n=Number(live?.dataset.version);
  if(n<275&&protectedKey(e.key)){
   const own=ownReceipts.get(live);if(own?.get(e.key)===e.newValue&&e.newValue!==null){own.delete(e.key);return}
   pause(n);return;
  }
  if(e.key===V.slot||e.key===null){reset();if(e.key===V.slot&&Number(live?.dataset.version)===manager.active()){inventory();return}if(drafts.dirty())resume();else location.reload();return}
  if(candidate)abort();if(attempt||ticket)clearRecovery();labels();
 });
 let archive,ticket=null,attempt=false,revision=0,expiry,pass='',livePass='';
 const msg=(code,text)=>{$('message').dataset.code=code;$('message').textContent=text};
 function clearRecovery(){
  revision++;archive?.cancel();ticket=null;attempt=false;clearTimeout(expiry);
  pass=livePass=$('archivePass').value=$('currentPass').value='';
  $('actions').hidden=true;$('rows').replaceChildren();msg('idle','');
  $('clean').disabled=$('recover').disabled=$('erase').disabled=false;
  if(live&&!candidate)live.inert=false;
 }
 function inventory(){
  for(const [id,tr,eng] of [
   ['archiveLabel','Geçiş yedeğini yönet','Manage transition backup'],['pickLabel','Yedek profili','Backup profile'],
   ['passwordLabel','Profilin yedek tarihindeki parolası','Profile password at backup'],
   ['currentLabel','Güncel parola · değiştiyse','Current password · if changed'],
   ['clean','Hasarı denetle ve temizlemeyi önizle','Check damage and preview cleanup'],
   ['recover','Kurtarmayı önizle','Preview recovery'],['erase','Yedek silmeyi önizle','Preview backup deletion'],
   ['abortRecovery','İptal','Cancel'],['policy','Temizleme için güncel profil parolanı gir. Yalnızca doğrulanmış hasar temizlenebilir. Önce taslaklarını kaydet.','For cleanup enter the current profile password. Only confirmed damage can be cleared. Save drafts first.']
  ])$(id).textContent=t(tr,eng);
  $('profileTools').hidden=true;
  try{
   const data=JarvisRecovery.metadata(localStorage.getItem(V.slot));
   if(!data){$('inventory').textContent=t('Henüz geçiş yedeği yok.','No transition backup yet.');return}
   const names={personal:t('Kişisel','Personal'),work:t('İş','Work')};
   const kinds={empty:t('Yedek yok','No backup'),undo:t('Geri alma noktası','Undo point'),single:t('Tek kayıt','Single record'),list:t('Liste','List')};
   const values=data.profiles.filter(r=>r.kind!=='empty'),last=$('pick').value;
   $('pick').replaceChildren(...values.map(r=>new Option(names[r.profile],r.profile)));
   if(values.some(r=>r.profile===last))$('pick').value=last;
   $('profileTools').hidden=!values.length;
   $('inventory').textContent=['rc.'+data.from+' → rc.'+data.to,...data.profiles.map(r=>names[r.profile]+' · '+(r.damaged?t('Hasarlı','Damaged'):kinds[r.kind])+(r.kind==='empty'?'':r.compatible?t(' · Biçim uyumlu',' · Format supported'):t(' · Uyumsuz',' · Incompatible')))].join('\n');
  }catch{$('inventory').textContent=t('Yedek bilgisi bozuk. İşlem durduruldu.','Invalid backup metadata. Actions blocked.')}
 }
 const describe=r=>[r.task,r.note,r.reminder,r.at?new Date(r.at).toLocaleString(t('tr-TR','en-GB')):''].filter(Boolean).join(' · ');
 function showReview(r){
  const erase=r.kind!=='recover',name=$('pick').selectedOptions[0].textContent;
  const title=t('Kaynak · ','Source · ')+name+' rc.'+r.from+(erase?'':t(' → Hedef · ',' → Destination · ')+name+' rc.'+r.to);
  if(r.kind==='clean'){
   $('actions').hidden=false;$('confirmRecovery').disabled=false;$('confirmRecovery').classList.add('danger');
   $('confirmRecovery').textContent=t('Yalnız hasarlı yedeği kalıcı sil','Permanently remove only damaged backup');
   msg('clean',title+' · '+(r.reason==='format'?t('Bozuk biçim','Broken format'):t('Bütünlük değeri eşleşmiyor','Checksum mismatch'))+
    t('. Bu geçiş yedeği geri alınamaz. Güncel liste ve diğer profil korunur.','. Removal cannot be undone. Current list and other profile are preserved.'));
   return;
  }
  $('actions').hidden=false;$('confirmRecovery').classList.toggle('danger',erase);
  $('confirmRecovery').textContent=erase?t('Yalnız bu yedeği sil','Delete only this backup'):t('Seçilenleri kurtar','Recover selected');
  $('confirmRecovery').disabled=!erase;
  if(erase){
   msg('erase',title+' · '+r.changes.length+t(' kayıt. Bu profilin geçiş yedeği kalıcı olarak kaldırılacak. Canlı liste ve diğer profil korunur.',' items. This profile’s transition backup will be removed permanently. Current list and other profile stay intact.'));
   return;
  }
  const labels={retained:t('Kurtarılan kopya düzenlendi · korunur','Recovered copy edited · retained'),same:t('Aynı · atlanır','Identical · skipped'),conflict:t('Çakışma · güncel kayıt kalır, seçersen ayrı kopya eklenir','Conflict · keep current, add a copy if selected'),missing:t('Listede yok · silinmiş olabilir, seçersen geri gelir','Missing · possibly deleted, restore only if selected')};
  msg('recover',title+' · '+r.liveCount+t(' güncel kayıt korunur. Yalnız seçtiklerin eklenir. Silinmiş kayıtları dikkatle incele.',' current items retained. Only selected rows will be added. Check prior deletions carefully.')+
   (r.liveUndo?t(' Etkin geri alma noktası korunur.',' Current undo point retained.'):r.savedUndo&&!r.liveCount?t(' Geri alma noktası için tümünü seç.',' Select all for the undo point.'):''));
  for(const c of r.changes){
   const label=document.createElement('label'),box=document.createElement('input'),text=document.createElement('span');
   box.type='checkbox';box.value=String(c.i);box.disabled=['same','retained'].includes(c.type);
   box.onchange=()=>{$('confirmRecovery').disabled=!$('rows').querySelector(':checked')};
   text.textContent=[labels[c.type],c.local?t('Güncel · ','Current · ')+describe(c.local):'',t('Yedek · ','Backup · ')+describe(c.data),
    c.data.at?(c.fired?t('Yedekte gösterilmiş','Delivered in backup'):t('Yedekte bekliyor','Pending in backup')):''].filter(Boolean).join('\n');
   label.append(box,text);$('rows').append(label);
  }
 }
 async function prepare(kind){
  if(attempt||!live)return;
  const p=$('archivePass').value,c=$('currentPass').value||p,profile=$('pick').value;
  reset();pass=p;livePass=c;const id=revision;
  attempt=true;live.inert=true;$('clean').disabled=$('recover').disabled=$('erase').disabled=true;
  msg('busy',t('Profil doğrulanıyor…','Checking profile…'));
  try{
   const r=await archive.preview(profile,p,kind,c);if(id!==revision)return;
   ticket=r;showReview(r);expiry=setTimeout(clearRecovery,60000);
  }catch{if(id===revision){clearRecovery();msg('error',kind==='clean'?t('Hasar kanıtlanamadı veya güncel profil açılamadı. Silme engellendi.','Damage unconfirmed or current profile locked. Removal blocked.'):t('Parolayı ve yedek bütünlüğünü kontrol et.','Check passwords and backup integrity.'))}}
 }
 $('confirmRecovery').onclick=async e=>{
  if(!e.isTrusted||!ticket||document.hidden)return;
  const id=revision,r=ticket;ticket=null;$('confirmRecovery').disabled=true;
  msg('busy',t('İşlem doğrulanıyor…','Verifying changes…'));
  const picks=Array.from($('rows').querySelectorAll(':checked'),box=>Number(box.value));
  try{
   await archive.confirm(r,true,picks,pass,livePass);if(id!==revision)return;
   clearRecovery();inventory();
   msg('done',r.kind!=='recover'?t('Seçili yedek silindi.','Selected backup deleted.'):t('Kurtarıldı. Panelde listeyi yeniden aç.','Recovered. Reopen the list in the panel.'));
  }catch(err){if(id===revision){clearRecovery();msg('error',err.message==='incompatible'?t('Etkin sürüm bu biçimi koruyamıyor.','Active version cannot preserve this format.'):t('İşlem doğrulanamadı. Tekrar denemeden önce listeyi kontrol et.','Unverified. Check the list before retrying.'))}}
 };
 $('recover').onclick=e=>{if(e.isTrusted)prepare('recover')};
 $('clean').onclick=e=>{if(e.isTrusted)prepare('clean')};
 $('erase').onclick=e=>{if(e.isTrusted)prepare('erase')};
 $('abortRecovery').onclick=clearRecovery;$('pick').onchange=clearRecovery;
 for(const id of ['archivePass','currentPass'])$(id).oninput=()=>{if(attempt)clearRecovery()};
 $('archiveManager').ontoggle=()=>{clearRecovery();if($('archiveManager').open){reset();inventory()}};

 async function init(){
  archive=JarvisRecovery.create({local:localStorage,locks:navigator.locks,crypto,fresh:()=>!document.hidden});
  manager=V.create({latest:300,local:localStorage,locks:navigator.locks,fresh:()=>!document.hidden});
  const n=manager.active();
  if(n<275&&V.profiles.some(p=>localStorage.getItem(V.key(p))!==null)){pause(n);return}
  try{
   const frame=await load(n);
   if(n!==manager.active()){frame.remove();if(drafts.dirty())resume();else location.reload();return}
   if(n<275&&V.profiles.some(p=>localStorage.getItem(V.key(p))!==null)){frame.remove();pause(n);return}
   show(frame);report('ready','')
  }
  catch{if(n!==300){show(await load(300));report('fallback',t('Seçili sürüm açılamadı. Kurtarma paneli açıldı.','Selected version failed. Recovery panel opened.'))}else throw Error('load')}
 }
 init().catch(()=>report('error','Panel açılamadı · Panel unavailable'));
})();

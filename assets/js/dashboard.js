(() => {
 document.addEventListener('DOMContentLoaded',async()=>{
  const client=window.kutuphanemClient;const {data:{session},error:sessionError}=await client.auth.getSession();if(sessionError||!session){location.replace('giris.html');return;}
  const user=session.user,meta=user.user_metadata||{};const profileResult=await client.from('profiles').select('first_name,last_name,username').eq('id',user.id).maybeSingle();const profile=profileResult.data||{};
  const name=[profile.first_name||meta.first_name,profile.last_name||meta.last_name].filter(Boolean).join(' ').trim();document.getElementById('welcome').textContent='Hoş geldin'+(name?', '+name:'')+'.';document.getElementById('email').textContent=user.email||'';
  const [booksResult,historyResult]=await Promise.all([client.from('library_books').select('id',{count:'exact',head:true}).eq('owner_id',user.id),client.from('reading_history').select('id',{count:'exact',head:true}).eq('owner_id',user.id)]);
  document.getElementById('books').textContent=booksResult.error?'—':(booksResult.count??0).toLocaleString('tr-TR');document.getElementById('history').textContent=historyResult.error?'—':(historyResult.count??0).toLocaleString('tr-TR');
  const errors=[profileResult.error,booksResult.error,historyResult.error].filter(Boolean);document.getElementById('status').textContent=errors.length?'Oturum açıldı. Bazı kişisel veriler okunamadı; tablo izinlerini birlikte inceleyeceğiz.':'Oturum ve kişisel veri erişimi başarıyla doğrulandı.';document.getElementById('status').className=errors.length?'error':'muted';
  document.getElementById('signOut').addEventListener('click',async()=>{await client.auth.signOut();location.replace('giris.html');});client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')location.replace('giris.html');});
 });
})();
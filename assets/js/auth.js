(() => {
 const $=id=>document.getElementById(id); let mode='login';
 const msg=(text,kind='')=>{$('message').textContent=text;$('message').className='message '+kind;};
 const setMode=next=>{mode=next;const signup=mode==='signup';$('nameFields').classList.toggle('hidden',!signup);$('loginTab').classList.toggle('active',!signup);$('signupTab').classList.toggle('active',signup);$('formTitle').textContent=signup?'Başlamak için aramıza katıl.':'Tekrar hoş geldin.';$('submitButton').textContent=signup?'Hesap oluştur':'Giriş yap';$('password').autocomplete=signup?'new-password':'current-password';msg('');};
 document.addEventListener('DOMContentLoaded',async()=>{
  $('loginTab').addEventListener('click',()=>setMode('login'));$('signupTab').addEventListener('click',()=>setMode('signup'));
  try{const {data:{session}}=await window.kutuphanemClient.auth.getSession();if(session){location.replace('app.html');return;}}catch(e){msg('Oturum kontrol edilemedi. Sayfayı yenileyip tekrar dene.','error');}
  $('authForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('submitButton');button.disabled=true;msg('İşlemin gerçekleştiriliyor…');const email=$('email').value.trim(),password=$('password').value;
   try{if(mode==='signup'){const firstName=$('firstName').value.trim(),lastName=$('lastName').value.trim(),username=$('username').value.trim().toLowerCase();if(!firstName||!lastName)throw new Error('Lütfen adını ve soyadını yaz.');if(!/^[a-z0-9_]{3,30}$/.test(username))throw new Error('Kullanıcı adı 3–30 karakter olmalı; İngilizce harf, rakam ve alt çizgi kullan.');const {data,error}=await window.kutuphanemClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/app.html',data:{first_name:firstName,last_name:lastName,username}}});if(error)throw error;if(data.session)location.replace('app.html');else msg('Kayıt alındı. E-postana gönderilen doğrulama bağlantısını aç, ardından giriş yap.','ok');
   }else{const {error}=await window.kutuphanemClient.auth.signInWithPassword({email,password});if(error)throw error;location.replace('app.html');}}
   catch(error){let text=error?.message||'İşlem tamamlanamadı.';if(/invalid login credentials/i.test(text))text='E-posta veya şifre hatalı.';if(/user already registered/i.test(text))text='Bu e-posta adresiyle zaten hesap var. Giriş yapmayı dene.';msg(text,'error');}finally{button.disabled=false;}
  });
  $('googleButton').addEventListener('click',async()=>{try{const {error}=await window.kutuphanemClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/app.html'}});if(error)throw error;}catch(error){msg(error?.message||'Google ile giriş başlatılamadı.','error');}});
 });
})();
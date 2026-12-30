(() => {
 const $=id=>document.getElementById(id), client=()=>window.kutuphanemClient;
 let mode='books',timer=null,lastResults=[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const setStatus=s=>$('status').textContent=s;
 const normalizeBook=(b,source)=>{
  const volume=b.volumeInfo||b;
  const ids=(volume.industryIdentifiers||[]).map(x=>x.identifier);
  const isbn=ids.find(x=>/^(97[89])?\d{9}[\dX]$/i.test(x))||b.isbn||'';
  let cover=volume.imageLinks?.thumbnail||b.cover_i&&('https://covers.openlibrary.org/b/id/'+b.cover_i+'-L.jpg')||'';
  if(cover.startsWith('http://'))cover='https://'+cover.slice(7);
  return {title:volume.title||b.title||'Başlıksız kitap',author:(volume.authors||b.author_name||[]).join?.(', ')||b.author_name?.join(', ')||'Yazar belirtilmemiş',isbn,page_count:Number(volume.pageCount||b.number_of_pages_median)||null,publisher:volume.publisher||b.publisher?.[0]||'',published:volume.publishedDate||String(b.first_publish_year||''),description:typeof volume.description==='string'?volume.description:'',cover_url:cover,source,source_id:String(b.id||b.key||'')};
 };
 async function catalogSearch(q){
  const term=q.replace(/[,%()]/g,' ').replace(/\\s+/g,' ').trim().slice(0,100);
  const {data,error}=await client().from('public_book_catalog').select('*').or('title.ilike.%'+term+'%,author.ilike.%'+term+'%,isbn.ilike.%'+term+'%').limit(12);
  if(error) return [];
  return (data||[]).map(x=>({...x,source:'Kütüphanem kataloğu'}));
 }
 async function searchBooks(q){
  const [catalog,google,open]=await Promise.all([
   catalogSearch(q),
   fetch('https://www.googleapis.com/books/v1/volumes?q='+encodeURIComponent(q)+'&maxResults=20&langRestrict=tr').then(r=>r.ok?r.json():{items:[]}).catch(()=>({items:[]})),
   fetch('https://openlibrary.org/search.json?q='+encodeURIComponent(q)+'&limit=20').then(r=>r.ok?r.json():{docs:[]}).catch(()=>({docs:[]}))
  ]);
  const remote=[...(google.items||[]).map(x=>normalizeBook(x,'Google Books')),...(open.docs||[]).map(x=>normalizeBook(x,'Open Library'))];
  const seen=new Set(),out=[];
  for(const b of [...catalog,...remote]){
   const key=b.isbn?'isbn:'+b.isbn:(b.title+'|'+b.author).toLocaleLowerCase('tr');
   if(seen.has(key))continue;seen.add(key);out.push(b);
  }
  return out;
 }
 async function searchAuthors(q){
  const r=await fetch('https://openlibrary.org/search/authors.json?q='+encodeURIComponent(q)+'&limit=24');
  if(!r.ok)throw new Error('Yazar kataloğuna şu anda ulaşılamıyor.');
  const j=await r.json();return (j.docs||[]).map(a=>({name:a.name||'İsimsiz yazar',key:a.key,work_count:a.work_count||0,top_work:a.top_work||''}));
 }
 function renderBooks(items){
  if(!items.length){$('results').innerHTML='<div class="empty">Sonuç bulunamadı. Başka bir yazımla tekrar deneyebilirsin.</div>';return;}
  $('results').innerHTML=items.map((b,i)=>'<article class="card"><div class="cover">'+(b.cover_url?'<img loading="lazy" src="'+esc(b.cover_url)+'" alt="'+esc(b.title)+'">':'<span class="placeholder">K.</span>')+'</div><h2>'+esc(b.title)+'</h2><p>'+esc(b.author)+'</p><div class="meta">'+(b.page_count?esc(b.page_count)+' sayfa · ':'')+(b.isbn?'ISBN '+esc(b.isbn):'ISBN bilgisi yok')+'</div><p>'+esc(b.publisher||b.source||'')+'</p><button class="add" data-add="'+i+'">Kitaplığıma ekle</button></article>').join('');
 }
 function renderAuthors(items){
  if(!items.length){$('results').innerHTML='<div class="empty">Yazar bulunamadı.</div>';return;}
  $('results').innerHTML=items.map(a=>'<article class="card author-card"><div class="avatar">'+esc((a.name||'?').slice(0,1).toUpperCase())+'</div><div><h2>'+esc(a.name)+'</h2><p>'+esc(a.work_count)+' katalog eseri</p><p>Öne çıkan: '+esc(a.top_work||'')+'</p><button class="tab" data-author="'+esc(a.name)+'">Eserlerini ara</button></div></article>').join('');
 }
 async function runSearch(){
  const q=$('query').value.trim();if(q.length<2){setStatus('Lütfen en az iki karakter gir.');return;}
  $('results').innerHTML='';setStatus('Kataloglar taranıyor…');
  try{
   lastResults=mode==='books'?await searchBooks(q):await searchAuthors(q);
   mode==='books'?renderBooks(lastResults):renderAuthors(lastResults);
   setStatus(lastResults.length+' sonuç bulundu. Kaynaklar: Kütüphanem, Google Books ve Open Library.');
  }catch(e){setStatus(e.message||'Arama sırasında hata oluştu.');}
 }
 async function addBook(book,button){
  button.disabled=true;button.textContent='Ekleniyor…';
  try{
   const {data:{session},error:authError}=await client().auth.getSession();if(authError)throw authError;
   if(!session){location.href='giris.html';return;}
   if(book.isbn){
    const {data:existing,error:lookupError}=await client().from('public_book_catalog').select('id').eq('isbn',book.isbn).maybeSingle();
    if(lookupError)throw lookupError;
    if(!existing){
     const {error:insertError}=await client().from('public_book_catalog').insert({title:book.title,author:book.author,isbn:book.isbn,page_count:book.page_count,publisher:book.publisher,published_date:book.published,description:book.description,cover_url:book.cover_url,source:book.source,source_id:book.source_id,created_by:session.user.id});
     if(insertError && insertError.code!=='23505')throw insertError;
    }
   }
   const payload={title:book.title,author:book.author,isbn:book.isbn,publisher:book.publisher,pages:book.page_count,page_count:book.page_count,cover_url:book.cover_url,description:book.description,source:book.source};
   const row={owner_id:session.user.id,client_book_id:'web-'+crypto.randomUUID(),title:book.title,author:book.author,isbn:book.isbn||'',publisher:book.publisher||'',page_count:book.page_count,status:'Henüz okunmadı',client_payload:payload};
   const {error}=await client().from('library_books').insert(row);if(error)throw error;
   button.textContent='Kitaplığına eklendi';setStatus('Kitap kişisel kitaplığına eklendi.');
  }catch(e){button.disabled=false;button.textContent='Kitaplığıma ekle';setStatus(e.message||'Kitap eklenemedi.');}
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('searchButton').addEventListener('click',runSearch);
  $('query').addEventListener('keydown',e=>{if(e.key==='Enter')runSearch();});
  $('query').addEventListener('input',()=>{clearTimeout(timer);if($('query').value.trim().length>=3)timer=setTimeout(runSearch,650);});
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));$('results').innerHTML='';setStatus(mode==='books'?'Kitap adı, yazar veya ISBN ara.':'Yazar adı ara.');}));
  $('results').addEventListener('click',e=>{
   const add=e.target.closest('[data-add]');if(add){addBook(lastResults[Number(add.dataset.add)],add);return;}
   const author=e.target.closest('[data-author]');if(author){mode='books';$('query').value='inauthor:'+author.dataset.author;runSearch();}
  });
 });
})();
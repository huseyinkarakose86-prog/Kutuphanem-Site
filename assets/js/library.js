(() => {
 const $ = id => document.getElementById(id);
 const clientReady = () => window.kutuphanemClient && window.kutuphanemClient.auth;
 const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const parsePayload = payload => {
  if (typeof payload === 'string') { try { return JSON.parse(payload); } catch (_) { return {}; } }
  return payload && typeof payload === 'object' ? payload : {};
 };
 const payloadCover = rawPayload => {
  const payload = parsePayload(rawPayload);
  const sources = [payload,payload.book,payload.metadata,payload.details].filter(x => x && typeof x === 'object');
  const keys = ['cover','coverUrl','cover_url','coverImage','cover_image','coverImageUrl','bookCover','thumbnail','imageUrl','image_url','image','photoUrl','imageLink'];
  for (const source of sources) for (const key of keys) {
   const item = source[key];
   const value = typeof item === 'string' ? item.trim() : item && typeof item === 'object' ? String(item.url || item.src || item.thumbnail || '').trim() : '';
   if (/^https?:\\/\\//i.test(value)) return value.replace(/^http:\\/\\//i,'https://');
   if (/^\\/\\//.test(value)) return 'https:' + value;
   if (/^data:image\\/(png|jpe?g|webp);base64,/i.test(value)) return value;
  }
  return '';
 };
 const isRead = status => /okundu|bitirildi|tamamlandı/i.test(String(status || ''));
 const isReading = status => /okunuyor/i.test(String(status || ''));
 const isUnread = status => /okunmadı|okunacak|okunmadi/i.test(String(status || ''));
 let offset = 0, total = 0, loading = false, searchTimer = null;
 const pageSize = 30;
 const makeStatusFilter = (query, value) => {
  if (value === 'read') return query.or('status.ilike.%okundu%,status.ilike.%bitirildi%,status.ilike.%tamamlandı%');
  if (value === 'reading') return query.ilike('status','%okunuyor%');
  if (value === 'unread') return query.or('status.ilike.%okunmadı%,status.ilike.%okunacak%,status.ilike.%okunmadi%');
  return query;
 };
 const sortQuery = (query, value) => {
  if (value === 'title') return query.order('title',{ascending:true,nullsFirst:false});
  if (value === 'author') return query.order('author',{ascending:true,nullsFirst:false});
  if (value === 'rating') return query.order('rating',{ascending:false,nullsFirst:false}).order('title',{ascending:true});
  return query.order('created_at',{ascending:false,nullsFirst:false});
 };
 const renderBook = book => {
  const cover = payloadCover(book.client_payload);
  const title = escapeHtml(book.title || 'Başlıksız kitap');
  const author = escapeHtml(book.author || 'Yazar belirtilmemiş');
  const status = String(book.status || 'Durum belirtilmemiş');
  const statusLabel = escapeHtml(status);
  const payload = parsePayload(book.client_payload);\n  const pageCount = Number(book.page_count || payload.pages || payload.page_count || 0);\n  const pages = pageCount > 0 ? pageCount.toLocaleString('tr-TR') + ' sayfa' : '';
  const rating = Number(book.rating) > 0 ? '★ ' + escapeHtml(String(book.rating)) : '';
  const coverMarkup = cover ? '<img loading="lazy" src="' + escapeHtml(cover) + '" alt="' + title + '" onerror="this.remove();this.parentElement.innerHTML=\'<span class=&quot;placeholder&quot;>K.</span>\'">' : '<span class="placeholder">K.</span>';
  return '<article class="book"><div class="cover">' + coverMarkup + '</div><h2 title="' + title + '">' + title + '</h2><p class="author" title="' + author + '">' + author + '</p><div class="meta"><span class="pill">' + statusLabel + '</span>' + (pages ? '<span class="pill">' + pages + '</span>' : '') + (rating ? '<span class="pill gold">' + rating + '</span>' : '') + '</div></article>';
 };
 const refreshStats = async userId => {
  const [all,read,reading] = await Promise.all([
   client.from('library_books').select('id',{count:'exact',head:true}).eq('owner_id',userId),
   client.from('library_books').select('id',{count:'exact',head:true}).eq('owner_id',userId).or('status.ilike.%okundu%,status.ilike.%bitirildi%,status.ilike.%tamamlandı%'),
   client.from('library_books').select('id',{count:'exact',head:true}).eq('owner_id',userId).ilike('status','%okunuyor%')
  ]);
  if (all.error) throw all.error;
  $('totalCount').textContent = (all.count ?? 0).toLocaleString('tr-TR');
  $('readCount').textContent = read.error ? '—' : (read.count ?? 0).toLocaleString('tr-TR');
  $('readingCount').textContent = reading.error ? '—' : (reading.count ?? 0).toLocaleString('tr-TR');
 };
 const loadBooks = async (reset=false) => {
  if (loading) return; loading = true; $('error').textContent = '';
  const button = $('loadMore'); button.disabled = true; button.textContent = 'Yükleniyor…';
  if (reset) { offset=0; $('bookGrid').innerHTML='<div class="loading">Kitapların getiriliyor…</div>'; }
  try {
   const term = $('search').value.trim().replace(/[,%()]/g,' ').replace(/\s+/g,' ').slice(0,100);
   let query = client.from('library_books').select('id,title,author,status,page_count,rating,isbn,created_at,client_payload',{count:'exact'}).eq('owner_id',userId);
   query = makeStatusFilter(query,$('status').value);
   if (term) query = query.or('title.ilike.%' + term + '%,author.ilike.%' + term + '%');
   query = sortQuery(query,$('sort').value).range(offset,offset+pageSize-1);
   const {data,count,error} = await query; if (error) throw error;
   const rows = data || []; if (reset) total = Number(count || 0);
   if (reset) $('bookGrid').innerHTML = '';
   if (!rows.length && reset) $('bookGrid').innerHTML='<div class="empty">Bu filtrelerle eşleşen kitap bulunamadı.</div>';
   else $('bookGrid').insertAdjacentHTML('beforeend',rows.map(renderBook).join(''));
   offset += rows.length;
   $('resultCount').textContent = total.toLocaleString('tr-TR') + ' kitap kaydı · ' + offset.toLocaleString('tr-TR') + ' gösteriliyor';
   button.hidden = offset >= total || rows.length === 0;
  } catch (error) {
   $('error').textContent = error?.message || 'Kitaplar yüklenemedi.';
   if (reset) $('bookGrid').innerHTML='<div class="empty">Kitaplık yüklenirken bir sorun oluştu. Tekrar deneyebilirsin.</div>';
   button.hidden = false; button.textContent='Tekrar dene';
  } finally { loading=false; button.disabled=false; if (!button.hidden) button.textContent='Daha fazla kitap göster'; }
 };
 let userId = null, client = null;
 document.addEventListener('DOMContentLoaded',async()=>{
  if (!clientReady()) { $('error').textContent='Supabase bağlantısı kurulamadı.'; return; }
  client=window.kutuphanemClient;
  try {
   const {data:{session},error} = await client.auth.getSession();
   if (error || !session) { location.replace('giris.html'); return; }
   userId=session.user.id; $('accountLabel').textContent=session.user.email || '';
   await refreshStats(userId); await loadBooks(true);
  } catch (error) { $('error').textContent=error?.message || 'Kitaplık açılamadı.'; }
  $('search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadBooks(true),350);});
  $('status').addEventListener('change',()=>loadBooks(true));
  $('sort').addEventListener('change',()=>loadBooks(true));
  $('loadMore').addEventListener('click',()=>loadBooks(false));
  $('signOut').addEventListener('click',async()=>{await client.auth.signOut();location.replace('giris.html');});
  client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')location.replace('giris.html');});
 });
})();
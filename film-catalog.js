const SUPABASE_URL='https://dvfrptazyklbxnsxangv.supabase.co';
const SUPABASE_KEY='sb_publishable_qjS-DPiB9vkkzn95IHooVA_duJjZytI';
const publicDb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
function escapeFilmText(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let memberFavoriteIds=new Set();
let favoriteUser=null;
async function refreshFavoriteState(){
 const {data:{user}}=await publicDb.auth.getUser();
 favoriteUser=user||null;memberFavoriteIds=new Set();
 if(user){
  const {data,error}=await publicDb.from('favorites').select('film_id').eq('user_id',user.id);
  if(error)console.error('Favoriler alınamadı:',error.message);
  else memberFavoriteIds=new Set((data||[]).map(x=>x.film_id));
 }
 document.querySelectorAll('.favorite-toggle').forEach(b=>{const on=memberFavoriteIds.has(b.dataset.filmId);b.classList.toggle('is-favorite',on);b.setAttribute('aria-pressed',String(on));b.textContent=on?'♥':'♡'});
}
async function toggleFavorite(button){
 if(button.disabled)return;
 const filmId=button.dataset.filmId;
 const {data:{user}}=await publicDb.auth.getUser();
 if(!user){if(confirm('Favorilere eklemek için üye girişi yapmalısın. Üye girişine geçilsin mi?'))location.href='uye.html';return}
 button.disabled=true;
 const exists=memberFavoriteIds.has(filmId);
 const result=exists
  ? await publicDb.from('favorites').delete().eq('user_id',user.id).eq('film_id',filmId)
  : await publicDb.from('favorites').insert({user_id:user.id,film_id:filmId});
 button.disabled=false;
 if(result.error){alert('Favori işlemi tamamlanamadı: '+result.error.message);return}
 if(exists)memberFavoriteIds.delete(filmId);else memberFavoriteIds.add(filmId);
 button.classList.toggle('is-favorite',!exists);button.setAttribute('aria-pressed',String(!exists));button.textContent=exists?'♡':'♥';
}
document.addEventListener('click',e=>{const b=e.target.closest('.favorite-toggle');if(b){e.preventDefault();e.stopPropagation();toggleFavorite(b)}});
async function loadPublicFilms(){
 const {data,error}=await publicDb.from('films').select('id,title,slug,synopsis,poster_path,release_date,is_published,status,is_featured,sort_order,metadata').order('sort_order',{ascending:true}).order('release_date',{ascending:true});
 if(error){console.error('Film arşivi yüklenemedi:',error.message);return}
 const films=data||[];
 const {data:ratingRows,error:ratingError}=await publicDb.from('film_rating_stats_public').select('film_id,average_rating,total_ratings');
 const ratingByFilm=new Map();
 if(ratingError)console.error('Film puanları alınamadı:',ratingError.message);
 else (ratingRows||[]).forEach(row=>ratingByFilm.set(String(row.film_id),row));
 const published=films.filter(f=>(f.status||(f.is_published?'Yayında':'Yakında'))==='Yayında');
 const upcoming=films.filter(f=>(f.status||(f.is_published?'Yayında':'Yakında'))==='Yakında');
 const card=f=>{
  const rating=ratingByFilm.get(String(f.id));
  const ratingBadge=rating&&Number(rating.total_ratings)>0
   ? '<span class="film-rating-badge" aria-label="Ortalama puan '+escapeFilmText(Number(rating.average_rating).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1}))+' / 5, '+escapeFilmText(rating.total_ratings)+' değerlendirme">★ '+escapeFilmText(Number(rating.average_rating).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1}))+' <small>('+escapeFilmText(rating.total_ratings)+')</small></span>'
   : '';
  return '<article class="film-card"><a class="film-card-link" href="film-detay.html?film='+encodeURIComponent(f.slug)+'" aria-label="'+escapeFilmText(f.title)+' film detaylarını aç"><div class="film-card-layout"><div class="film-poster">'+(f.poster_path?'<img src="'+escapeFilmText(f.poster_path)+'" alt="'+escapeFilmText(f.title)+' afişi">':'<div class="film-poster-empty">ZP</div>')+ratingBadge+'</div></div></a><button class="favorite-toggle" type="button" data-film-id="'+escapeFilmText(f.id)+'" aria-label="'+escapeFilmText(f.title)+' filmini favorilere ekle" aria-pressed="false">♡</button></article>';
 };
 const fill=(id,list,empty)=>{const el=document.getElementById(id);if(el)el.innerHTML=list.length?list.map(card).join(''):'<div class="empty-film">'+empty+'</div>'};
 fill('featuredRail',published.filter(f=>f.is_featured),'Öne çıkan yayındaki film henüz eklenmedi.');
 fill('upcomingRail',upcoming.filter(f=>f.is_featured),'Yakında duyurulacak öne çıkan film bulunmuyor.');
 fill('archiveGrid',published,'Yayınlanmış film arşivi henüz boş.');
 fill('upcomingArchiveGrid',upcoming,'Yakında film arşivi henüz boş.');
 await refreshFavoriteState();

 const genreRoot=document.getElementById('genreResults');
 if(genreRoot){
  const selectedGenre=new URLSearchParams(location.search).get('genre')||'';
  const normalizeGenre=value=>String(value||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').trim();
  const wanted=normalizeGenre(selectedGenre);
  const genreSection=genreRoot.closest('.genre-panel');
  const landingSection=document.getElementById('filmler');
  if(selectedGenre){
   if(landingSection)landingSection.hidden=true;
   if(genreSection)genreSection.classList.add('genre-filter-active');
  }
  const matches=films.filter(f=>{
   const raw=f.metadata?.genres??f.metadata?.genre??f.metadata?.categories??'';
   const genres=Array.isArray(raw)?raw:String(raw).split(',');
   return genres.some(g=>normalizeGenre(g)===wanted);
  });
  const title=document.getElementById('genreTitle');
  const count=document.getElementById('genreCount');
  if(title)title.textContent=selectedGenre||'Tüm Filmler';
  if(count)count.textContent=matches.length+' film bulundu';
  genreRoot.innerHTML=matches.length?matches.map(card).join(''):'<div class="empty-film">Bu türde henüz film bulunmuyor.</div>';
 }
}
loadPublicFilms();

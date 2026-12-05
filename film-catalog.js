const SUPABASE_URL='https://dvfrptazyklbxnsxangv.supabase.co';
const SUPABASE_KEY='sb_publishable_qjS-DPiB9vkkzn95IHooVA_duJjZytI';
const publicDb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
function escapeFilmText(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function loadPublicFilms(){
 const {data,error}=await publicDb.from('films').select('id,title,slug,synopsis,poster_path,release_date,is_published,is_featured,sort_order').order('sort_order',{ascending:true}).order('release_date',{ascending:true});
 if(error){console.error('Film arşivi yüklenemedi:',error.message);return}
 const today=new Date();today.setHours(0,0,0,0);
 const films=data||[];
 const published=films.filter(f=>f.is_published&&f.release_date&&new Date(f.release_date+'T00:00:00')<=today);
 const upcoming=films.filter(f=>!f.is_published||!f.release_date||new Date(f.release_date+'T00:00:00')>today);
 const card=f=>'<a class="film-card" href="film-detay.html?film='+encodeURIComponent(f.slug)+'"><article class="poster">'+(f.poster_path?'<img src="'+escapeFilmText(f.poster_path)+'" alt="'+escapeFilmText(f.title)+' afişi">':'')+'<div class="label"><small>'+(f.release_date?'VİZYON · '+escapeFilmText(f.release_date):'YAKINDA')+'</small><h3>'+escapeFilmText(f.title)+'</h3><p>'+escapeFilmText(f.synopsis||'Zaman Perdesi Film yapımı')+'</p></div></article></a>';
 const fill=(id,list,empty)=>{const el=document.getElementById(id);el.innerHTML=list.length?list.map(card).join(''):'<div class="empty-film">'+empty+'</div>'};
 fill('featuredRail',published.filter(f=>f.is_featured),'Öne çıkan yayındaki film henüz eklenmedi.');
 fill('upcomingRail',upcoming.filter(f=>f.is_featured),'Yakında duyurulacak öne çıkan film bulunmuyor.');
 fill('archiveGrid',published,'Yayınlanmış film arşivi henüz boş.');
 fill('upcomingArchiveGrid',upcoming,'Yakında film arşivi henüz boş.');
}
loadPublicFilms();
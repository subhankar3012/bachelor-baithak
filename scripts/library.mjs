import {discover} from './discovery.mjs'
import fs from 'node:fs'
const base='https://bachelorbaithak.netlify.app'
const raw=fs.readFileSync('src/data/tracks.ts','utf8')
export const tracks=JSON.parse(raw.slice(raw.indexOf('[',raw.indexOf('Track[] =')+9),raw.lastIndexOf(']')+1))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const used=new Set()
for(const t of tracks){
 let slug=t.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'track'
 if(used.has(slug))slug+='-'+t.order
 used.add(slug)
 t.path='/songs/'+slug+'/'
}
const recording=t=>({'@type':'MusicRecording',name:t.title,url:base+t.path,'@id':base+t.path+'#recording',image:base+t.cover,
 ...(t.duration>0?{duration:'PT'+Math.round(t.duration)+'S'}:{}),
 ...(/^\d{4}$/.test(t.year)?{datePublished:t.year}:{}),
 ...(t.movie&&t.movie!=='Single'?{inAlbum:{'@type':'MusicAlbum',name:t.movie}}:{}),byArtist:t.artist.split(', ').map(name=>({'@type':'Person',name}))})
const link=t=>'<li><a href="'+t.path+'">'+esc(t.title)+'</a> · '+esc(t.artist)+'</li>'
const pages=new Map()
const nav='<nav><a href="/">BB · Player</a> <a href="/songs">All songs</a> <a href="/playlists">Playlists</a> <a href="/movies/">Movies</a> <a href="/artists/">Singers &amp; artists</a> <a href="/moods/">Moods</a> <a href="/languages/">Languages</a> <a href="/about">About</a> <a href="/faq">FAQ</a> <a href="/contact">Contact</a> <a href="/copyright">Copyright</a></nav>'
function page(path,name,desc,body,schema,heading=name){
 if(!path.endsWith('/'))path+='/'
 if(pages.has(path)) throw new Error('Duplicate path '+path)
 const title=esc(name)+' | Bachelor Baithak'
 pages.set(path,`<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base+path}">
 <meta name="robots" content="index, follow, max-image-preview:large"><meta property="og:site_name" content="Bachelor Baithak"><meta property="og:locale" content="en_IN"><meta property="og:title" content="${title}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base+path}"><meta property="og:image" content="${base}/og-image.jpg"><meta name="twitter:card" content="summary_large_image">
 <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name,url:base+path,...schema}).replaceAll('<','\\u003c')}</script>
 <style>body{margin:auto;padding:5vw;max-width:760px;color:#fff9ec;background:#0d2632;font:17px/1.65 system-ui}nav{display:flex;flex-wrap:wrap;gap:16px;font-size:14px;margin-bottom:6vh}a{color:#ff994f}h1{line-height:1.1;font-size:clamp(32px,6vw,58px);letter-spacing:-.04em}img{border-radius:20px;float:right;margin:0 0 20px 20px;width:min(32vw,220px)}audio,input,textarea{display:block;width:100%;margin:10px 0 24px}input,textarea,button{font:inherit;border:0;border-radius:12px;padding:10px;box-sizing:border-box}button{background:#ff8634}li{padding:12px;border-bottom:1px solid #fff2}h2{clear:both}</style><link rel="stylesheet" href="/collection.css"></head><body>${nav}<main><h1>${esc(heading)}</h1>${body}</main></body></html>`)
}
const discovery=discover({tracks,page,esc,recording,base})
export const aliases=discovery.aliases
for(const t of tracks){
 const film=t.movie && !/single|viral \/ regional circulation/i.test(t.movie)?' from '+t.movie:''
 const name=t.title+film+(tracks.some(x=>x!==t&&x.title===t.title&&x.movie===t.movie)?' #'+t.order:'')
 const score=x=>Number(x.movie===t.movie)*5+Number(x.artist.includes(t.artist.split(',')[0]))*3+Number(x.mood&&x.mood===t.mood)*2+Number(x.year===t.year)
 const related=tracks.filter(x=>x!==t&&x.language===t.language).sort((a,b)=>score(b)-score(a)).slice(0,5)
 const description='Listen to '+name+' ('+t.year+') with '+t.artist+'.'
 const credits='<h2>Who performs '+esc(t.title)+'?</h2><p>'+esc(t.artist)+'</p>'+
 (film?'<h2>Which film or album features '+esc(t.title)+'?</h2><p>'+esc(t.movie)+' · '+esc(t.year)+'</p>':'')
 const note=t.order===1?'Listen for the contrast between Madhubanti Bagchi and Divya Kumar over Sachin-Jigar’s dance beat.':related.length?'For another '+t.language+' pick, follow it with '+related[0].title+' by '+related[0].artist+'.':'Explore more music in the full room playlist.'
 page(t.path,name+': Play Online',description,`<img src="${esc(t.cover)}" alt="${esc(t.title)} cover"><p>${esc(description)}</p><p>${esc(note)}</p><p>${esc(t.language)} · #${t.order}</p><audio controls preload="none" controlslist="nodownload" src="${esc(t.src)}"></audio><a href="/?song=${t.order}">Open in 3D player</a>${credits}${discovery.linksFor(t)}<h2>Related songs</h2><ul>${(related.length?related:tracks.filter(x=>x!==t).slice(0,4)).map(link).join('')}</ul>`,recording(t),name)
}
page('/songs','All songs','Browse the Bachelor Baithak music library by title and artist.','<ol>'+tracks.map(link).join('')+'</ol>')
let links=''
for(const [slug,title,intro,test] of [
 ['new-hindi-songs','New Hindi Songs','Start with the newest Hindi releases in the room and work back through recent Bollywood soundtracks.',t=>Number(t.year)>=2024],
 ['romantic','Hindi Romantic Songs','A Hindi love song queue for quiet dinners, long drives and the last call of the night.',t=>/romant|love song/i.test(t.mood)],
 ['sad','Hindi Sad Songs','Dard bhare gaane for the evenings when you want to sit with a memory a little longer.',t=>/sad|heartbreak/i.test(t.mood)||['Agar Tum Saath Ho','Tu Jaane Na','Khairiyat'].includes(t.title)],
 ['90s','90s Hindi Songs','Purane gaane from the Hindi soundtracks of the 1990s.',t=>/^199\d$/.test(t.year)],
 ['lofi','Hindi Lofi Songs','Low-key Hindi tracks for study sessions.',t=>/lo-?fi/i.test(t.mood+' '+t.title)]
]){
 const songs=tracks.filter(t=>t.language==='Hindi'&&test(t)).sort((a,b)=>Number(b.year)-Number(a.year))
 if(!songs.length)continue
 const path='/playlists/'+slug+'/'
 links+='<li><a href="'+path+'">'+title+'</a> · '+songs.length+'</li>'
 page(path,title+' Playlist',intro,'<p>'+intro+'</p><ol>'+songs.map(link).join('')+'</ol>',{'@type':'MusicPlaylist',numTracks:songs.length,track:songs.map(recording)})
}
page('/playlists','Hindi playlists','Choose Hindi music by mood or release date.','<ul>'+links+'</ul>')
page('/about','About Bachelor Baithak','A cosy online listening room for Indian music.','<p>Choose a track, turn the wheel to adjust volume and keep listening while you browse. The room remembers your place on this device.</p>')
for(const [path,title,desc] of [['/contact','Contact','Send feedback about the music room or report a playback issue.'],['/copyright','Copyright and takedown','To request a review, identify the work, the page URL, your relationship to the rights holder and how we can contact you.']]){
 page(path,title,desc,`<p>${desc}</p><form name="${path.slice(1)}" method="POST" data-netlify="true"><label>Email<input name="email" type="email" required></label><label>Message<textarea name="message" rows="6" required></textarea></label><button>Send</button></form>`)
}
const questions=[
 ['How do I find a Hindi song by movie or singer?', 'Press / in the player and type the film title, artist name or song title. Choose a result to play it.'],
 ['Hindi gaane online kaise sunu?', 'Player par List dabaiye, apna gaana chuniye aur Play dabaiye.'],
 ['How do I open a song by number?', 'Type the track number and press Enter. To share it, use the corresponding song page in All songs.'],
 ['How do I suggest a song?', 'Press S in the player, enter the title and select Send. The artist field is optional.'],
 ['How do I use the mini player?', 'Press I to switch between the full device and mini player. Press ? for more shortcuts.']
]
page('/faq','Frequently Asked Questions','Find music by singer or film, share a track, suggest songs and use the mini player.',
 questions.map(([q,a])=>'<h2>'+esc(q)+'</h2><p>'+esc(a)+'</p>').join(''),
 {'@type':'FAQPage',mainEntity:questions.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))})
for(const [path,html] of pages){
  pages.set(path,html.replace(/href="(\/[a-z-]+)"/g,'href="$1/"'))
}
export default pages
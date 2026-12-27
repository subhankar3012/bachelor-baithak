const sections = {
  movies: ['Movie soundtracks', 'Find songs by film, from Hindi cinema to Tamil, Telugu and Malayalam soundtracks.'],
  artists: ['Singers and music artists', 'Browse playback singers, composers and independent artists by name. Single credits lead directly to the song.'],
  moods: ['Music by mood', 'Pick a playlist for studying, a late drive, a workout or a quiet evening.'],
  languages: ['Songs by language', 'Listen to Indian music in your preferred language and discover film songs and independent releases.']
}

const moods = [
  ['late-night', 'Late night Hindi songs', 'Start quietly with acoustic pop and slow film melodies for the last hour of the day.', 'Jo Tum Mere Ho|Husn|Sajni|O Maahi|Arz Kiya Hai|Gehra Hua|Tum Se|Hawayein'],
  ['study', 'Hindi songs for studying', 'A gentle vocal playlist for reading or working. These songs have lyrics, so try a lower volume for focused sessions.', 'Sajni|Jo Tum Mere Ho|Tum Se Hi|Husn|Apna Bana Le|O Meri Laila|Hawayein'],
  ['long-drive', 'Hindi songs for a long drive', 'Open the journey with bright melodies and move into familiar Bollywood choruses for the highway.', 'Hawayein|Tum Se Hi|Tere Vaaste|Apna Bana Le|Kesariya|Chaleya|Heeriye|Raataan Lambiyan|Tere Sang Yaara'],
  ['workout', 'Gym and workout songs', 'A multilingual workout mix of rap, film themes and percussion-heavy dance numbers.', 'Big Dawgs|Hukum|Naa Ready|Naatu Naatu|Jhoome Jo Pathaan|Sher Aaya Sher|Powerhouse|Vikram Title Track|Aaya Sher'],
  ['party', 'Bollywood dance party songs', 'Start the dance floor with familiar hooks, then keep the tempo up with Hindi wedding and party favourites.', 'Aaj Ki Raat|Kala Chashma|Tauba Tauba|Nashe Si Chadh Gayi|Dilbar|Chikni Chameli|Chammak Challo|Aayi Nai|Shararat'],
  ['breakup', 'Hindi breakup songs', 'A mix of loss, longing and reflection, from film ballads to independent pop.', 'Agar Tum Saath Ho|O Bedardeya|Raanjhan|Husn|Satranga|Pehle Bhi Main|Khairiyat|Tu Jaane Na'],
  ['romantic', 'Romantic songs for date night', 'A short evening set of Hindi duets and solo love songs, from the first spark to a lasting connection.', 'Raataan Lambiyan|Tum Se Hi|Chaleya|Heeriye|Kesariya|Apna Bana Le|Dil Diyan Gallan|Tere Sang Yaara']
]

const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const artists = t => t.artist.split(/,\s*|\s*&\s*|\s*feat\.\s*|\s*ft\.\s*/i)
  .map(n=>n.trim().replace('Vishal-Sheykhar','Vishal-Shekhar'))
  .filter(n=>n && !/various|unknown|traditional/i.test(n))
const isFilm = name => name && !/single|coke studio|champagne talk|international villager|regional circulation|folk|promo anthem/i.test(name)
const unique = list => [...new Set(list)]
const names = list => new Intl.ListFormat('en-IN').format(unique(list).slice(0,3))

export function discover({tracks, page, esc, recording, base}) {
  const groups = new Map()
  const aliases = {}
  const bySong = new Map(tracks.map(t=>[t,[]]))
  function add(kind, label, t, id=slug(label), intro) {
    const path = '/'+kind+'/'+id+'/'
    if(!groups.has(path)) groups.set(path,{path,kind,label,intro,songs:[]})
    const group = groups.get(path)
    if(!group.songs.includes(t)) group.songs.push(t)
  }
  for(const t of tracks) {
    if(isFilm(t.movie)) add('movies',t.movie,t)
    for(const name of artists(t)) add('artists',name,t)
    if(t.language!=='Other') add('languages',t.language,t)
  }
  for(const [id,label,intro,titles] of moods) {
    for(const title of titles.split('|')){
      const t=tracks.find(t=>t.title===title && !t.isGaneshPuja)
      if(!t) throw new Error('Missing mood selection: '+title)
      add('moods',label,t,id,intro)
    }
  }
  for(const g of groups.values()){
    if(g.kind==='artists' && g.songs.length===1) {
      g.path=g.songs[0].path
      continue
    }
    for(const song of g.songs) bySong.get(song).push(g)
    if(g.kind!=='moods') aliases['/explore'+g.path.slice(0,-1)]=g.path
  }
  const anchor=g=>'<a href="'+g.path+'">'+esc(g.label)+'</a>'
  const browse=items=>'<div class="browse">'+items.map(anchor).join('')+'</div>'
  for(const [kind,[title,desc]] of Object.entries(sections)){
    const entries=[...groups.values()].filter(g=>g.kind===kind)
      .sort((a,b)=>a.label.localeCompare(b.label,'en-IN',{numeric:true}))
    const cards=entries.map(g=>`<li>${anchor(g)}<small>${g.songs.length===1?esc(g.songs[0].title):g.songs.length+' tracks'}</small></li>`).join('')
    page('/'+kind,title,desc,`<p>${desc}</p><ul class="directory">${cards}</ul>`,
      {'@type':'CollectionPage',mainEntity:{'@type':'ItemList',itemListElement:entries.map((g,i)=>({'@type':'ListItem',position:i+1,name:g.label,url:base+g.path}))}})
    if(kind!=='moods') aliases['/explore/'+kind]='/'+kind+'/'
  }
  for(const {kind,label,songs,path,intro} of groups.values()){
    if(path.startsWith('/songs/'))continue
    const featured=names(songs.map(t=>t.title))
    const count=songs.length+' '+(songs.length===1?'track':'tracks')
    const heading=kind==='moods'?label:label+' Songs'
    const artistsList=names(songs.flatMap(artists))
    const summary=intro || ({
      movies:'Listen to '+featured+' from '+label+(artistsList?' with music credits including '+artistsList:'')+'.',
      artists:'Explore '+count+' featuring '+label+', including '+featured+'.',
      languages:'Play '+label+' songs online. Start with '+featured+' and browse all '+count+' in the library.'
    })[kind]
    const context = kind==='artists' ? unique(songs.filter(t=>isFilm(t.movie)).map(t=>t.movie)) : []
    const filmNote = context.length ? '<p>Film credits in this collection include '+esc(names(context))+'.</p>' : ''
    const rows=songs.map(t=>`<li><button type="button" data-src="${esc(t.src)}" aria-label="Play ${esc(t.title)}">▶</button><div><a href="${t.path}">${esc(t.title)}</a><small>${esc(t.artist)}${t.year?" · "+esc(t.year):""}</small></div></li>`).join('')
    const related=unique(songs.flatMap(t=>bySong.get(t))).filter(g=>g.path!==path)
    const similar=tracks.filter(t=>!songs.includes(t)&&t.language===songs[0].language&&!!t.isGaneshPuja===!!songs[0].isGaneshPuja)
      .sort((a,b)=>Number(artists(b).some(x=>artists(songs[0]).includes(x)))-Number(artists(a).some(x=>artists(songs[0]).includes(x))))
    const body=`<a href="/${kind}/">← ${sections[kind][0]}</a>
      <p>${esc(summary)}</p>${filmNote}<div class="collection"><img width="96" height="96" alt="" src="${esc(songs[0].cover)}">
      <div><strong aria-live="polite">${esc(songs[0].title)}</strong><audio controls preload="none" src="${esc(songs[0].src)}"></audio></div></div>
      <h2>${count}</h2><ol class="queue">${rows}</ol>
      ${related.length?'<h2>Explore more</h2>'+browse(related.slice(0,10)):''}
      ${similar.length?'<h2>Listen next</h2>'+browse(similar.slice(0,4).map(t=>({label:t.title,path:t.path}))):''}
      <script defer src="/collection.js"></script>`
    page(path,heading+' – '+(kind==='movies'?'Movie Soundtrack':'Listen Online'),summary,body,
      {'@type':'MusicPlaylist',numTracks:songs.length,track:songs.map(recording),image:base+songs[0].cover},heading)
  }
  return {aliases, linksFor:t=>browse(bySong.get(t))}
}

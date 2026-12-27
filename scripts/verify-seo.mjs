import fs from 'node:fs'
import assert from 'node:assert/strict'
import pages, {tracks,aliases} from './library.mjs'

const base='https://bachelorbaithak.netlify.app'
const read=path=>fs.readFileSync('dist'+path,'utf8')
const urls=[...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
assert.deepEqual(urls,['/',...pages.keys()].map(path=>base+path))
assert.ok(read('/robots.txt').includes('Sitemap: '+base+'/sitemap.xml'))
const titles=new Set()
const descriptions=new Set()
const edges=new Map()
for(const path of Object.values(aliases))assert.ok(pages.has(path),path)
for(const url of urls){
  const path=new URL(url).pathname
  const html=read(path==='/'?'/index.html':path+'index.html')
  const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1]
  assert.ok(description && !descriptions.has(description),path+' description')
  descriptions.add(description)
  const links=[...html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map(m=>new URL(m[1],base).pathname)
  for(const link of links)assert.ok(link==='/'||pages.has(link),path+' -> '+link)
  edges.set(path,links)
  const canonicals=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)]
  assert.deepEqual(canonicals.map(m=>m[1]),[url],path)
  assert.ok(html.includes('property="og:url" content="'+url+'"'),path)
  assert.equal(html.match(/<h1[ >]/g)?.length,1,path)
  assert.doesNotMatch(html,/content="noindex/i)
  const title=html.match(/<title>(.+?)<\/title>/)?.[1]
  assert.ok(title&&!titles.has(title),path)
  titles.add(title)
  const data=JSON.parse(html.match(/type="application\/ld\+json">([^<]+)/)[1])
  assert.equal(data.url,url)
  if(data.track) {
    assert.equal(data.track.length,data.numTracks)
    for(const track of data.track) assert.ok(urls.includes(track.url))
  }
}
const reached=new Set(['/'])
for(const path of reached)for(const link of edges.get(path))reached.add(link)
assert.equal(reached.size,urls.length,'Unlinked pages')
const catalog=JSON.parse(read('/catalog.json'))
assert.equal(catalog.length,tracks.length)
for(const t of tracks){
  assert.ok(urls.includes(base+t.path))
  for(const file of [t.src,t.cover]) assert.ok(fs.statSync('dist'+file).size>0,file)
}
console.log('Verified',urls.length,'sitemap URLs and',tracks.length,'recordings')

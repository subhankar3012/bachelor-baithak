import pages,{tracks,aliases} from './library.mjs';
import fs from 'node:fs';

const base='https://bachelorbaithak.netlify.app';
const paths=['/',...pages.keys()];
const rows=paths.map(path=>'  <url><loc>'+base+path+'</loc></url>');
fs.writeFileSync('public/sitemap.xml', ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...rows,'</urlset>',''].join('\n'));
fs.writeFileSync('src/data/songPaths.json',JSON.stringify(Object.fromEntries(tracks.map(t=>[t.id,t.path])),null,2)+'\n');
fs.writeFileSync('public/catalog.json',JSON.stringify(tracks.map(({title,artist,movie,year,language,path})=>({title,artist,movie,year,language,url:base+path})),null,2)+'\n');
fs.writeFileSync('public/llms.txt',['# Bachelor Baithak','','> Indian music player and song catalogue. Credits and release years follow the site catalogue.','','## Library',...['/songs','/playlists','/movies','/artists','/moods','/languages','/faq','/about','/contact','/copyright','/catalog.json','/sitemap.xml'].map(path=>'- ['+path.slice(1)+']('+base+path+(path.includes('.')?'':'/')+')'),''].join('\n'));
fs.writeFileSync('src/data/discoveryPaths.json',JSON.stringify(aliases,null,2)+'\n');

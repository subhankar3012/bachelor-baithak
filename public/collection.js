const audio = document.querySelector('.collection audio')
const statusLine = document.querySelector('.collection strong')
const rows = [...document.querySelectorAll('.queue button')]
let index = 0
function sync(){
  rows.forEach((button,i)=>{
    const playing=i===index && !audio.paused
    const title=button.nextElementSibling.querySelector('a').textContent
    button.setAttribute('aria-label',(playing?'Pause ':'Play ')+title)
    button.textContent=playing?'Ⅱ':'▶'
    button.parentElement.classList.toggle('current',index===i)
  })
}
function play(i){
  const row=rows[i]
  index=i
  statusLine.textContent=row.nextElementSibling.querySelector('a').textContent
  if(audio.getAttribute('src')!==row.dataset.src)audio.src=row.dataset.src
  audio.play().catch(error=>{
    if(error.name!=='AbortError')statusLine.textContent='Playback failed. Select a track to retry.'
  })
}
rows.forEach((button,i)=>button.addEventListener('click',()=>{
  if(i===index && !audio.paused)audio.pause()
  else play(i)
}))
audio.addEventListener('ended',()=>{if(index+1<rows.length)play(index+1)})
audio.addEventListener('playing',sync)
audio.addEventListener('pause',sync)
sync()

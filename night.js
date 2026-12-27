(() => {
const sky = document.querySelector('.hero')
if (sky) {
for(let i=0;i<30;i++){
  const star=document.createElement('i')
  star.style.cssText='left:'+Math.random()*98+'%;top:'+(8+Math.random()*55)+'%;animation-delay:-'+Math.random()*7+'s'
  star.style.animationDuration=(3+Math.random()*3)+"s";sky.append(star)
}
sky.append(Object.assign(document.createElement("span"),{className:"meteor"}))
}
// Approximate synodic cycle from the January 2000 new moon.
const moon=document.querySelector('#moon'), ctx=moon.getContext('2d')
function drawMoon(){
  ctx.clearRect(0,0,80,80)
  const phase=((Date.now()-Date.UTC(2000,0,6,18,14))/86400000/29.53059)%1
  const angle=phase*2*Math.PI
  moon.title=(phase<.5?'Waxing':'Waning')+' moon · approximately '+Math.round(50*(1-Math.cos(angle)))+'% illuminated'
  moon.setAttribute('aria-label',moon.title)
  for(let x=-39;x<=39;x++)for(let y=-39;y<=39;y++){
    const z=Math.sqrt(39**2-x*x-y*y)
    if(isNaN(z))continue
    ctx.fillStyle=x*Math.sin(angle)-z*Math.cos(angle)>0?'#ffe8bc':'#343747'
    ctx.globalAlpha=.79+.12*Math.sin(x*.31+Math.sin(y*.26))*Math.cos(y*.24)+.08*Math.sin(x*77+y*112)
    ctx.fillRect(x+40,y+40,1,1)
  }
}
drawMoon()
setInterval(drawMoon,3600000)

const field = document.querySelector('.firmament')
const depth = field.querySelector('.depth')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
for (let i = 0; i < 155; i++) {
  const dot = document.createElement('i')
  dot.style.left = Math.random()*100+'%'
  dot.style.top = Math.random()*100+'%'
  if (i%5 === 0) {
    dot.className = 'bright'
    dot.style.animationDelay = -Math.random()*8+'s'
    dot.style.animationDuration = (4+Math.random()*5)+'s'
  }
  ;(i%2 ? field : depth).append(dot)
}
if (!sky) field.append(Object.assign(document.createElement('span'), {className:'meteor'}))
function drift() {
  depth.style.transform = motion.matches ? 'none' :
    'translateY('+(-Math.min(scrollY*.06, innerHeight*.6))+'px)'
}
addEventListener('scroll', drift, {passive:true})
drift()

const thought = document.querySelector('#thought')
const lines = [
  thought.textContent,
  'The light arriving tonight left home a long time ago.',
  'On the far side of Earth, someone is watching the sunrise.',
  'Somewhere, two stars have just completed another orbit.',
  'The Milky Way is the view from inside our galaxy.',
  'I wonder who else is looking up right now.'
]
const pause = document.querySelector('#pause')
let current = 0, visible = false, paused = motion.matches, timer
function advance() {
  current = (current+1)%lines.length
  thought.textContent = lines[current]
  if (!motion.matches) thought.animate([{opacity:.25},{opacity:1}], 650)
  schedule()
}
function schedule() {
  clearTimeout(timer)
  pause.textContent = paused ? 'Play' : 'Pause'
  if (visible && !paused && !document.hidden) timer = setTimeout(advance, 12000)
}
pause.onclick = () => { paused = !paused; schedule() }
document.querySelector('#next').onclick = advance
pause.parentElement.hidden = false
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  schedule()
}).observe(thought)
document.addEventListener('visibilitychange', schedule)
motion.addEventListener('change', () => { paused = motion.matches; drift(); schedule() })
})()

const sky = document.querySelector('.hero')
for(let i=0;i<30;i++){
  const star=document.createElement('i')
  star.style.cssText='left:'+Math.random()*98+'%;top:'+Math.random()*49+'%;animation-delay:-'+Math.random()*7+'s'
  sky.append(star)
}
// Approximate synodic cycle from the January 2000 new moon.
const moon=document.querySelector('#moon'), ctx=moon.getContext('2d')
function drawMoon(){
  const phase=((Date.now()-Date.UTC(2000,0,6,18,14))/86400000/29.53059)%1
  const angle=phase*2*Math.PI
  moon.title=(phase<.5?'Waxing':'Waning')+' moon · approximately '+Math.round(50*(1-Math.cos(angle)))+'% illuminated'
  moon.setAttribute('aria-label',moon.title)
  for(let x=-39;x<=39;x++)for(let y=-39;y<=39;y++){
    const z=Math.sqrt(39**2-x*x-y*y)
    if(isNaN(z))continue
    ctx.fillStyle=x*Math.sin(angle)-z*Math.cos(angle)>0?'#ffe8bc':'#343747'
    ctx.fillRect(x+40,y+40,1,1)
  }
}
drawMoon()
setInterval(drawMoon,3600000)

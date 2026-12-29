const images=[['start65','Возвращение'],['valley','Сафед'],['pilot','С высоты'],['squad','Орбита'],['start37','Ночной мост'],['intercept16','Перехват'],['start4','Экспресс'],['outfit1','Экипировка']]
const $=id=>document.getElementById(id),viewer=document.querySelector('dialog')
let pos=0
function show(index){
  pos=(index+images.length)%images.length
  const [src,name]=images[pos]
  for(const im of [$('frame'),viewer.querySelector('img')]){im.src=src+'.webp';im.alt=name}
  $('caption').textContent=name.toUpperCase();$('counter').textContent=`0${pos+1} / 08`
  Array.from($('thumbs').children).forEach((node,i)=>node.setAttribute('aria-current',String(i===pos)))
}
images.forEach(([src,name],i)=>{
  const b=document.createElement('button'),pic=new Image();pic.loading='lazy';pic.src=src+'.webp';pic.alt=name;b.setAttribute('aria-label','Показать: '+name);b.append(pic);b.onclick=()=>show(i);$('thumbs').append(b)
})
$('prev').onclick=()=>show(pos-1);$('next').onclick=()=>show(pos+1)
$('open').onclick=()=>viewer.showModal()
viewer.querySelector('button').onclick=()=>viewer.close()
viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close()})
document.addEventListener('keydown',event=>{
  if(!viewer.open && !$('shots').contains(document.activeElement))return
  if(event.key==='ArrowRight')show(pos+1)
  if(event.key==='ArrowLeft')show(pos-1)
})
show(0)

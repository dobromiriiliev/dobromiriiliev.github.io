(()=>{
const block=document.querySelector('.film')
const player=block.querySelector('video'),link=block.querySelector('a[download]')
const choices=[...block.querySelectorAll('.edits button')]
choices.forEach((item,n)=>item.addEventListener('click',()=>{
 if(item.getAttribute('aria-pressed')==='true')return
 player.pause()
 const id=n?'height':'shear',title=n?'What stays fixed?':'Same shape? Same area?'
 player.poster='../files/'+id+'.png'
 player.src='../files/'+id+'.mp4'
 link.href=player.src
 block.querySelector('h2').textContent=title
 block.querySelector('.edit-desc').textContent=n?'B opens with the height.':'A asks for a prediction.'
 player.setAttribute('aria-label',title+' Captioned linear algebra demonstration')
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
 player.load()
}))
})();

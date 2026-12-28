const embed=window.parent!==window;
if(embed) document.addEventListener('click',e=>{if(e.target.closest('.next,.back')){try{parent.doorSound?.unlock()}catch{}}},true);
const home='../';
const send=msg=>window.parent.postMessage(msg,location.origin);
const theme=mode=>document.documentElement.classList.toggle('dark',mode==='dark');
try{theme(localStorage.getItem('portfolio-mode'))}catch{}
const dlg=document.querySelector('dialog');
function leave(){if(embed)send({wall:'close'});else location.href=home+'#works'}
document.querySelector('.back').onclick=leave;
document.querySelector('.cta').onclick=()=>{if(embed)send({wall:'go',to:'contact'});else location.href=home+'#contact'};
document.querySelector('.next').onclick=e=>{if(embed){e.preventDefault();send({wall:'go',to:'door:'+e.currentTarget.dataset.next})}};
document.querySelectorAll('button.pic').forEach(b=>b.onclick=()=>{const i=b.querySelector('img');dlg.querySelector('img').src=i.src;dlg.querySelector('img').alt=i.alt;dlg.showModal()});
dlg.onclick=()=>dlg.close();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open)leave()});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;
 const m=e.data;if(m.wall==='mode')theme(m.mode);
 if(m.wall==='reset'||m.wall==='enter'){dlg.close();scrollTo(0,0)}
});
const notes=[],$=id=>document.getElementById(id),bug=location.search.includes('bug');
function render(){$('list').innerHTML='';notes.forEach((n,i)=>{const li=document.createElement('li');li.textContent=n+' ';
const d=document.createElement('button');d.textContent='Delete';d.setAttribute('aria-label','Delete '+n);d.onclick=()=>{notes.splice(i,1);render()};li.append(d);$('list').append(li)})}
$('save').onclick=()=>{const v=$('note').value.trim();if(v){notes.push(v);$('note').value='';render()}};
$('toggle-sidebar').onclick=()=>{const s=$('sidebar');s.style.display=s.style.display?'':'none'};
$('summarize').onclick=async()=>{$('toast').style.display='none';$('summary').textContent='Thinking…';$('spin').style.display='block';
await new Promise(r=>setTimeout(r,8000));$('spin').style.display='none';
$('summary').textContent=`You have ${notes.length-(bug?1:0)} notes. Latest: ${notes.at(-1)}.`;$('toast').style.display='block'};

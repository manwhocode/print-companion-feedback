'use strict'
const words={
en:'Feedback|Report a bug|Suggest an idea|What happened?|Describe your idea|Steps to reproduce, what you expected and what you saw|What would you like to change, and why?|Attach a photo|Remove photo|Your message and optional photo go privately to the developer via Cloudflare for up to 30 days. Leave out passwords, keys and personal information.|Send to developer|Sent. Reference number|Could not send. Please try again later.|Check the photo format and size.|Send another message|Sending…',
ru:'Обратная связь|Сообщить об ошибке|Предложить идею|Что произошло?|Опишите идею|Что вы сделали, что ожидали и что увидели?|Что стоит изменить и чем это поможет?|Добавить фото|Убрать фото|Сообщение и выбранное фото получит только разработчик. Хранение в Cloudflare до 30 дней. Не указывайте пароли, ключи и личные данные.|Отправить разработчику|Отправлено. Номер обращения|Отправить не удалось. Попробуйте позже.|Проверьте размер и формат фото.|Написать ещё|Отправка…',
de:'Feedback|Fehler melden|Idee vorschlagen|Was ist passiert?|Beschreibe deine Idee|Welche Schritte, welches erwartete und welches tatsächliche Ergebnis?|Was sollte sich ändern und warum?|Foto hinzufügen|Foto entfernen|Nachricht und ausgewähltes Foto gehen vertraulich an den Entwickler. Speicherung bei Cloudflare bis zu 30 Tage. Keine Passwörter, Schlüssel oder persönlichen Daten angeben.|An Entwickler senden|Gesendet. Vorgangsnummer|Senden fehlgeschlagen. Bitte später erneut versuchen.|Fotoformat und Größe prüfen.|Weitere Nachricht|Wird gesendet…',
uk:'Зворотний зв’язок|Повідомити про помилку|Запропонувати ідею|Що сталося?|Опишіть ідею|Що ви зробили, що очікували та що побачили?|Що варто змінити й чому?|Додати фото|Прибрати фото|Повідомлення та вибране фото отримає лише розробник. Зберігання у Cloudflare до 30 днів. Не вказуйте паролі, ключі та особисті дані.|Надіслати розробнику|Надіслано. Номер звернення|Не вдалося надіслати. Спробуйте пізніше.|Перевірте формат і розмір фото.|Написати ще|Надсилання…'
}
const $=id=>document.getElementById(id),form=document.querySelector('form')
let kind=location.hash==='#idea'?'idea':'bug',t,id='',photo='',busy=false,invalid=false,seq=0
function controls(){
 $('send').disabled=busy||invalid||!$('msg').value.trim()
 for(const n of ['msg','pic','remove','bug','idea','lang'])$(n).disabled=busy||form.hidden&&n!=='lang'
 $('count').textContent=$('msg').value.length
}
function locale(){
 t=words[$('lang').value].split('|')
 document.documentElement.lang=$('lang').value
 document.querySelectorAll('[data-i]').forEach(n=>n.textContent=t[n.dataset.i])
 for(const n of ['bug','idea'])$(n).setAttribute('aria-pressed',String(n===kind))
 $('label').textContent=t[kind==='bug'?3:4]
 $('msg').placeholder=t[kind==='bug'?5:6]
 controls()
}
function status(text,error=false){$('status').textContent=text;$('status').className=error?'error':''}
function change(){id='';status(invalid?t[13]:'',invalid);controls()}
function clear(){seq++;photo='';invalid=false;$('pic').value='';$('preview').removeAttribute('src');$('attachment').hidden=true;change()}
$('lang').value=Object.hasOwn(words,navigator.language.slice(0,2))?navigator.language.slice(0,2):'en'
$('lang').onchange=locale
for(const n of ['bug','idea'])$(n).onclick=()=>{kind=n;locale();change()}
$('msg').oninput=change
$('remove').onclick=clear
$('another').onclick=()=>{form.hidden=false;$('another').hidden=true;clear();locale();$('msg').focus()}
$('pic').onchange=async()=>{
 const file=$('pic').files[0];clear()
 if(!file)return
 const token=seq
 busy=true;controls()
 try{
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>10485760)throw Error()
  const b=await createImageBitmap(file)
  const c=document.createElement('canvas'),s=Math.min(1,1280/Math.max(b.width,b.height))
  c.width=Math.max(1,Math.round(b.width*s));c.height=Math.max(1,Math.round(b.height*s))
  try{c.getContext('2d').drawImage(b,0,0,c.width,c.height)}finally{b.close()}
  if(token!==seq)return
  let data
  for(const q of [.84,.65,.45,.28]){data=c.toDataURL('image/jpeg',q);if(data.length<=510000)break}
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>510000)throw Error()
  photo=data;$('preview').src=photo;$('attachment').hidden=false
 }catch{invalid=true;status(t[13],true);$('attachment').hidden=false}
 finally{busy=false;controls()}
}
form.onsubmit=async ev=>{
 ev.preventDefault();if($('send').disabled)return
 busy=true;controls();status(t[15])
 try{
  id ||= crypto.randomUUID().replaceAll('-','')
  const r=await fetch('https://print-companion-feedback.print-companion-u1.workers.dev/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({kind,id,message:$('msg').value.trim(),photo})})
  if(!r.ok||(await r.json()).id!==id)throw Error()
  const ref=id.slice(0,8)
  form.reset();clear();form.hidden=true;$('another').hidden=false;status(t[11]+' · '+ref)
 }catch{status(t[12],true)}finally{busy=false;controls()}
}
locale()

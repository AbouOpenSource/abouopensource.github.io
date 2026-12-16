const fmt=(x,n=2)=>(Math.abs(x)<1e-8?0:x).toLocaleString('fr-FR',{minimumFractionDigits:n,maximumFractionDigits:n}),eur=x=>fmt(x)+' €',pct=x=>fmt(x*100)+' %',seq=n=>Array.from({length:n},(_,i)=>i)
function lab(id,title,params,draw){
 const box=document.getElementById(id)
 if(!box)return
 box.innerHTML='<h3>'+title+'</h3>'+params.map(([name,min,max,step,value])=>'<label>'+name+'<output></output>'+(Array.isArray(min)?'<select>'+min.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select>':'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">')+'</label>').join('')+'<div aria-live="polite"></div>'
 function update(){
 const vals=[...box.querySelectorAll('input,select')].map(c=>{c.previousElementSibling.textContent=c.tagName==='SELECT'?'':c.value.replace('.',',');return +c.value})
 box.lastElementChild.innerHTML=draw(...vals)
 }
 box.addEventListener('input',update);update()
}
function stats(...pairs){return '<div class="stats">'+pairs.map(([t,v])=>'<div>'+t+'<strong>'+v+'</strong></div>').join('')+'</div>'}
function plot(label,series,mark,units='€'){
 const ys=series.flatMap(s=>s[1].map(p=>p[1])),lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo||1
 const x=t=>85+421*t,y=v=>hi===lo?91:159-136*(v-lo)/span
 let s='<svg role="img" aria-label="'+label+'" viewBox="0 0 556 205">'
 for(const f of [0,.5,1]){
 const h=y(lo+span*f)
 if(hi===lo&&f>0)continue
 s+='<path stroke="#c9d3c4" d="M85 '+h+'H506"/><text x="76" y="'+(h+5)+'" text-anchor="end">'+fmt(lo+span*f,units==='€'?0:1)+units+'</text>'
 }
 for(const [v,t] of mark)s+='<text text-anchor="middle" x="'+x(v)+'" y="188">'+t+'</text>'
 series.forEach(([name,points],i)=>{
 const color=i?'#68736e':'#196252'
 s+='<polyline fill="none" stroke="'+color+'" stroke-width="2.4" '+(i?'stroke-dasharray="7 4"':'')+' points="'+points.map(([a,b])=>x(a)+','+y(b)).join(' ')+'"/>'
 for(const [a,b,dot] of points)if(dot)s+='<circle fill="'+color+'" cx="'+x(a)+'" cy="'+y(b)+'" r="4.5" stroke="#f5f3ee" stroke-width="1.5"/>'
 })
 return s+'</svg><div class="legend">'+series.map(([n])=>'<span>'+n+'</span>').join('')+'</div>'
}

lab('capital','Placer 1 000 € à 5 %',[['Durée en années',1,25,1,10]],n=>{
 const points=f=>seq(n+1).map(i=>[i/n,f(i),i===n]),a=i=>1000*(1+.05*i),b=i=>1000*1.05**i
 return plot('Capitaux en euros selon la durée',[['Composé',points(b)],['Simple',points(a)]],[[0,'Début'],[1,n+(n===1?' an':' ans')]])+stats(['Composé',eur(b(n))],['Simple',eur(a(n))],['Écart',eur(b(n)-a(n))])
})

lab('van','Le four crée-t-il de la valeur ?',[['Taux annuel en %',0,15,.1,5]],v=>{
 const a=550/(1+v/100),b=a/(1+v/100)
 return stats(['Aujourd’hui','−1 000 €'],['An 1 actualisé',eur(a)],['An 2 actualisé',eur(b)])+'<b>VAN de '+eur(a+b-1000)+'</b>'
})

lab('loan','Rembourser 1 000 € à 5 %',[['Mode',['Annuités constantes','Amortissement constant','In fine']],['Années',2,8,1,2]],(m,n)=>{
 let debt=1000,total=0
 const rows=seq(n).map(i=>{
 const interest=debt*.05,principal=i===n-1?debt:m===2?0:m===1?1000/n:50/(1-1.05**(-n))-interest
 debt-=principal;total+=interest
 return '<tr><td>'+(i+1)+'</td><td>'+fmt(interest)+'</td><td>'+fmt(principal)+'</td><td>'+fmt(principal+interest)+'</td><td>'+fmt(debt)+'<meter min="0" max="1000" value="'+debt+'" aria-label="Dette restante"></meter></td></tr>'
 })
 return '<div class="scroll"><table><thead><tr><th>An</th><th>Intérêts</th><th>Capital payé</th><th>Versement</th><th>Dette</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div><small>En euros, arrondis après calcul. Total des intérêts de '+eur(total)+'</small>'
})

lab('money','Revendre le titre de 10 000 € acheté à 4 %',[['Jours de détention',1,90,1,30],['Taux à la revente en %',0,10,.1,5]],(j,r)=>{
 const a=10000/1.01,b=10000/(1+r/100*(90-j)/360)
 return stats(['Achat',eur(a)],['Après '+j+' j',eur(b)],['Gain ou perte',eur(b-a)])+'<small>Il reste '+(90-j)+(j===89?' jour. ':' jours. ')+'Rendement annuel simple de '+pct((b/a-1)*360/j)+'.</small>'
})

lab('bond','Combien vaut le titre à 4 % ?',[['Rendement du marché en %',0,10,.1,5],['Années restantes',1,20,1,3]],(r,n)=>{
 const price=v=>seq(n).reduce((p,i)=>p+(i===n-1?1040:40)/(1+v/100)**(i+1),0)
 return plot('Prix en euros selon le rendement',[['Prix du titre',seq(101).map(i=>[i/100,price(i/10),i===Math.round(r*10)])],['Pair',[[0,1000],[1,1000]]]],[[0,'0 %'],[.4,'4 %'],[1,'10 %']])+stats(['Prix plein',eur(price(r))],['Coupon annuel','40 €'],['Effet d’une hausse de 1 point',eur(price(r+1)-price(r))])
})

lab('accrued','Du cours coté au prix payé',[['Jours depuis le coupon',0,364,1,182]],j=>{
 const c=40*j/365
 return plot('Coupon couru remis à zéro à chaque versement',[['Couru sur deux ans',[[0,0],[j/730,c,true],[.5,40],[.5,0],[1,40],[1,0]]]],[[0,'Début'],[.5,'An 1'],[1,'An 2']])+stats(['Pied du coupon','985 €'],['Couru',eur(c)],['À payer',eur(985+c)])
})

lab('curve','Du taux zéro au taux à terme',[['Taux zéro à un an en %',0,6,.1,2],['Taux zéro à deux ans en %',0,6,.001,3.015]],(a,b)=>{
 const f=(1+b/100)**2/(1+a/100)-1
 return plot('Taux zéro et taux annuels implicites',[['Zéro coupon',[[0,a,true],[1,b,true]]],['Année par année',[[0,a,true],[1,100*f,true]]]],[[0,'An 1'],[1,'An 2']],'%')+stats(['Taux de la 2ᵉ année',pct(f)],['1 000 € après deux ans',eur(1000*(1+b/100)**2)])
})

lab('float','Calculer le prochain coupon sur 10 000 €',[['Indice annuel en %',0,8,.1,3],['Coefficient α',0,2,.1,1],['Marge en pb',0,300,5,50],['Jours',1,365,1,90]],(i,a,m,j)=>stats(['Part indice',eur(100*i*a*j/360)],['Part marge',eur(m*j/360)],['Coupon',eur((100*i*a+m)*j/360)]))

lab('swap','Un an de couverture sur 100 000 €',[['Indice E en %',0,7,.1,4]],e=>stats(['Prêt seul',eur(1000*(e+1))],['Solde du swap',eur(1000*(e-3))],['Coût avec le swap',eur(4000)])+'<small>Pour le swap, la boulangerie verse 3 000 € et reçoit '+eur(e*1000)+' au taux variable.</small>')

let closed=[]
window.addEventListener('beforeprint',()=>{closed=[...document.querySelectorAll('details:not(.plan):not([open])')];closed.forEach(el=>el.open=true)})
window.addEventListener('afterprint',()=>closed.forEach(el=>el.open=false))

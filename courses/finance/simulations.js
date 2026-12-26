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
 return '<div class="scroll"><table><thead><tr><th>An</th><th>Intérêts</th><th>Capital payé</th><th>Versement</th><th>Dette</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div><small>Le tableau présente les montants en euros après arrondi. Le total des intérêts atteint '+eur(total)+'.</small>'
})

lab('money','Revendre le titre de 10 000 € acheté à 4 %',[['Jours de détention',1,90,1,30],['Taux à la revente en %',0,10,.1,5]],(j,r)=>{
 const a=10000/1.01,b=10000/(1+r/100*(90-j)/360)
 return stats(['Achat',eur(a)],['Après '+j+' j',eur(b)],['Gain ou perte',eur(b-a)])+'<small>Il reste '+(90-j)+(j===89?' jour. ':' jours. ')+'Le rendement annuel simple atteint '+pct((b/a-1)*360/j)+'.</small>'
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

lab('options','Comparer les gains à l’échéance',[
  ['Prix du sous-jacent en euros',0,140,1,100]
],s=>{
  const gain=x=>[x-70,Math.max(x-70,0)-4,Math.max(70-x,0)-4]
  const [term,call,put]=gain(s)
  const line=index=>seq(141).map(x=>[x/140,gain(x)[index],x===s])
  return plot('Gains nets en fonction du prix final',[['Call',line(1)],['Put',line(2)]],[[0,'0 €'],[.5,'70 €'],[1,'140 €']])
    +stats(['Achat à terme',eur(term)],['Call après prime',eur(call)],['Put après prime',eur(put)])
})

lab('frequency','Placer 1 000 € pendant un an',[
  ['Taux nominal annuel en %',0,15,.1,5],
  ['Capitalisation',['Annuelle','Semestrielle','Trimestrielle','Mensuelle','Hebdomadaire','Quotidienne','Continue']]
],(rate,choice)=>{
  const n=[1,2,4,12,52,365,Infinity][choice]
  const r=rate/100
  const factor=n===Infinity?Math.exp(r):(1+r/n)**n
  return stats(['Capitalisation',n===Infinity?'En continu':n+' par an'],['Taux effectif',pct(factor-1)],['Capital final',eur(1000*factor)])
    +'<small>L’écart avec une capitalisation annuelle atteint '+eur(1000*(factor-1-r))+'.</small>'
})

lab('threshold','Quand le four devient-il rentable ?',[
  ['Taux de référence en %',0,15,.1,6.6]
],rate=>{
  const value=r=>550/(1+r/100)+550/(1+r/100)**2-1000
  const points=seq(151).map(i=>[i/150,value(i/10),i===Math.round(rate*10)])
  return plot('VAN du four en fonction du taux annuel',[['VAN',points],['Seuil',[[0,0],[1,0]]]],[[0,'0 %'],[.44,'6,6 %'],[1,'15 %']])
    +stats(['Valeur des recettes',eur(1000+value(rate))],['Prix du four',eur(1000)],['VAN',eur(value(rate))])
})

lab('auction','Répartir les fonds à taux variable',[
  ['Montant proposé en millions d’euros',1,120,1,60],
  ['Règle de taux',['Taux multiples','Taux unique']]
],(amount,uniform)=>{
  const amounts=[Math.min(40,amount),Math.max(0,Math.min(50,amount-40)),Math.max(0,amount-90)]
  const rates=[3.2,3.1,3]
  const marginal=amount<=40?0:amount<=90?1:2
  const average=amounts.reduce((total,v,i)=>total+v*rates[i],0)/amount
  return stats(...amounts.map((v,i)=>['Offre à '+fmt(rates[i])+' %',v+' M€']))
    +stats(['Taux marginal',fmt(rates[marginal])+' %'],['Part servie à ce taux',pct(amounts[marginal]/[40,50,30][marginal])],['Taux moyen payé',fmt(uniform?rates[marginal]:average)+' %'])
})

lab('resale','Revendre les 1 000 obligations après un an',[
  ['Taux de référence en %',0,8,.05,3.9],['Prime en points de base',0,500,5,185]
],(rate,spread)=>{
  const price=(n,r)=>seq(n).reduce((sum,i)=>sum+(i===n-1?1055000:55000)/(1+r)**(i+1),0)
  const initial=price(10,.0455),r=rate/100+spread/10000,sale=price(9,r)
  return stats(['Rendement demandé',pct(r)],['Prix de revente',eur(sale)],['Gain avec coupon',eur(sale+55000-initial)])
    +'<small>Le rendement sur un an, coupon compris, atteint '+pct((sale+55000)/initial-1)+'.</small>'
})

lab('forwards','Comparer les taux du jour et ceux qui commencent dans un an',[
  ['Taux zéro à un an en %',0,10,.1,5]
],r=>{
  const spot=[r,5.6,6,6.2]
  const future=spot.slice(1).map((v,i)=>100*(((1+v/100)**(i+2)/(1+r/100))**(1/(i+1))-1))
  const points=values=>values.map((v,i)=>[i/2,v,true])
  return plot('Taux annuels par durée du placement',[['Départ aujourd’hui',points(spot.slice(0,3))],['Départ dans un an',points(future)]],[[0,'1 an'],[.5,'2 ans'],[1,'3 ans']],'%')
    +stats(...future.map((v,i)=>['f(1,'+(i+1)+')',fmt(v,3)+' %']))
    +'<small>Les taux zéro à deux, trois et quatre ans restent à 5,60 %, 6 % et 6,20 %.</small>'
})

lab('margin','Estimer la valeur à la date de révision',[
  ['Marge du contrat en points de base',0,300,5,50],
  ['Marge demandée en points de base',0,300,5,100]
],(contract,market)=>{
  const diff=1000*(contract-market)/10000
  return stats(['An 1 actualisé',eur(diff*.96)],['An 2 actualisé',eur(diff*.92)],['Valeur du titre',eur(1000+diff*1.88)])
    +'<small>Le nominal vaut 1 000 €. Les facteurs restent fixés à 0,96 et 0,92 pour isoler l’effet de la marge.</small>'
})

lab('swapvalue','Comparer les deux méthodes sur 100 € de nominal',[
  ['Taux fixe du contrat en %',0,10,.1,5],['Taux du marché en %',0,10,.1,5.5],
  ['Années restantes',1,10,1,3],['Position',['Je reçois le fixe','Je paie le fixe']]
],(fixed,market,n,side)=>{
  const factors=seq(n).map(i=>(1+market/100)**(-i-1))
  const a=factors.reduce((total,d)=>total+d,0)
  const bond=fixed*a+100*factors[n-1],sign=side?-1:1
  return stats(['Obligation fixe',fmt(bond,3)+' €'],['Par différence',fmt(sign*(bond-100),3)+' €'],['Par swap inverse',fmt(sign*(fixed-market)*a,3)+' €'])
    +'<small>Après révision, l’obligation variable vaut 100 €. La somme des facteurs vaut '+fmt(a,6)+'.</small>'
})


// Cours 9. Le rendement est exprimé en décimal, les paiements sont annuels.
function bondRisk(years,coupon,yieldRate){
  let price=0,weightedTime=0,curvature=0
  for(let t=1;t<=years;t++){
    const flow=coupon+(t===years?1000:0)
    const pv=flow/(1+yieldRate)**t
    price+=pv
    weightedTime+=t*pv
    curvature+=t*(t+1)*pv
  }
  const duration=weightedTime/price
  return {price,duration,sensitivity:duration/(1+yieldRate),convexity:curvature/price/(1+yieldRate)**2}
}

lab('duration','Quand Lina reçoit-elle son argent ?',[
  ['Années restantes',1,30,1,3],['Coupon annuel en %',0,10,.5,4],['Rendement annuel en %',0,12,.1,5]
],(years,coupon,rate)=>{
  const {price,duration,sensitivity}=bondRisk(years,10*coupon,rate/100)
  return stats(['Prix du titre',eur(price)],['Duration de Macaulay',fmt(duration,4)+' ans'],['Duration modifiée',fmt(sensitivity,4)])
    +'<small>Le nominal vaut 1 000 €. Pour une hausse de 1 pb, la perte estimée est de '+fmt(price*sensitivity/10000,4)+' €.</small>'
})

lab('convexity','Comparer le prix exact aux deux estimations',[
  ['Variation du rendement en pb',-500,500,5,100]
],bp=>{
  const {price,sensitivity,convexity}=bondRisk(3,40,.05)
  const linear=x=>price*(1-sensitivity*x/10000)
  const corrected=x=>linear(x)+price*convexity*(x/10000)**2/2
  const exact=x=>bondRisk(3,40,(500+x)/10000).price
  const line=fn=>seq(201).map(i=>[i/200,fn(i*5-500),i*5-500===bp])
  return plot('Prix du titre selon le rendement annuel',[['Prix exact',line(exact)],['Sensibilité seule',line(linear)]],[[0,'0 %'],[.5,'5 %'],[1,'10 %']])
    +stats(['Sensibilité seule',eur(linear(bp))],['Avec convexité',eur(corrected(bp))],['Prix exact',eur(exact(bp))])
    +'<small>Le rendement atteint '+fmt((500+bp)/100)+' %. Après correction, l’écart absolu atteint '+fmt(Math.abs(corrected(bp)-exact(bp)),4)+' €.</small>'
})

lab('portfolio','Deux échéances, deux variations de taux',[
  ['Part du titre A en %',0,100,1,40],['Variation du taux de A en pb',-100,100,1,20],['Variation du taux de B en pb',-100,100,1,-10]
],(weight,shockA,shockB)=>{
  const a=weight/100*20,b=(1-weight/100)*60
  return stats(['Sensibilité moyenne',fmt((a+b)/10)],['DV01 totale',fmt(a+b)+' €/pb'] )
    +stats(['Variation de A',eur(-a*shockA)],['Variation de B',eur(-b*shockB)],['Variation totale',eur(-a*shockA-b*shockB)])
    +'<small>La valeur initiale du portefeuille est de 100 000 €. Les sensibilités de A et de B restent fixées à 2 et à 6.</small>'
})

lab('immunisation','Combien restera-t-il dans trois ans ?',[
  ['Part placée à un an en %',0,100,1,50],['Nouveau taux annuel en %',0,10,.1,6]
],(weight,rate)=>{
  const w=weight/100,ratio=(1+rate/100)/1.05
  const short=10000*w*ratio**2,long=10000*(1-w)/ratio**2
  return stats(['Duration initiale',fmt(w+5*(1-w))+' ans'],['Somme à trois ans',eur(short+long)],['Écart avec la dépense',eur(short+long-10000)])
    +'<small>Le placement court fournit '+eur(short)+' après réinvestissement. Le titre long est revendu '+eur(long)+'.</small>'
})

let closed=[]
window.addEventListener('beforeprint',()=>{closed=[...document.querySelectorAll('details:not(.plan):not([open])')];closed.forEach(el=>el.open=true)})
window.addEventListener('afterprint',()=>closed.forEach(el=>el.open=false))

// All quantities are local teaching estimates. No telemetry leaves this page.
const fmt = x => x.toLocaleString("en-US", {maximumFractionDigits: 3})
const mib = x => fmt(x) + " MiB"
const models = {
  ledger: {
    title: "Memory breakdown",
    fields: [["Fixed state · GiB",1,12,2],["MiB per example",16,256,128,16],["Group size",1,64,16]],
    run(f,a,b) {
      const total = f*1024+a*b
      return [[["Total",mib(total)],["Fixed share",fmt(100*f*1024/total)+"%"]],
        [["Fixed state",f*1024],["Activations",a*b]], "MiB",
        "This two-part model holds all other costs constant. Halve the group size. Which bar stays fixed?"]
    }
  },
  state: {
    title: "Memory calculator",
    fields: [["Parameters · millions",1,1000,100],["Weight and gradient format",["FP32","FP16","BF16"]],["Optimizer",["Adam","Momentum","SGD"]]],
    run(p,d,o) {
      const w = p*(d===0?4:2), s=p*[8,4,0][o]
      return [[["Training state",fmt(2*w+s)+" MB"],["Bytes per parameter",fmt((2*w+s)/p)]],
        [["Weights",w],["Gradients",w],["Moments",s]],"MB",
        "Assume matching weight and gradient types, FP32 moments and no master copy. Excludes activations and workspaces. Try changing only the optimizer."]
    }
  },
  batch: {
    title: "Batch size explorer",
    fields:[["Examples per replica",1,128,50],["Maximum group",1,64,16],["Data replicas",1,8,1]],
    run(n,b,r) {
      const k=Math.ceil(n/b), last=n-(k-1)*b
      return [[["Global batch",fmt(n*r)],["Passes per replica",k],["Last group weight",fmt(last/n*100)+"%"]],
        [["First group",Math.min(n,b)],["Last group",last]],"examples",
        "One update per replica. "+(k===1?"One group holds the whole local batch.":(k-1)+" full groups of "+b+" and a last group of "+last+".")+" Assume equal replica totals and mean losses per example."]
    }
  },
  replay:{
    title:"Checkpointing trade-off",
    fields:[["Layers",2,128,64],["Layers per block",1,128,8],["MiB per layer",1,64,12],["Forward time replayed · %",0,100,80,5]],
    run(l,k,a,p) {
      const size=Math.min(l,k), mem=(Math.ceil(l/size)+size)*a
      return [[["Change in storage",fmt(100*(mem/(l*a)-1))+"%"],["Relative step time",fmt(1+p/300)+"×"]],
        [["Ordinary",l*a],["With replay",mem]],"MiB",
        "Block length is capped at "+l+". The last block can be shorter. Assume backward costs two forward passes. Vary replay time independently to model early stopping. Small chains may see no savings."]
    }
  },
  attention:{
    title:"Attention memory",
    fields:[["Tokens",128,16384,2048,128],["Heads",1,64,8],["Sequences",1,16,2],["Bytes per value",["2 bytes","4 bytes"]]],
    run(l,h,b,d) {
      const q=2+2*d, scores=b*h*l*l*q/2**20, cache=2*12*b*h*l*64*q/2**20
      return [[["One score tensor",mib(scores)],["Full cache",mib(cache)]],
        [["Dense scores",scores],["KV cache",cache]],"MiB",
        "Double the token count. Compare one dense training score array with a 12-layer inference cache of width 64 per head. These quantities belong to separate scenarios."]
    }
  },
  frontier:{
    title:"Pareto frontier",
    fields:[["Budget · GiB",2,12,8,0.5],["Margin · %",0,35,10],["Alternative kernel",["Off","On"]]],
    run(b,p,extra) {
      const rows=[[4,3.2,180],[8,4.1,265],[16,6.4,310],[32,7.5,350],[64,10.2,360]]
      if(extra) rows.splice(2,0,["16B",5.9,315])
      const limit=b*(1-p/100)
      const ok=rows.filter(r=>r[1]<=limit+1e-10)
      const front=ok.filter(r=>!ok.some(s=>s!==r && s[1]<=r[1] && s[2]>=r[2]))
      const best=front.at(-1)
      const point=r=>[40+375*r[1]/12,194-(r[2]-150)*0.7]
      const line=front.map(r=>point(r).join(",")).join(" ")
      const x=40+375*limit/12
      const plot='<svg viewBox="0 0 450 236" aria-hidden="true"><path d="M40 20V194H422" stroke="currentColor" fill="none"/><path d="M'+x+' 18V194" stroke="#975637" stroke-dasharray="4 4"/><polyline fill="none" stroke="#196252" stroke-width="2" points="'+line+'"/>'+
        rows.map(r=>{const [cx,cy]=point(r)
          return '<circle cx="'+cx+'" cy="'+cy+'" r="5" style="fill:'+(front.includes(r)?'#196252':'#969692')+'"/><text x="'+cx+'" y="'+(cy+(r[0]===16?22:-12))+'" text-anchor="middle">'+r[0]+'</text>'
        }).join("")+'<text x="0" y="16">Examples/s ↑</text><text x="300" y="221">Peak GiB →</text></svg>'
      return [[["Working limit",fmt(limit)+" GiB"],["Best group",best?best[0]:"No fit"],["Examples/s",best?best[2]:"—"]],[],"",
        "Green frontier by group size: "+(front.map(r=>r[0]).join(", ")||"none")+". The dashed line marks the limit. Label 16B uses 5.9 GiB at 315 examples/s. Gray points are dominated or over budget.",plot]
    }
  },
  control:{
    title:"Adaptive controller",
    fields:[["Budget · GiB",4,12,8,0.5],["Demand at the jump · MiB per example",128,768,448,32],["Policy",["Headroom","Fixed","Greedy"]]],
    run(b,jump,policy) {
      let size=16, lows=0, failed=0
      const bars=[128,128,128,jump,jump,jump,128,128,128,128].map((cost,t)=>{
        const mem=s=>2+cost*s/1024, peak=mem(size), old=size
        if(peak>b) failed++
        lows=peak<.65*b?lows+1:0
        if(policy===0) {
          if(peak>.9*b) size=Math.max(1,size/2)
          else if(lows>=2 && mem(size*2)<=.9*b) size=Math.min(64,size*2)
        } else if(policy===2) size=[1,2,4,8,16,32,64].filter(s=>mem(s)<=.9*b).at(-1)
        if(old!==size) lows=0
        return ["t"+(t+1)+" · b="+old,peak,peak>b]
      })
      return [[["Over budget",failed+" / 10"],["Next group",size],["Next passes",64/size]],bars,"GiB",
        "The load jumps at interval 4 and falls at 7. Fixed state costs 2 GiB. Forecasts reuse the previous cost. A failed interval counts as lost work. Compare how quickly each policy adapts."]
    }
  }
}

// Illustrative live storage in decimal GB. Each row is a snapshot, not a measured peak.
const stages = ["Ready", "Forward", "Loss", "Backward", "Update", "Clear"]
const categories = ["Weights", "Inputs and activations", "Gradients", "Adam moments", "Workspace"]
function cycleSnapshot(stage, later, budget) {
  const values = [2, [0,5,5,2,0,0][stage], [0,0,0,2,2,0][stage],
    later || stage >= 4 ? 4 : 0, stage === 4 ? 1 : 0]
  const notes = [
    later ? "Adam keeps the two running estimates from the last update." : "Only the model weights are present. Adam has no history yet.",
    "Inputs and intermediate results occupy 5 GB. The model uses them to make predictions.",
    "The loss compares predictions with targets. Its own scalar storage is negligible at this scale. Saved values remain available.",
    "As backward progresses, 3 GB of saved values have been released in this snapshot. Gradients occupy 2 GB.",
    (later ? "Adam updates its existing estimates." : "Adam creates its two running estimates.") + " The update also needs a temporary 1 GB workspace.",
    "The workspace is gone. Clearing the gradients releases their storage. Adam keeps its 4 GB of history for the next forward pass."
  ]
  const total = values.reduce((x,y) => x+y,0)
  return {values,total,delta:budget-total,note:notes[stage]}
}
function mountCycle(figure) {
  figure.innerHTML = `<small>Interactive model · illustrative GB</small>
    <h3>Follow the memory through one update</h3>
    <div class="cycle-options">
      <label>Training step<select id="iteration"><option>First step</option><option>Later step</option></select></label>
      <label>Device budget <output for="budget"></output><input type="range" min="6" max="14" value="10" id="budget"></label>
    </div>
    <div class="stage-list" role="group" aria-label="Select a snapshot">${stages.map((s,i)=>'<button type="button" aria-pressed="false">'+(i+1)+' · '+s+'</button>').join("")}</div>
    <div class="reading" aria-live="polite" aria-atomic="true"></div>
    <div class="cycle-actions"><button type="button">← Previous</button><button type="button">Reset</button><button type="button">Next →</button></div>
    <figcaption>Try a 10 GB budget. Select Forward, then switch from First step to Later step. You can inspect every snapshot, even after a simulated failure.</figcaption>`
  const select = figure.querySelector("select")
  const budget = figure.querySelector("input")
  const buttons = figure.querySelectorAll(".stage-list button")
  const [back,reset,next] = figure.querySelectorAll(".cycle-actions button")
  let stage = 0
  function render() {
    const limit = Number(budget.value)
    const snapshots = stages.map((_,i)=>cycleSnapshot(i,select.selectedIndex===1,limit))
    const {values,total,delta,note} = snapshots[stage]
    const first = snapshots.findIndex(s=>s.delta < 0)
    figure.querySelector("output").value = limit+" GB"
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===stage)))
    back.disabled = stage===0
    next.disabled = stage===stages.length-1
    const scale = 100/14
    const segments = values.map((value,i)=>'<i class="piece p'+i+'" style="width:'+value*scale+'%"></i>').join("")
    const ledger = values.map((v,i)=>'<li><i class="piece p'+i+'"></i>'+categories[i]+'<b>'+v+' GB</b></li>').join("")
    const status = first<0 ? "All snapshots fit" : "First excess at "+stages[first]
    figure.querySelector(".reading").innerHTML = `<div class="stats">
      <div>${stages[stage]}<strong>${total} GB live</strong></div>
      <div>${delta<0?"Over budget":"Space left"}<strong>${Math.abs(delta)} GB</strong></div>
      <div>Whole step<strong>${status}</strong></div></div>
      <div class="memory-strip" aria-hidden="true">${segments}<b style="left:${limit*scale}%"></b></div>
      <small>0–14 GB · vertical line marks the budget</small>
      <ul class="ledger">${ledger}</ul><p>${note}</p>`
  }
  buttons.forEach((button,i)=>button.addEventListener("click",()=>{stage=i;render()}))
  select.addEventListener("change",render)
  budget.addEventListener("input",render)
  back.addEventListener("click",()=>{stage=Math.max(0,stage-1);render()})
  next.addEventListener("click",()=>{stage=Math.min(stages.length-1,stage+1);render()})
  reset.addEventListener("click",()=>{stage=0;select.selectedIndex=0;budget.value="10";render()})
  render()
}

function mount(figure) {
  if (figure.dataset.lab==="cycle") return mountCycle(figure)
  const model=models[figure.dataset.lab]
  const controls=model.fields.map(([label,lo,hi,val,step=1],i)=>{
    const id="param-"+i
    return '<label for="'+id+'">'+label+(Array.isArray(lo)?
      '<select id="'+id+'">'+lo.map((v,k)=>'<option value="'+k+'">'+v+'</option>').join("")+'</select>':
      '<output for="'+id+'"></output><input id="'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+val+'">')+'</label>'
  })
  figure.innerHTML='<small>Interactive model</small><h3>'+model.title+'</h3><form>'+controls.join("")+'<button type="reset">Reset</button></form><div class="result" aria-live="polite"></div>'
  const form=figure.querySelector("form")
  function render() {
    const values=Array.from(form.querySelectorAll("input,select"),node=>{
      const output=node.parentNode.querySelector("output")
      if(output) output.value=node.value
      return Number(node.value)
    })
    const [stats,bars,unit,note,plot=""]=model.run(...values)
    const max=Math.max(1,...bars.map(row=>row[1]))
    figure.querySelector(".result").innerHTML='<div class="stats">'+stats.map(([name,value])=>'<div>'+name+'<strong>'+value+'</strong></div>').join("")+'</div>'+plot+
      bars.map(([name,value,failed])=>'<div class="measure"><span>'+name+'</span><span class="rail"><i style="width:'+100*value/max+'%"></i></span><span>'+fmt(value)+' '+unit+(failed?' · OOM':'')+'</span></div>').join("")+
      '<p>'+note+'</p>'
  }
  form.addEventListener("input",render)
  form.addEventListener("reset",()=>requestAnimationFrame(render))
  render()
}
document.querySelectorAll("[data-lab]").forEach(mount)

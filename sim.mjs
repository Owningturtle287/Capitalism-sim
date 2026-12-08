export function createWorld(seed=1729, population=48){
  const W=96,H=96,goods=['food','wood','stone','tools'], recipes={farm:{out:'food',rate:5,inputs:{}},lumber:{out:'wood',rate:3,inputs:{}},quarry:{out:'stone',rate:2,inputs:{}},workshop:{out:'tools',rate:1,inputs:{wood:1,stone:1}}};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const s={version:1,seed:seed>>>0,rng:seed>>>0,day:0,W,H,tiles:[],people:[],firms:[],buildings:[],tribes:[],prices:[],history:[],events:[],transactions:[],nextId:1,tax:0.08,issued:0,output:0,births:0,deaths:0};
  function rand(){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
  function normal(){return Math.sqrt(-2*Math.log(Math.max(rand(),1e-9)))*Math.cos(2*Math.PI*rand())}
  const inv=()=>({food:0,wood:0,stone:0,tools:0});
  const id=()=>s.nextId++;
  const tile=(x,y)=>s.tiles[y*W+x];
  const log=(text)=>{s.events.unshift({day:s.day,text});s.events.length=Math.min(80,s.events.length)};
  const issue=(a,n)=>{a.cash+=n;s.issued+=n};
  function pay(a,b,n,kind){n=Math.max(0,Math.round(n));if(a.cash<n)return false;a.cash-=n;b.cash+=n;if(n){s.transactions.unshift({day:s.day,from:a.name,to:b.name,amount:n,kind});s.transactions.length=Math.min(150,s.transactions.length)}return true}
  const names=['Ari','Mira','Rowan','Noah','Lena','Iris','Jude','Nia','Emil','Tess','Theo','Ada','Silas','Mae','Elio','Sage','June','Finn','Milo','Rhea'];
  const surnames=['Reed','Stone','River','Ash','Vale','Hill','Brooks','Wren','Oak','Moss'];
  const centers=[[25,26],[69,65],[26,73]];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const river=47+8*Math.sin(y/15)+4*Math.sin(y/6), water=Math.abs(x-river)<2.6;const n=rand(), terrain=water?'water':n<.15?'forest':n<.21?'rock':'grass';s.tiles.push({terrain,fertility:water?0:clamp(.45+rand()*.55,0,1),stock:terrain==='forest'?35:terrain==='rock'?50:terrain==='grass'?15:0,owner:null,building:null})}
  for(let i=0;i<centers.length;i++){const [x,y]=centers[i];s.tribes.push({id:i,name:['Willow','Redstone','Greenhaven'][i],x,y,cash:0,inventory:inv(),color:['#e9bd76','#a1c7e7','#d1a4dd'][i],knowledge:0,phase:'Foraging'});s.prices.push({food:100,wood:180,stone:230,tools:650});}
  function place(t,kind,owner){for(let r=0;r<20;r++)for(let k=0;k<35;k++){let x=t.x+Math.round((rand()*2-1)*r),y=t.y+Math.round((rand()*2-1)*r);if(x<1||y<1||x>=W-1||y>=H-1)continue;const z=tile(x,y);if(z.terrain==='water'||z.building!==null)continue;const b={id:id(),tribe:t.id,kind,x,y,owner};z.owner=owner;z.building=b.id;s.buildings.push(b);return b}return null}
  function citizen(t,age=18+Math.floor(rand()*37),parents=[]){
    const traits={};for(const k of ['O','C','E','A','N'])traits[k]=clamp(.5+normal()*.19,0,1);
    const p={id:id(),tribe:t.id,name:names[Math.floor(rand()*names.length)]+' '+surnames[Math.floor(rand()*surnames.length)],age,iq:Math.round(clamp(100+15*normal(),55,145)),traits,skill:.12+rand()*.26,education:0,risk:rand(),cash:0,inventory:inv(),health:100,hunger:0,energy:85,social:65,home:null,job:null,action:'Settling',x:t.x,y:t.y,parents,alive:true,earned:0,children:0};
    s.people.push(p);p.home=place(t,'home',p.id)?.id??null;p.inventory.food=age>=16?3:0;return p
  }
  for(let i=0;i<population;i++){let p=citizen(s.tribes[i%3]);issue(p,1600+Math.floor(rand()*900));}
  function trade(buyer,seller,g,q,price){q=Math.min(Math.floor(q),seller.inventory[g],Math.floor(buyer.cash/(price+Math.round(price*s.tax))));if(q<=0||buyer===seller)return 0;const tax=q*Math.round(price*s.tax);if(!pay(buyer,seller,q*price,'Purchase '+g))return 0;pay(buyer,s.tribes[buyer.tribe],tax,'Sales tax');buyer.inventory[g]+=q;seller.inventory[g]-=q;return q}
  function market(buyer,g,q){const prices=s.prices[buyer.tribe];const local=[...s.firms,...s.people].filter(a=>a!==buyer&&a.tribe===buyer.tribe&&a.alive!==false&&a.inventory[g]>(g==='food'&&a.alive?2:0));local.sort((a,b)=>b.inventory[g]-a.inventory[g]||a.id-b.id);let got=0;for(const a of local){const reserve=g==='food'&&a.alive?2:0;got+=trade(buyer,a,g,Math.min(q-got,a.inventory[g]-reserve),prices[g]);if(got>=q)break}return got}
  function found(p,kind){const t=s.tribes[p.tribe];if(p.cash<1400||p.inventory.wood<3||p.inventory.stone<2||!recipes[kind])return false;const b=place(t,kind,p.id);if(!b)return false;const f={id:id(),tribe:t.id,name:p.name.split(' ')[1]+' '+kind,kind,owner:p.id,building:b.id,cash:0,inventory:inv(),wage:100,workers:[],produced:0,days:0};p.inventory.wood-=3;p.inventory.stone-=2;pay(p,f,900,'Business investment');s.firms.push(f);log(p.name+' founded a '+kind+' business');return true}
  function daily(){
    s.day++;s.output=0;
    const alive=s.people.filter(p=>p.alive), adults=alive.filter(p=>p.age>=16);
    for(const t of s.tribes){const pop=alive.filter(p=>p.tribe===t.id);const surplus=pop.reduce((n,p)=>n+p.inventory.food,0)+s.firms.filter(f=>f.tribe===t.id).reduce((n,f)=>n+f.inventory.food,0);const pr=s.prices[t.id];for(const g of goods){let stock=pop.reduce((n,p)=>n+p.inventory[g],0)+s.firms.filter(f=>f.tribe===t.id).reduce((n,f)=>n+f.inventory[g],0);let target=pop.length*(g==='food'?3:g==='tools'?.35:1);pr[g]=Math.round(clamp(pr[g]*(1+clamp((target-stock)/Math.max(1,target),-.8,1)*.035),g==='food'?45:80,g==='tools'?1800:900))}if(surplus>pop.length*2)t.knowledge+=.12;if(t.knowledge>2&&t.phase==='Foraging'){t.phase='Agriculture';log(t.name+' developed agriculture')}if(s.firms.some(f=>f.tribe===t.id))t.phase='Market town';}
    const order=adults.map(p=>[rand(),p]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
    for(const f of s.firms){f.workers=[];f.days++;f.produced=0;const rec=recipes[f.kind];for(const [g,q] of Object.entries(rec.inputs))if(f.inventory[g]<q*3)market(f,g,q*3-f.inventory[g]);if(f.cash>f.wage*5)f.wage=Math.min(160,f.wage+1);else f.wage=Math.max(60,f.wage-2)}
    for(const p of order){
      const t=s.tribes[p.tribe],a=p.traits;p.job=null;p.energy=clamp(p.energy+25,0,100);p.social=clamp(p.social-5,0,100);
      if(p.inventory.food<1)market(p,'food',2);
      if(p.hunger>40||p.inventory.food<2){p.action='Foraging';const n=2+Math.floor(rand()*2);p.inventory.food+=n;s.output+=n;}
      else{
        const jobs=s.firms.filter(f=>f.tribe===p.tribe&&f.workers.length<4&&f.cash>=f.wage&&Object.entries(recipes[f.kind].inputs).every(([g,q])=>f.inventory[g]>=q));jobs.sort((a,b)=>b.wage-a.wage||a.id-b.id);
        const f=jobs[0], entrepreneurship=.018*(.6+a.O+a.C)*(1.25-a.N)*(.6+p.risk);
        if(t.knowledge>2&&p.cash>=2200&&p.health>60&&rand()<entrepreneurship&&!s.firms.some(f=>f.owner===p.id)){
          for(const g of ['wood','stone'])market(p,g,Math.max(0,(g==='wood'?3:2)-p.inventory[g]));
          const kinds=Object.keys(recipes).filter(k=>k!=='workshop'||t.knowledge>7);kinds.sort((a,b)=>s.firms.filter(f=>f.tribe===t.id&&f.kind===a).length-s.firms.filter(f=>f.tribe===t.id&&f.kind===b).length);p.action=found(p,kinds[0])?'Starting business':'Planning'; 
        }else if(f&&rand()<.4+a.C*.35){
          const rec=recipes[f.kind];if(pay(f,p,f.wage,'Wage')){p.earned+=f.wage;f.workers.push(p.id);p.job=f.id;p.action='Working: '+f.kind;for(const [g,q] of Object.entries(rec.inputs))f.inventory[g]-=q;const factor=clamp(.7+p.skill*.45+a.C*.25+(p.iq-100)*.002*(f.kind==='workshop'?2:1)+normal()*.12,.45,1.65);const n=Math.max(1,Math.round(rec.rate*factor));f.inventory[rec.out]+=n;f.produced+=n;s.output+=n;p.skill=clamp(p.skill+.002*(.8+(p.iq-70)/100),0,1);const b=s.buildings.find(b=>b.id===f.building);p.x=b.x;p.y=b.y;}
        }else if(p.social<35&&rand()<a.E){p.action='Socializing';p.social=90;const other=adults.find(o=>o!==p&&o.tribe===p.tribe&&o.inventory.food<1);if(other&&p.inventory.food>3&&rand()<a.A){p.inventory.food--;other.inventory.food++}}
        else if(t.knowledge>2&&rand()<.06*a.O&&p.energy>50){p.action='Learning';p.education+=.02;p.skill=clamp(p.skill+.005*(.8+(p.iq-70)/100),0,1);t.knowledge+=.12;}
        else {let g=p.inventory.wood<4&&rand()<.40?'wood':p.inventory.stone<3&&rand()<.35?'stone':'food';let n=g==='food'?(t.knowledge>2?4:2):2;p.action=g==='food'?(t.knowledge>2?'Farming':'Gathering'):g==='wood'?'Cutting wood':'Quarrying';let z=null;for(let k=0;k<45;k++){const x=clamp(t.x+Math.floor(rand()*17)-8,0,W-1),y=clamp(t.y+Math.floor(rand()*17)-8,0,H-1),q=tile(x,y);if(q.stock>=n&&q.terrain===(g==='wood'?'forest':g==='stone'?'rock':'grass')){z=q;p.x=x;p.y=y;break}}if(z){z.stock-=n;p.inventory[g]+=n;s.output+=n}}
      }
      p.energy=clamp(p.energy-20,0,100);
    }
    for(const p of alive){if(p.age<16){p.action='Childhood';const parent=s.people.find(o=>o.alive&&p.parents.includes(o.id)&&o.inventory.food>1);if(parent){parent.inventory.food--;p.inventory.food++}}if(p.inventory.food<1)market(p,'food',1);if(p.inventory.food>=1){p.inventory.food--;p.hunger=Math.max(0,p.hunger-15);p.health=Math.min(100,p.health+1)}else{p.hunger=Math.min(100,p.hunger+22);p.health=Math.max(0,p.health-6)}p.age+=1/365;if(p.health<=0||p.age>85+rand()*12){p.alive=false;s.deaths++;const heir=s.people.find(o=>o.alive&&o.parents.includes(p.id))||s.tribes[p.tribe];pay(p,heir,p.cash,'Inheritance');for(const g of goods){heir.inventory[g]+=p.inventory[g];p.inventory[g]=0}for(const f of s.firms)if(f.owner===p.id)f.owner=heir.id;for(const b of s.buildings)if(b.owner===p.id){b.owner=heir.id;tile(b.x,b.y).owner=heir.id}log(p.name+' died');}}
    for(const t of s.tribes){const group=alive.filter(p=>p.alive&&p.tribe===t.id&&p.age>=19&&p.age<42&&p.health>75&&p.inventory.food>=3);if(group.length>=2&&s.people.length<600&&rand()<group.length*.0015){const p=group[Math.floor(rand()*group.length)],q=group.find(a=>a!==p);const c=citizen(t,0,[p.id,q.id]);p.children++;q.children++;s.births++;log(c.name+' was born in '+t.name)}}
    if(s.day%7===0){for(const f of s.firms){const owner=s.people.find(p=>p.id===f.owner&&p.alive);if(owner&&f.cash>2500)pay(f,owner,Math.floor((f.cash-2500)*.2),'Owner distribution');}for(const t of s.tribes){const poor=alive.filter(p=>p.alive&&p.tribe===t.id&&p.cash<100);for(const p of poor)if(t.cash>=100)pay(t,p,100,'Relief')}}
    for(let i=s.day%7;i<s.tiles.length;i+=7){const z=s.tiles[i],max=z.terrain==='grass'?15:z.terrain==='forest'?35:0;if(max&&z.stock<max)z.stock=Math.min(max,z.stock+2)}
    if(s.day%7===0||s.day===1){s.history.push({day:s.day,population:s.people.filter(p=>p.alive).length,food:s.people.reduce((n,p)=>n+p.inventory.food,0)+s.firms.reduce((n,f)=>n+f.inventory.food,0),firms:s.firms.length,price:s.prices.reduce((n,p)=>n+p.food,0)/3,output:s.output});if(s.history.length>300)s.history.shift()}
  }
  function restore(data){if(!data||data.version!==1||data.W!==W||data.H!==H||data.tiles?.length!==W*H||!Array.isArray(data.people)||!Array.isArray(data.firms)||!Array.isArray(data.tribes))throw Error('Invalid save');Object.assign(s,data)}
  function audit(){const accounts=[...s.people,...s.firms,...s.tribes];return {money:accounts.reduce((n,a)=>n+a.cash,0),issued:s.issued,valid:accounts.every(a=>Number.isInteger(a.cash)&&a.cash>=0&&goods.every(g=>Number.isInteger(a.inventory[g])&&a.inventory[g]>=0))}}
  return {state:s,daily,restore,audit};
}

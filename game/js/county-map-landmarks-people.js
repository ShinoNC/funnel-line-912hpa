"use strict";
/* FUNNEL LINE: 912 hPa — open-world storm rescue.
   Cross a 10 km county on foot or by truck. A black funnel is on the
   ground and its forecast wind band is drawn on your map: every route
   trades distance against exposure. Six named people are trapped —
   a dead school bus, a farmhouse, a lookout tower — walk them to the
   truck, drive them to the storm cellar. 5 storm cells, 27 tasks. */
const cv=document.getElementById('cv');let ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,RENDER_SCALE=1,frameEMA=16,frameCount=0;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1)*RENDER_SCALE;W=innerWidth;H=innerHeight;
 cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);resize();
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
let seed=912;function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
function rr(a,b){return a+rnd()*(b-a);}
function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}

/* ---------- world: 6400x6400 units = 10 km county ---------- */
const WORLD=6400,KM=640;
const ROADS_V=[700,1900,3200,4500,5700],ROADS_H=[800,2000,3200,4400,5600];
const LANDMARKS=[
 {n:'WATER TOWER',t:'tower',x:3480,y:1250},{n:'GRAIN SILO',t:'silo',x:4780,y:2050},
 {n:'LOOKOUT',t:'lookout',x:1050,y:4700},{n:'DINER',t:'diner',x:3520,y:3250},
 {n:'CHURCH',t:'church',x:2180,y:3150},{n:'MOTEL',t:'motel',x:4780,y:4420},
 {n:'WINDMILL',t:'windmill',x:5750,y:1150},{n:'RADIO MAST',t:'mast',x:1150,y:1050},
 {n:'TOWN HALL CELLAR',t:'hall',x:2920,y:3680},{n:'FAIRGROUND',t:'fair',x:5050,y:3350},
 {n:'DEPOT',t:'depot',x:2220,y:4480},{n:'BRIDGE',t:'bridge',x:3200,y:5600}];
const SHELTER={x:2920,y:3680};
const PEOPLE=[
 {id:'MARA',role:'bus driver',place:'dead school bus',x:2850,y:3080,coat:'#E11D48',hat:'#F8FAFC',skin:'#8d5524',cell:1},
 {id:'ELIAS',role:'fire lookout',place:'lookout tower',x:1050,y:4780,coat:'#0D9488',hat:'#FACC15',skin:'#f1c27d',cell:1},
 {id:'JUNE',role:'farmer',place:'farmhouse porch',x:4720,y:2620,coat:'#9333EA',hat:'#FDE047',skin:'#5c3a21',cell:2},
 {id:'TOMAS',role:'cook',place:'diner roof',x:3580,y:3180,coat:'#F8FAFC',hat:'#f2efe8',skin:'#c68642',cell:2},
 {id:'PRIYA',role:'radio tech',place:'radio mast',x:1210,y:1120,coat:'#2563EB',hat:'#FB923C',skin:'#8d5524',cell:3},
 {id:'SAM',role:'grandpa',place:'windmill farm',x:5680,y:1230,coat:'#22C55E',hat:'#5a3d22',skin:'#ffdbac',cell:3}];
/* each survivor walks at their own pace and talks: trapped calls,
   escort chatter, and panic lines when the wind gets on them */
const NPC={MARA:{spd:1.28,pitch:340,debrisKg:120,debris:'bus wreckage'},
 ELIAS:{spd:1.03,pitch:210,debrisKg:60,debris:'fence + branches'},
 JUNE:{spd:1.38,pitch:380,debrisKg:140,debris:'porch roof'},
 TOMAS:{spd:1.18,pitch:260,debrisKg:90,debris:'diner sign'},
 PRIYA:{spd:1.43,pitch:420,debrisKg:180,debris:'mast cables'},
 SAM:{spd:.90,pitch:180,debrisKg:75,debris:'windmill blades'}};
/* debris weight is the winch puzzle: heavy wreckage reels slowly and
   loads the cable faster, light debris comes in quick */
const BARKS={
 MARA:{trapped:['Bus is dead \u2014 hurry!','Engine fire! Over here!'],
  following:['Right behind you!','Watch the debris!'],
  panic:['It is right there!','Do not stop!']},
 ELIAS:{trapped:['Tower is swaying bad!','Down here, quick!'],
  following:["Tower's coming apart!",'Mind the fence line.'],
  panic:['Wind has me!','Keep moving!']},
 JUNE:{trapped:['Porch roof is lifting!','Over here \u2014 hurry!'],
  following:['I can keep up.','Watch the ditch!'],
  panic:['It is turning this way!','Run!']},
 TOMAS:{trapped:['Roof is peeling off!','Up here!'],
  following:['Coming, coming!','Diner can wait.'],
  panic:['Debris everywhere!','Go, go!']},
 PRIYA:{trapped:['Mast is coming down!','Here \u2014 by the mast!'],
  following:['Radio says veer soon.','Stay low!'],
  panic:['Core is close!','Move!']},
 SAM:{trapped:['Windmill is spinning wild!','Over here, son.'],
  following:['Slow but coming.','Mind my cane.'],
  panic:['Lord, that roar!','Hold on to me!']}};
/* 27 tasks across 5 cells: rescues are the core, probes/warnings/supply fill the county */
const CELLS=[
 {name:'CELL 1 — FIRST TOUCHDOWN',hpa:964,wind:120,time:420,fx:600,fy:1500,tx:5600,ty:2400,
  tasks:[['rescue','MARA'],['probe',1900,3200,'DEPLOY PROBE — HWY 9'],['warn',2180,3150,'WARN THE CHURCH'],['rescue','ELIAS'],['supply',2220,4480,'GRAB MEDKITS — DEPOT']]},
 {name:'CELL 2 — RAIN-WRAPPED',hpa:948,wind:150,time:420,fx:500,fy:4200,tx:5800,ty:3000,
  tasks:[['rescue','JUNE'],['rescue','TOMAS'],['probe',4500,3200,'DEPLOY PROBE — EAST RD'],['warn',4780,4420,'WARN THE MOTEL'],['supply',3520,3250,'GRAB WATER — DINER']]},
 {name:'CELL 3 — THE LONG TRACK',hpa:931,wind:185,time:480,fx:400,fy:900,tx:5900,ty:5200,
  tasks:[['rescue','PRIYA'],['rescue','SAM'],['probe',700,3200,'DEPLOY PROBE — WEST RD'],['warn',5050,3350,'WARN THE FAIRGROUND'],['supply',4780,2050,'GRAB FUEL — SILO'],['probe',5700,4400,'DEPLOY PROBE — SE CORNER']]},
 {name:'CELL 4 — NIGHT CELL',hpa:918,wind:170,time:450,fx:5900,fy:800,tx:600,ty:4800,night:true,
  tasks:[['rescue','MARA'],['rescue','JUNE'],['rescue','ELIAS'],['probe',3200,5600,'DEPLOY PROBE — BRIDGE'],['warn',3480,1250,'WARN WATER TOWER CREW']]},
 {name:'CELL 5 — 912 hPa',hpa:912,wind:205,time:510,fx:300,fy:3200,tx:6100,ty:3200,
  tasks:[['rescue','TOMAS'],['rescue','PRIYA'],['rescue','SAM'],['probe',3200,3200,'DEPLOY PROBE — TOWN CENTER'],['warn',2180,3150,'WARN THE CHURCH'],['supply',2220,4480,'GRAB MEDKITS — DEPOT']]}];
const TOTAL_TASKS=CELLS.reduce((s,c)=>s+c.tasks.length,0); /* 27 */
const UPGRADES=[
 {id:'engine',n:'V8 ENGINE',d:'+25% truck speed',cost:350},
 {id:'tires',n:'MUD TIRES',d:'fields barely slow you',cost:300},
 {id:'armor',n:'STORM PLATING',d:'ALL damage + tow fee halved',cost:400},
 {id:'radio',n:'DOPPLER RADIO',d:'forecast band narrows',cost:350},
 {id:'seats',n:'CREW CAB',d:'carry 3 · winch reels +35%',cost:450},
 {id:'lights',n:'LIGHT BAR',d:'see farther at night',cost:150}];

/* fields / trees / bales — deterministic county dressing */
const FIELDS=[];{const cols=['#E0B95E','#D9AE52','#6FA653','#5C9448','#E8C86E','#7DB45C','#E0B95E','#6FA653'];
 for(let gx=0;gx<8;gx++)for(let gy=0;gy<8;gy++)FIELDS.push({x:gx*800,y:gy*800,w:800,h:800,c:cols[(gx*3+gy*5)%8],row:(gx+gy)%2});}
const TREES=[];for(let i=0;i<300;i++){const x=rr(80,WORLD-80),y=rr(80,WORLD-80);
 if(ROADS_V.some(r=>Math.abs(x-r)<155)||ROADS_H.some(r=>Math.abs(y-r)<155))continue;
 if(LANDMARKS.some(l=>dist(x,y,l.x,l.y)<300))continue;
 if(dist(x,y,2750,3000)<380||dist(x,y,3200,3680)<340)continue;
 if(PEOPLE.some(q=>dist(x,y,q.x,q.y)<280))continue;
 if(x>880&&x<1480&&y>4480&&y<5020)continue; /* lookout clearing */
 if(x>2250&&x<3250&&y>2850&&y<3550)continue; /* town center clearing */
 TREES.push({x,y,s:rr(.80,1.60),ph:rr(0,6.28),rot:(hash(i*37+5)-.5)*.10,sx:.85+hash(i*41+7)*.33,tone:hash(i*43+11),c:['#2E4A3F','#33523f','#3F5C40','#2B412D'][i%4]});}
/* woodland belts: clustered canopy masses at mixed scales, never a row */
const WOODS=[];
{const centers=[[820,4520],[1450,4520],[1680,4820],[620,4920],[2350,1350],[980,2250],
 [4050,1250],[5250,2450],[2550,5250],[4750,5250],[1250,3650],[5450,3650],
 [3650,4650],[2450,650],[5550,650],[650,650]];
 for(let ci=0;ci<centers.length;ci++){const[cx,cy]=centers[ci],blobs=[];
  for(let i=0;i<46;i++){const a=hash(ci*97+i*13)*6.283,r=Math.pow(hash(ci*57+i*7),.6)*430;
   const bx=cx+Math.cos(a)*r*1.25,by=cy+Math.sin(a)*r*.62;
   if(dist(bx,by,1050,4680)<560)continue; /* lookout clearing */
   if(bx>950&&bx<1850&&by>4550)continue; /* trail + truck yard open */
   if(ROADS_V.some(r=>Math.abs(bx-r)<125)||ROADS_H.some(r=>Math.abs(by-r)<125))continue;
   if(dist(bx,by,1980,4760)<210)continue; /* wreck clearing */
   if(bx>720&&bx<1780&&by>4740)continue; /* people yard stays open */
   blobs.push({x:bx,y:by,r:24+hash(ci*31+i*17)*66,tone:hash(ci*71+i*3),rot:hash(ci*41+i*19)*3.14,sx:.72+hash(ci*43+i*23)*.75,sy:.58+hash(ci*47+i*29)*.62,pine:hash(ci*53+i*31)>.62});}
  blobs.sort((a,b)=>a.y-b.y);WOODS.push({x:cx,y:cy,blobs});}}
TREES.push({x:520,y:4630,s:.92,ph:1.2,rot:-.07,sx:.84,tone:.15,c:'#4c7a3a'},
 {x:530,y:4980,s:.78,ph:5.3,rot:.09,sx:1.18,tone:.9,c:'#6fa34a'});
const SHRUBS=[];for(let i=0;i<170;i++){const x=rr(90,WORLD-90),y=rr(90,WORLD-90);
 if(ROADS_V.some(r=>Math.abs(x-r)<125)||ROADS_H.some(r=>Math.abs(y-r)<125))continue;
 if(x>720&&x<1780&&y>4740)continue;
 if(dist(x,y,1980,4760)<190)continue;
 SHRUBS.push({x,y,r:rr(17,38),tone:hash(i*7)});}
for(let i=0;i<26;i++){const x=760+hash(i*13)*940,y=4560+hash(i*17)*190;
 if(x>910&&x<1200)continue;
 SHRUBS.push({x,y,r:20+hash(i*19)*26,tone:hash(i*23)});}
const BALES=[];for(let i=0;i<140&&BALES.length<90;i++){const x=rr(150,WORLD-150),y=rr(150,WORLD-150);
 if(ROADS_V.some(r=>Math.abs(x-r)<140)||ROADS_H.some(r=>Math.abs(y-r)<140))continue;
 if(x>820&&x<1780&&y>4450&&y<5080)continue; /* lookout yard stays clear */
 BALES.push({x,y,r:rr(16,26)});}
const HOUSES=[];for(let i=0;i<46;i++){const x=rr(250,WORLD-250),y=rr(250,WORLD-250);
 if(ROADS_V.some(r=>Math.abs(x-r)<215)||ROADS_H.some(r=>Math.abs(y-r)<215))continue;
 if(LANDMARKS.some(l=>dist(x,y,l.x,l.y)<300))continue;
 if(x>900&&x<1900&&y>4400&&y<5200)continue;
 if(x>2250&&x<3900&&y>2750&&y<3950)continue;
 HOUSES.push({x,y,w:rr(190,260),h:rr(150,205),c:['#BEB5A2','#a89e8c','#785A43','#9aa5a0'][i%4],roof:['#6E433A','#47525E','#3d4a55','#5d4038'][i%4],seed:i*17+3});}
/* roadside dressing: poles, signs, crates, barrels, wrecks, fences */
const POLES=[];
for(const r of ROADS_V)for(let y=240;y<WORLD;y+=440){
 if(LANDMARKS.some(l=>dist(r+104,y,l.x,l.y)<380))continue;
 POLES.push({x:r+104,y,dir:'v'});}
for(const r of ROADS_H)for(let x=240;x<WORLD;x+=440){
 if(LANDMARKS.some(l=>dist(x,r-104,l.x,l.y)<380))continue;
 POLES.push({x,y:r-104,dir:'h'});}
const SIGNS=[{x:3740,y:3060,t:'HWY 9'},{x:2010,y:3070,t:'HWY 9'},{x:4610,y:3070,t:'EAST RD'},
 {x:810,y:3070,t:'WEST RD'},{x:3310,y:4270,t:'CELLAR RD'},{x:3310,y:1870,t:'NORTH RD'},
 {x:2010,y:4670,t:'LOOKOUT RD'},{x:5810,y:4270,t:'SE CORNER'}];
const CRATES=[{x:1980,y:4620,k:'probe'},{x:3720,y:3620,k:'medkit'},
 {x:3660,y:3380,k:'medkit'},{x:2280,y:4380,k:'fuel'},{x:4860,y:2180,k:'fuel'},
 {x:1640,y:5060,k:'medkit'},{x:4680,y:2740,k:'probe'}];
const BARRELS=[{x:3400,y:3420},{x:3452,y:3468},{x:980,y:5005},{x:2920,y:3300},{x:4750,y:4520},{x:2100,y:4560}];
const SCATTER=[];for(let i=0;i<660;i++){const x=rr(60,WORLD-60),y=rr(60,WORLD-60);
 SCATTER.push({x,y,a:rr(0,6.28),k:i%4,s:rr(.7,1.5)});}
/* flooded road stretches: standing water slows the truck, kills grip
   and throws spray — route choice is physical, not just on the map */
const FLOODS=[{x:3200,y:3560,w:156,h:470},{x:1900,y:2520,w:156,h:430},
 {x:3880,y:4400,w:540,h:156},{x:4500,y:1480,w:156,h:460},
 {x:1180,y:3200,w:500,h:156},{x:2520,y:5600,w:520,h:156}];
function inFlood(x,y){return FLOODS.some(f=>Math.abs(x-f.x)<f.w/2&&Math.abs(y-f.y)<f.h/2);}
/* scattered storm debris lying in fields and on road shoulders:
   driving through it is audible (wood / sheet metal / glass) and
   scrubs a little speed — the county floor fights back */
const GROUND_DEBRIS=[];
for(let i=0;i<195;i++){const vert=i%2===0;
 const road=(vert?ROADS_V:ROADS_H)[i%((vert?ROADS_V:ROADS_H).length)];
 const along=240+hash(i*37.7)*5920,
  off=(hash(i*41.3)>.5?1:-1)*(45+hash(i*39.1)*215);
 const x=vert?road+off:along,y=vert?along:road+off;
 if(Math.abs(x-3200)<260&&Math.abs(y-3300)<420)continue; /* town centre */
 GROUND_DEBRIS.push({x,y,a:hash(i*43.9)*3.14,s:19+hash(i*47.1)*19,
  k:['plank','sheet','glass'][i%3],cd:0});}
const WRECKS=[{x:3640,y:2900,a:.5,c:'#5b7a8c'},{x:1980,y:4760,a:-.16,c:'#c46a3a'},{x:4680,y:3060,a:1.2,c:'#6b7a4a'}];
/* giant background landmarks: grain elevators and wind turbines tower
   over the flat county, so every gameplay frame has a vertical anchor */
const ELEVATORS=[{x:2980,y:2540},{x:5250,y:2920},{x:1180,y:2580}];
const TURBINES=[{x:2120,y:4520,ph:0.6},{x:5250,y:1480,ph:2.1},
 {x:880,y:1420,ph:4.0},{x:4850,y:5050,ph:1.2},{x:3850,y:980,ph:3.3}];

/* ---------- state ---------- */
const G={screen:'title',cell:0,money:0,up:{},rescued:{},score:0,kmDriven:0,probes:0,warned:0,
 t:0,cellT:0,kmCell:0,callout:'',calloutT:0,shake:0,paused:false,mapOpen:false,help:false,report:null,
 player:null,truck:null,people:[],tasks:[],funnel:null,debris:[],dust:[],msg:'',msgT:0,shot:0,
 camOff:{x:0,y:0},camZoom:1,wrongWay:false,distHist:[],prompt:'',hitCd:0,sosT:0,stepT:0,route:[],
 flyers:[],skids:[],crosswind:0,windLat:0,tether:null,gustT:0,debrisCd:0,fullMsgT:0,fx:[],lightning:0,
 veer:{phase:'wait',t:0,next:24,ox:0,oy:0,tx:0,ty:0,fx0:0,fy0:0,dir:'EAST',count:0},
 trauma:0,traumaT:0,gust:{phase:'wait',t:5,x:0,y:0,ux:1,uy:0,id:'',hit:false},
 peakWind:0,peakExp:0,duckT:0,duck:1,buffetX:0,buffetY:0,buffetAmp:0,
 clatterCd:0,clatterN:0,debrisHits:0,notifyQ:[],notifyCur:null,
 footDebris:{phase:'wait',t:6,x:0,y:0,ux:1,uy:0,hit:false},debrisWarnN:0,debrisDodged:0,
 sndCd:{},sndStats:{played:0,suppressed:0},rideShake:0,passengerBadges:[],
 boardHold:0,boardId:'',boardN:0,groundDebrisHits:0,groundDebrisKind:'',yankMax:0,
 navAssist:true,signKm:0,signBonus:0,winchTension:0,winchInBand:0,winchSlips:0,
 winchX:0,winchY:0,winchSndT:0,steerLossT:0,steerLossDir:1,jerkX:0,jerkY:0,jerkT:0,
 winchSnapT:0,winchSnapX:0,winchSnapY:0,winchSnaps:0,camTilt:0,glassCrackT:0,sprayN:0,sparkN:0,subPulseHz:0,
 winchSurge:0,winchFeather:0,winchWasHolding:false,tireMode:'idle',tireGainVal:0,windProx:0,
 stallT:0,towN:0,lastTowFee:0,dmgFlashT:0,lastDmg:0,
 winchGust:{dx:1,dy:0,label:'▶',key:'d'},winchPull:{dx:-1,dy:0,label:'◀',key:'a'},
 winchDirT:0,winchDirChanges:0,winchCorrectSec:0,winchWrongSec:0,
 winchWeight:0,winchDragX:0,winchDragY:0,winchArmed:false,mapLabels:false,
 hazard:null,hazardCd:34,hazardN:0,hazardHits:0,routeChoice:'detour'};
function newRun(){G.cell=0;G.money=150;G.up={};G.rescued={};G.score=0;G.kmDriven=0;G.probes=0;G.warned=0;}
function startCell(ci){
 const c=CELLS[ci];G.cell=ci;G.cellT=c.time;G.screen='play';G.paused=false;G.mapOpen=false;
 G.truck={x:3200,y:SHELTER.y+260,a:-Math.PI/2,v:0,vx:0,vy:0,slip:0,flooded:false,hp:100,roll:0,rollKick:0,steerLoad:0,
  terrain:'road',gripCoef:1,susp:0,suspAmp:0};
 G.player={x:3200,y:SHELTER.y+260,a:-Math.PI/2,v:0,vx:0,vy:0,hp:100,inTruck:true,step:0};
 G.camOff={x:0,y:0};G.camZoom=1;G.prompt='';G.wrongWay=false;G.distHist=[];G.dust=[];G.debris=[];
 G.flyers=[];G.skids=[];G.crosswind=0;G.windLat=0;G.tether=null;G.gustT=0;G.debrisCd=0;G.fx=[];G.lightning=0;
 G.trauma=0;G.traumaT=0;G.gust={phase:'wait',t:5,x:0,y:0,ux:1,uy:0,id:'',hit:false};
 G.duckT=0;G.duck=1;G.buffetX=0;G.buffetY=0;G.buffetAmp=0;G.clatterCd=0;G.clatterN=0;G.debrisHits=0;
 G.notifyQ=[];G.notifyCur=null;G.callout='';G.calloutT=0;G.msg='';G.msgT=0;
 G.footDebris={phase:'wait',t:6,x:0,y:0,ux:1,uy:0,hit:false};G.debrisWarnN=0;G.debrisDodged=0;
 G.sndCd={};G.sndStats={played:0,suppressed:0};G.rideShake=0;G.passengerBadges=[];
 G.boardHold=0;G.boardId='';G.boardN=0;G.groundDebrisHits=0;G.groundDebrisKind='';G.yankMax=0;
 G.signKm=0;G.signBonus=0;G.winchTension=0;G.winchInBand=0;G.winchSlips=0;
 G.steerLossT=0;G.jerkX=0;G.jerkY=0;G.jerkT=0;
 G.winchSnapT=0;G.winchSnaps=0;G.camTilt=0;G.glassCrackT=0;G.sprayN=0;G.sparkN=0;
 G.winchSurge=0;G.winchFeather=0;G.winchWasHolding=false;G.tireMode='idle';G.tireGainVal=0;G.windProx=0;
 G.stallT=0;G.towN=0;G.lastTowFee=0;G.dmgFlashT=0;G.lastDmg=0;
 G.winchGust={dx:1,dy:0,label:'▶',key:'d'};
 G.winchPull={dx:-1,dy:0,label:'◀',key:'a'};
 G.winchDirT=0;G.winchDirChanges=0;G.winchCorrectSec=0;G.winchWrongSec=0;
 G.winchWeight=0;G.winchDragX=0;G.winchDragY=0;G.winchArmed=false;
 G.hazard=null;G.hazardCd=34;G.hazardHits=0;G.routeChoice='detour';
 G.veer={phase:'wait',t:0,next:24,ox:0,oy:0,tx:0,ty:0,fx0:0,fy0:0,dir:'EAST',count:0};
 G.peakWind=0;G.peakExp=0;G.kmCell=0;
 G.funnel={x:c.fx,y:c.fy,tx:c.tx,ty:c.ty,t:0,dur:c.time*0.92,r:255};
 G.tasks=c.tasks.map(t=>{if(t[0]==='rescue'){const p=PEOPLE.find(q=>q.id===t[1]);
   return{kind:'rescue',pid:t[1],x:p.x,y:p.y,label:'RESCUE '+t[1]+' — '+p.place.toUpperCase(),done:false,failed:false};}
  return{kind:t[0],x:t[1],y:t[2],label:t[3],done:false,failed:false};});
 G.people=G.tasks.filter(t=>t.kind==='rescue').map(t=>{const p=PEOPLE.find(q=>q.id===t.pid);
  return{...p,...NPC[p.id],x:p.x+rr(-30,30),y:p.y+rr(-20,20),state:'trapped',
   step:rr(0,6),wave:rr(0,6),bark:'',barkT:0,barkCd:rr(1.5,5),panic:0,curSpd:0,strain:0,stallT:0,tetherT:0,behind:0};});
 callout(c.name+'  ·  '+c.hpa+' hPa');say('Drive north to the orange SOS. Stop beside them and PULL against the gust arrow to winch them in, or E to walk them out.');
}
/* notifications queue sequentially: ONE banner on screen at a time,
   urgent alerts jump the queue but still wait their turn — banners
   never stack over the road */
function notify(kind,text2){
 const urgent=kind==='callout'&&/DOPPLER|VEERING|SHIFTING|GUST|DEBRIS|TAKEN|WRONG WAY|RE-ROUTE/.test(text2);
 const item={kind,text:text2,t:kind==='callout'?2.4:2.8,urgent};
 if(G.notifyCur&&G.notifyCur.text===text2)return;
 if(G.notifyQ.some(q=>q.text===text2))return;
 if(!G.notifyCur){G.notifyCur=item;syncNotify();return;}
 if(urgent){const i=G.notifyQ.findIndex(q=>!q.urgent);
  if(i<0)G.notifyQ.push(item);else G.notifyQ.splice(i,0,item);}
 else G.notifyQ.push(item);
 while(G.notifyQ.length>4){const i=G.notifyQ.findIndex(q=>!q.urgent);
  G.notifyQ.splice(i<0?0:i,1);}}
function syncNotify(){const cur=G.notifyCur;
 G.callout=cur&&cur.kind==='callout'?cur.text:'';
 G.calloutT=cur&&cur.kind==='callout'?cur.t:0;
 G.msg=cur&&cur.kind==='msg'?cur.text:'';
 G.msgT=cur&&cur.kind==='msg'?cur.t:0;}
function tickNotify(dt){if(!G.notifyCur){syncNotify();return;}
 if(G.prompt)return; /* actionable prompt owns the bottom pill */
 G.notifyCur.t-=dt;
 if(G.notifyCur.t<=0)G.notifyCur=G.notifyQ.shift()||null;
 syncNotify();}
/* UI warning sounds: one gate per warning type, 3 s cooldown, so a
   repeated WRONG WAY / DEBRIS alert cannot spam the soundscape */
function uiGate(kind){const now=G.t,last=G.sndCd[kind];
 if(last!==undefined&&now-last<3){G.sndStats.suppressed++;return false;}
 G.sndCd[kind]=now;G.sndStats.played++;return true;}
function warnBeep(kind,fr){if(!uiGate(kind))return;
 beep(fr||980,.13,'square',.11);
 setTimeout(()=>beep((fr||980)*.78,.16,'square',.10),140);}
function callout(s){notify('callout',s);
 if(/WRONG WAY/.test(s))warnBeep('wrongway',760);
 else if(/DEBRIS HIT|DEBRIS —/.test(s))warnBeep('debris',1180);
 else if(/GUST HIT|TAKEN BY/.test(s))warnBeep('gust',880);
 /* alerts duck the storm bed 30% so the warning cuts through */
 if(/DOPPLER|VEERING|SHIFTING|GUST|DEBRIS|TAKEN|SHIELD|CROSSWIND|RE-ROUTE/.test(s))
  G.duckT=Math.max(G.duckT||0,1.7);}
function say(s){notify('msg',s);}
function capacity(){return G.up.seats?3:2;}
function aboard(){return G.people.filter(p=>p.state==='aboard').length;}

/* ---------- audio: synthesized storm bed + event foley ---------- */
let AC=null,windGain=null,windFilter=null,rainGain=null,rainFilter=null,
    engOsc=null,engSub=null,engGain=null,engFilter=null,masterGain=null,
    rumbleOsc=null,rumbleGain=null,rumbleDrive=null,
    tireGain=null,tireFilter=null;
function noiseBuffer(brown){const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),
 d=buf.getChannelData(0);let last=0;
 for(let i=0;i<len;i++){const w=Math.random()*2-1;
  if(brown){last=(last+.02*w)/1.02;d[i]=last*3.4;}else d[i]=w*.55;}
 return buf;}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return;}
 try{AC=new(window.AudioContext||window.webkitAudioContext)();
 masterGain=AC.createGain();masterGain.gain.value=.9;masterGain.connect(AC.destination);
 /* wind: brown noise, band swept by proximity */
 const ws=AC.createBufferSource();ws.buffer=noiseBuffer(true);ws.loop=true;
 windFilter=AC.createBiquadFilter();windFilter.type='bandpass';
 windFilter.frequency.value=320;windFilter.Q.value=.7;
 windGain=AC.createGain();windGain.gain.value=0;
 ws.connect(windFilter).connect(windGain).connect(masterGain);ws.start();
 const lfo=AC.createOscillator(),lfoG=AC.createGain();
 lfo.frequency.value=.13;lfoG.gain.value=140;lfo.connect(lfoG).connect(windFilter.frequency);lfo.start();
 /* rain: white noise, muffled in the cab, bright on foot */
 const rs=AC.createBufferSource();rs.buffer=noiseBuffer(false);rs.loop=true;
 rainFilter=AC.createBiquadFilter();rainFilter.type='bandpass';
 rainFilter.frequency.value=2600;rainFilter.Q.value=.45;
 rainGain=AC.createGain();rainGain.gain.value=0;
 rs.connect(rainFilter).connect(rainGain).connect(masterGain);rs.start();
 /* engine: detuned saw + sub sine through a low-pass */
 engOsc=AC.createOscillator();engOsc.type='sawtooth';engOsc.frequency.value=58;
 engSub=AC.createOscillator();engSub.type='sine';engSub.frequency.value=29;
 engFilter=AC.createBiquadFilter();engFilter.type='lowpass';engFilter.frequency.value=340;
 engGain=AC.createGain();engGain.gain.value=0;
 engOsc.connect(engFilter);engSub.connect(engFilter);
 engFilter.connect(engGain).connect(masterGain);engOsc.start();engSub.start();
 /* funnel sub-bass drone: 30-60 Hz sine through a waveshaper whose
    drive rises as the funnel closes inside 3 km — felt, not just heard */
 rumbleOsc=AC.createOscillator();rumbleOsc.type='sine';rumbleOsc.frequency.value=30;
 rumbleDrive=AC.createWaveShaper();rumbleDrive.curve=driveCurve(0);
 rumbleGain=AC.createGain();rumbleGain.gain.value=0;
 rumbleOsc.connect(rumbleDrive).connect(rumbleGain).connect(masterGain);
 rumbleOsc.start();
 /* tire loop: one noise source whose band + gain follow the surface
    under the wheels — splash in standing water, a low mud churn on
    grass, a thin hiss on wet asphalt, a wobbling roar hydroplaning */
 const ts=AC.createBufferSource();ts.buffer=noiseBuffer(false);ts.loop=true;
 tireFilter=AC.createBiquadFilter();tireFilter.type='bandpass';
 tireFilter.frequency.value=900;tireFilter.Q.value=.8;
 tireGain=AC.createGain();tireGain.gain.value=0;
 ts.connect(tireFilter).connect(tireGain).connect(masterGain);ts.start();
 }catch(e){}}
function driveCurve(k){const n=256,c=new Float32Array(n);
 for(let i=0;i<n;i++){const x=i/(n-1)*2-1;
  c[i]=(1+k)*x/(1+k*Math.abs(x));}return c;}
function beep(fr,dur,type,vol){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();
 o.type=type||'sine';o.frequency.value=fr;g.gain.setValueAtTime(vol||.15,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);o.connect(g).connect(masterGain||AC.destination);
 o.start();o.stop(AC.currentTime+dur);}
function noiseHit(dur,freq,vol,type){if(!AC)return;const src=AC.createBufferSource();
 src.buffer=noiseBuffer(false);const f=AC.createBiquadFilter();f.type=type||'lowpass';
 f.frequency.value=freq;const g=AC.createGain();g.gain.setValueAtTime(vol,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);
 src.connect(f).connect(g).connect(masterGain);src.start();src.stop(AC.currentTime+dur);}
function chime(){beep(880,.25,'sine',.16);setTimeout(()=>beep(1318,.4,'sine',.16),130);}
function thunder(){if(!AC)return;noiseHit(1.8,140,.5);beep(42,1.6,'sine',.22);}
function thud(v){noiseHit(.28,220,.25+v*.5);beep(58,.3,'triangle',.2+v*.3);}
function doorSlam(){noiseHit(.16,900,.3,'bandpass');beep(120,.18,'square',.12);
 setTimeout(()=>noiseHit(.12,500,.35),90);}
function sosPing(){if(!uiGate('sos'))return;beep(1560,.14,'sine',.10);setTimeout(()=>beep(1560,.1,'sine',.07),180);}
function footstep(){noiseHit(.09,700,.10,'bandpass');}
function clickSnd(){beep(720,.07,'square',.08);}
function splashSnd(){noiseHit(.4,620,.16,'bandpass');}
function whooshSnd(){noiseHit(.55,980,.13,'bandpass');}
function crunchSnd(){noiseHit(.34,2400,.34,'highpass');noiseHit(.42,320,.42);
 beep(74,.34,'triangle',.30);setTimeout(()=>noiseHit(.2,1800,.22,'bandpass'),70);}
function screechSnd(){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(1180,AC.currentTime);
 o.frequency.exponentialRampToValueAtTime(640,AC.currentTime+.28);
 g.gain.setValueAtTime(.055,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.3);
 o.connect(g).connect(masterGain);o.start();o.stop(AC.currentTime+.32);}
function barkSnd(pitch){if(!AC)return;beep(pitch||300,.09,'triangle',.10);
 setTimeout(()=>beep((pitch||300)*1.28,.11,'triangle',.09),95);}
function probeSnd(){[660,990,1320].forEach((f,i)=>
 setTimeout(()=>beep(f,.16,'sine',.13),i*110));}
function warnSiren(){if(!uiGate('siren'))return;[0,1,2].forEach(i=>{
 setTimeout(()=>beep(620,.16,'square',.07),i*340);
 setTimeout(()=>beep(880,.16,'square',.07),i*340+170);});}
function rumblePad(strength,ms){try{const gp=navigator.getGamepads&&
 [...navigator.getGamepads()].find(g=>g&&g.vibrationActuator);
 if(gp)gp.vibrationActuator.playEffect('dual-rumble',
  {duration:ms||160,strongMagnitude:strength,weakMagnitude:strength*.7});}catch(e){}}
function veerAlarm(){if(!uiGate('veer'))return;G.duckT=Math.max(G.duckT||0,2.0);
 [0,1].forEach(i=>setTimeout(()=>{beep(1180,.14,'square',.16);
 setTimeout(()=>beep(880,.18,'square',.16),150);},i*420));}
/* debris foley by material: wood splinters crack, sheet metal
   clangs inharmonic, glass tinkles — a hit sounds like what it was */
function woodSplinterSnd(){noiseHit(.20,850,.32,'bandpass');
 noiseHit(.12,2600,.20,'highpass');beep(164,.16,'triangle',.20);
 setTimeout(()=>noiseHit(.10,1200,.22,'bandpass'),55);
 setTimeout(()=>noiseHit(.08,700,.16,'bandpass'),120);}
function metalClangSnd(){[587,1319,2217,3322].forEach((f,i)=>
 beep(f,.34-i*.05,'sine',.13-i*.02));
 noiseHit(.22,3400,.18,'highpass');beep(98,.30,'triangle',.16);}
function glassSnd(){for(let i=0;i<5;i++)setTimeout(()=>
 beep(3400+Math.random()*2600,.07,'sine',.07),i*42);
 noiseHit(.14,5200,.10,'highpass');}
function debrisHitSnd(kind){if(kind==='plank')woodSplinterSnd();
 else if(kind==='sheet')metalClangSnd();else glassSnd();
 G.groundDebrisKind=kind;}
/* debris field foley: metallic clatter ticks + glass tinkles */
function debrisClatterSnd(vol){G.clatterN=(G.clatterN||0)+1;if(!AC)return;
 vol=vol||1;noiseHit(.16,3400,.10*vol,'highpass');
 const n=3+Math.floor(Math.random()*3);
 for(let i=0;i<n;i++)setTimeout(()=>{
  beep(2100+Math.random()*2100,.05,'square',.045*vol);
  beep(4600+Math.random()*2600,.09,'sine',.055*vol);},i*(55+Math.random()*70));}


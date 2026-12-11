// main.js — the book's day at Blackheath as a lit pixel-art map. The estate and both floors of the house are baked
// once (world.js); figures are drawn every frame from the story clock; the page's UI sits in the DOM around it.
import { createApp, buildPalette, registerPalette, mergeEnv, keyLight, hexToLinear, rampFrom, makeStyle, Z } from './engine/pixelcore.js';
import * as W from './world.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tm=s=>{const p=String(s).split(':').map(Number);return (p[0]||0)*60+(p[1]||0)};
const fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
/* ---------- lugares ---------- */
const UY=7,UZ=0;
const LOCS=[];
const R=(id,name,x0,z0,x1,z1,lv,k)=>LOCS.push({id,name,room:1,lv,k,x0,x1,z0,z1,x:(x0+x1)/2,z:(z0+z1)/2,y:lv?UY+1:1,r:Math.max(.6,Math.min(x1-x0,z1-z0)/2-1.2)});
const O=(id,name,x,z,r,ly)=>LOCS.push({id,name,room:0,x,z,y:0,r,ly});
// TÉRREO — conforme o mapa do livro (ala oeste, hall central, ala leste)
R('biblioteca','Library',-30,2,-22,8,0,'biblio');R('escritorio','Study',-22,2,-15,8,0,'escritorio');R('visitas','Drawing room',-15,2,-8,8,0,'visitas');R('jantar','Dining room',-8,2,2,8,0,'jantar');
R('galeria','Gallery (portraits)',-30,-1,2,2,0,'galeria');
R('solario','Sunroom (winter garden)',-30,-8,-23,-1,0,'solario');R('jogos','Games room',-23,-8,-17,-1,0,'jogos');R('q_rashton','Jim Rashton\'s room',-17,-8,-13,-1,0,'quarto');R('q_pettigrew','Pettigrew\'s room',-13,-8,-9,-1,0,'quarto');
R('q_evelyn','Evelyn\'s room',-9,-8,-4,-1,0,'quarto');R('q_helena','Helena\'s room',-4,-8,2,-1,0,'quarto');
R('hall','Entrance hall',2,-8,10,8,0,'hall');
R('corr_l','East wing corridor',10,-1,30,2,0,'corredor');R('q_raven','Lord Ravencourt\'s room',10,-8,17,-1,0,'quarto');R('gab_raven','Ravencourt\'s study',17,-8,24,-1,0,'gabinete');R('deposito','Storeroom',24,-8,30,-1,0,'deposito');
R('salao','Ballroom',10,2,30,8,0,'salao');
R('cozinha','Kitchen and servants\' hall (below stairs)',2,-16,10,-8,0,'cozinha');
// 1º ANDAR
R('q_davies','Donald Davies\'s room',-30,2,-24,8,1,'quarto');R('q_michael','Michael\'s room',-24,2,-18,8,1,'quarto');R('q_sutcliffe','Sutcliffe\'s room',-18,2,-13,8,1,'quarto');R('q_dance','Edward Dance\'s room',-13,2,-8,8,1,'quarto');R('q_herrington','Herrington\'s room',-8,2,2,8,1,'quarto');
R('corredor','Corridor (first floor)',-30,-1,2,2,1,'corredor');
R('q_grace','Grace Davies\'s room',-30,-8,-24,-1,1,'quarto');R('q_bell','Sebastian Bell\'s room',-24,-8,-18,-1,1,'quarto');R('q_dickie','Doctor Dickie\'s room',-18,-8,-13,-1,1,'quarto');R('q_daniel','Daniel Coleridge\'s room',-13,-8,-8,-1,1,'quarto');R('q_millicent','Millicent Derby\'s room',-8,-8,2,-1,1,'quarto');
R('patamar','Hall landing',2,-8,10,0,1,'patamar');
R('corr_l1','East wing (first floor)',10,-1,30,2,1,'corredor');R('q_derby','Jonathan Derby\'s room',10,-8,15,-1,1,'quarto');R('sala_aula','Schoolroom',15,-8,20,-1,1,'aula');R('q_infantil','Nursery',20,-8,25,-1,1,'infantil');R('q_stanwin','Ted Stanwin\'s room',25,-8,30,-1,1,'quarto');
R('gab_principal','Master bedroom study',10,2,17,8,1,'gabinete');R('q_principal','Master bedroom',17,2,24,8,1,'principal');R('camarim','Camarim',24,2,30,8,1,'camarim');
// ARREDORES
O('espelho',"Reflecting pool",22,19,3.5,3);O('jardim','Back garden',-26,-18,4,3);O('carver','Ruins of Carver\'s cabin',-12,-34,3.5,6);
O('cemiterio','Family graveyard',-48,-2,4.5,5);O('chale','Gardener\'s cottage',-50,-17,3,7);O('floresta','Forest',-42,28,6,10);
O('estabulos','Stables',48,-4,4.5,8);O('portaria','Gatehouse',15,48,3.5,8);O('poco','Wishing well',28,38,3,4);
O('lago','Lake',44,62,6,3);O('barcos','Boathouse',32,56,2.5,7);O('estrada','Road to the village',6,80,3.5,3);
const LBY=Object.fromEntries(LOCS.map(l=>[l.id,l]));
const G0=.6,G1=UY+.6;
// portas: [id,x,z,cômodoA,cômodoB]
const DOORS=[['d_bib_gal',-26,2,'biblioteca','galeria'],['d_esc_gal',-18.5,2,'escritorio','galeria'],['d_vis_gal',-11.5,2,'visitas','galeria'],['d_jan_gal',-3,2,'jantar','galeria'],
 ['d_bib_esc',-22,5,'biblioteca','escritorio'],['d_esc_vis',-15,5,'escritorio','visitas'],['d_vis_jan',-8,5,'visitas','jantar'],['d_jan_hall',2,5,'jantar','hall'],['d_gal_hall',2,.5,'galeria','hall'],
 ['d_sol_gal',-26.5,-1,'solario','galeria'],['d_jog_gal',-20,-1,'jogos','galeria'],['d_ras_gal',-15,-1,'q_rashton','galeria'],['d_pet_gal',-11,-1,'q_pettigrew','galeria'],['d_eve_gal',-6.5,-1,'q_evelyn','galeria'],['d_hel_gal',-1,-1,'q_helena','galeria'],
 ['d_hall_corl',10,.5,'hall','corr_l'],['d_hall_sal',10,5,'hall','salao'],['d_rav_corl',13.5,-1,'q_raven','corr_l'],['d_gab_corl',20.5,-1,'gab_raven','corr_l'],['d_dep_corl',27,-1,'deposito','corr_l'],['d_sal_corl',20,2,'salao','corr_l'],['d_rav_gab',17,-4.5,'q_raven','gab_raven'],
 ['d_hall_coz',6,-8,'hall','cozinha']];
const UDOORS=[['u_dav',-27,2,'q_davies','corredor'],['u_mic',-21,2,'q_michael','corredor'],['u_sut',-15.5,2,'q_sutcliffe','corredor'],['u_dan',-10.5,2,'q_dance','corredor'],['u_her',-3,2,'q_herrington','corredor'],
 ['u_gra',-27,-1,'q_grace','corredor'],['u_bel',-21,-1,'q_bell','corredor'],['u_dic',-15.5,-1,'q_dickie','corredor'],['u_dcl',-10.5,-1,'q_daniel','corredor'],['u_mil',-3,-1,'q_millicent','corredor'],
 ['u_cor_pat',2,-.5,'corredor','patamar'],['u_pat_l1',10,-.5,'patamar','corr_l1'],
 ['u_der',12.5,-1,'q_derby','corr_l1'],['u_aul',17.5,-1,'sala_aula','corr_l1'],['u_inf',22.5,-1,'q_infantil','corr_l1'],['u_stw',27.5,-1,'q_stanwin','corr_l1'],['u_gpr',13.5,2,'gab_principal','corr_l1'],['u_qpr',20.5,2,'q_principal','corr_l1'],['u_cam',27,2,'camarim','corr_l1'],['u_gpr_qpr',17,5,'gab_principal','q_principal']];
const WP={d_front:[6,8,G0],porta:[6,11,0],d_sol_out:[-26.5,-8,G0],jw:[-26.5,-11,0],d_sal_out:[20,8,G0],terr:[20,11,0],d_coz_out:[6,-16,G0],fundos:[6,-19,0],
 rot:[6,20,0],drive2:[6,34,0],gate:[6,45,0],ow:[-34,11,0],cw:[-40,3,0],ew:[34,22,0],sw:[46,8,0],pw:[54,30,0],lw:[36,48,0],nw:[-8,-26,0],ew2:[30,-14,0],chw:[-49,-10,0],
 st_b:[6,6.8,G0],st_t:[6,-.6,G1]};
const WPF={st_b:0,st_t:1,d_front:0,d_sol_out:0,d_sal_out:0,d_coz_out:0};
for(const [n,x,z] of DOORS){WP[n]=[x,z,G0];WPF[n]=0}for(const [n,x,z] of UDOORS){WP[n]=[x,z,G1];WPF[n]=1}
const NODE=id=>{if(WP[id])return WP[id];const l=LBY[id];return l?[l.x,l.z,l.room?l.y-.4:0]:null};
const NODEF=id=>id in WPF?WPF[id]:WP[id]?-1:LBY[id]&&LBY[id].room?LBY[id].lv:-1;
const EDG=[...DOORS.flatMap(([n,,,a,b])=>[[a,n],[n,b]]),...UDOORS.flatMap(([n,,,a,b])=>[[a,n],[n,b]]),
 ['hall','st_b'],['st_b','st_t'],['st_t','patamar'],
 ['hall','d_front'],['d_front','porta'],['solario','d_sol_out'],['d_sol_out','jw'],['jw','jardim'],['salao','d_sal_out'],['d_sal_out','terr'],['terr','espelho'],['cozinha','d_coz_out'],['d_coz_out','fundos'],
 ['porta','rot'],['rot','terr'],['rot','drive2'],['drive2','gate'],['gate','portaria'],['gate','estrada'],['drive2','poco'],['poco','lw'],['lw','lago'],['lw','barcos'],['barcos','lago'],
 ['porta','ow'],['ow','floresta'],['ow','cw'],['cw','cemiterio'],['cemiterio','chw'],['chw','chale'],['jardim','nw'],['nw','carver'],['fundos','nw'],['fundos','ew2'],['ew2','estabulos'],
 ['rot','ew'],['ew','sw'],['sw','estabulos'],['estabulos','pw'],['pw','lago'],['jardim','chw']];
const ADJ={};for(const [a,b] of EDG){(ADJ[a]=ADJ[a]||[]).push(b);(ADJ[b]=ADJ[b]||[]).push(a)}
function route(a,b){ // nós intermediários entre dois lugares
  if(a===b||!ADJ[a]||!ADJ[b])return [];
  const dist={[a]:0},prev={},Q=new Set([a]);
  while(Q.size){let u=null;for(const q of Q)if(u===null||dist[q]<dist[u])u=q;Q.delete(u);if(u===b)break;
    for(const v of ADJ[u]||[]){const pu=NODE(u),pv=NODE(v),d=dist[u]+Math.hypot(pu[0]-pv[0],pu[1]-pv[1],pu[2]-pv[2]);if(dist[v]===undefined||d<dist[v]){dist[v]=d;prev[v]=u;Q.add(v)}}}
  const path=[];let u=prev[b];while(u&&u!==a){path.unshift(u);u=prev[u]}return path;
}
const SP=id=>{const n=NODE(id);return P(n[0],n[1],n[2])};
const floorOf=lid=>{const l=LBY[lid];return l&&l.room?l.lv:-1};

/* ---------- dados de exemplo (aproximados) ---------- */
const CH0=[['bell','Sebastian Bell','#e0a93b',1],['collins','Roger Collins (the butler)','#8c6d4f',1],['davies','Donald Davies','#3f8fd2',1],['ravencourt','Lord Ravencourt','#6a4fd9',1],['derby','Jonathan Derby','#e06a45',1],['dance','Edward Dance','#9aa3ad',1],['rashton','Jim Rashton','#2f8f55',1],['gold','Gregory Gold','#cf4f9f',1],
['anna','Anna','#f2c79a',0],['evelyn','Evelyn Hardcastle','#9bc49b',0],['michael','Michael Hardcastle','#4fb8ae',0],['peter','Lord Peter Hardcastle','#2d3e70',0],['helena','Lady Helena Hardcastle','#8a2a50',0],['plague','Plague Doctor','#222222',0],['lacaio','The Footman','#7a7a2a',0],['daniel','Daniel Coleridge','#b8651d',0],['stanwin','Ted Stanwin','#556b2f',0],['cunningham','Charles Cunningham','#9fa0d8',0],['millicent','Millicent Derby','#b88fb0',0],['grace','Grace Davies','#e8a0a0',0],['madeline','Madeline Aubert','#a3c77a',0],['dickie','Doctor Dickie','#c9a46a',0],['lucy','Lucy Harper','#d98a6a',0],['lagrima','Silver Tear (the other Plague Doctor)','#c0c6cc',0]];
const SPO='only',NSP='hide';
const E0=[
// Sebastian Bell — dia um (cap. 1–8)
['bell','10:00','floresta','Wakes with no memory, shouting for Anna; hears a scream and a shot',1,null,{act:'correndo'}],
['bell','10:40','hall','Reaches the house covered in mud; Daniel greets him',2],['bell','10:50','q_bell','Rests in his room; Doctor Dickie examines him',3],
['bell','11:45','visitas','Almost noon: waits for Daniel; Ted Stanwin taunts him',4],['bell','12:05','escritorio','Talks with Michael and Daniel; the story of Thomas',4,null,{fala:'michael',ate:'12:20',assunto:'Thomas\'s death, 19 years ago'}],
['bell','12:30','visitas','Meets the Plague Doctor',5,null,{fala:'plague',ate:'12:40',assunto:'The rules of the game'}],['bell','12:55','estabulos','Goes to the (empty) stables looking for a ride',5],
['bell','13:40','visitas','Comes back; lunch is being cleared',6],['bell','13:50','solario','Finds Evelyn in the sunroom',6,null,{fala:'evelyn',ate:'14:05',assunto:'A walk?'}],
['bell','14:15','portaria','Visits the wounded butler with Evelyn',6],['bell','14:35','poco','Walk with Evelyn through the forest to the wishing well',7,null,{fala:'evelyn',ate:'14:55',assunto:'Her childhood with Michael, and Thomas\'s death at the lake'}],
['bell','15:25','q_bell','Back in his room',7],['bell','22:00','q_bell','Waits for the meeting; voices from the ball in the corridor',8],
['bell','22:20','cemiterio','His meeting with Anna, at 10:20 pm; Evelyn comes along',8],['bell','22:35','cemiterio','Faints by the mausoleum',8,'apagado'],
// Roger Collins, o mordomo — dia dois
['collins','10:30','cozinha','Wakes below stairs to a racket',9],['collins','10:40','hall','Sees Bell arrive and Daniel come down the stairs',9],
['collins','10:45','cozinha','Tea in the kitchen',9,null,{fala:'lucy',ate:'10:52',assunto:'A cup of tea'}],
['collins','10:58','corredor','Attacked in the first-floor corridor',null,'ferido',{atacado:'?',arma:'knife',sp:NSP}],
['collins','11:15','portaria','Taken by carriage to the gatehouse; Anna looks after him',13,'acamado'],
['collins','17:50','portaria','Stabbed by the footman, but survives',42,'apagado'],['collins','21:45','portaria','Comes to; Anna is tied up in the corner',57,'acamado'],
// Donald Davies — dia três
['davies','03:17','q_davies','Wakes; the Plague Doctor is in the room',10],['davies','03:30','cozinha','Takes a lamp from the kitchen',10],
['davies','03:45','estabulos','Wakes the stable master and flees',10],['davies','04:15','estrada','Walks a road that never reaches the village',10,null,{act:'correndo'}],
['davies','11:20','estrada','Collapses on the road, exhausted, and sleeps',11,'dormindo'],['davies','21:38','estrada','Wakes in a carriage: he was found asleep on the road',52],
['davies','21:50','estrada','Jumps out of the carriage',52,null,{act:'correndo'}],
['davies','21:58','cemiterio','Ambushed by Daniel, two thugs and Silver Tear',52,null,{sp:SPO}],['davies','23:00','lago','Daniel drowns him in the lake',null,'morto',{sp:SPO}],
// Lorde Ravencourt — dia quatro
['ravencourt','07:00','q_raven','Asleep',null,'dormindo'],['ravencourt','10:30','q_raven','Wakes at 10:30; Cunningham dresses him',11],
['ravencourt','11:30','biblioteca','In the library, spreading word',12,null,{act:'lendo'}],
['ravencourt','12:00','solario','Chess with Evelyn',14,null,{fala:'evelyn',ate:'12:35',assunto:'A game of chess'}],
['ravencourt','12:40','biblioteca','Twenty minutes until lunch',14],['ravencourt','13:00','visitas','Lunch',14,null,{act:'comendo'}],
['ravencourt','13:15','gab_raven','Waits for Helena in his study (she never comes)',15],
['ravencourt','14:00','galeria','Finds Lucy crying in the gallery',16,null,{fala:'lucy',ate:'14:15',assunto:'The attack near Carver\'s cabin'}],
['ravencourt','15:00','gab_raven','Millicent Derby complains about Helena',17,null,{fala:'millicent',ate:'15:40',assunto:'Where is Helena?'}],
['ravencourt','18:00','hall','The hunters return from the forest',18],['ravencourt','18:15','biblioteca','Looks something up in the encyclopaedia',18,null,{act:'lendo'}],
['ravencourt','20:00','jantar','Dinner',19,null,{act:'comendo'}],['ravencourt','22:00','salao','The masked ball',20],
['ravencourt','23:00','salao','Sees Evelyn at the reflecting pool through the window',20],['ravencourt','23:40','salao','Falls asleep in a ballroom chair',20,'dormindo'],
// Jonathan Derby — dia cinco
['derby','07:00','q_derby','Asleep on the floor, fully dressed',null,'dormindo'],['derby','08:43','q_derby','Wakes at 8:43',22],
['derby','08:55','cozinha','Asks the servants about Carver\'s cabin',22],['derby','09:20','carver','Ruins of Charlie Carver\'s cabin; Evelyn armed',23],
['derby','10:15','jardim','Talks with his mother on a garden bench',24,null,{fala:'millicent',ate:'10:30',assunto:'An apology'}],
['derby','10:40','galeria','Watches Helena\'s locked door',25],['derby','10:50','visitas','Breakfast',25,null,{act:'comendo'}],
['derby','11:00','q_infantil','Taken to the east wing by Stanwin\'s heavy',25],['derby','11:10','q_stanwin','In Stanwin\'s room',26],
['derby','11:20','escritorio','Runs from Stanwin and is knocked out',26,'apagado'],['derby','11:30','q_infantil','Dragged, unconscious, to the nursery',28,'apagado'],
['derby','18:00','q_stanwin','Wakes at 6 pm and searches Stanwin\'s room',28,'ok'],['derby','18:20','q_dickie','Searches Doctor Dickie\'s room',28],
['derby','19:00','q_derby','Stares into the mirror',29,null,{act:'bebendo'}],['derby','19:40','galeria','Drinks before dinner',29,null,{act:'bebendo'}],
['derby','19:55','q_evelyn','Searches Evelyn\'s room',29],['derby','20:15','hall','Watches Evelyn\'s door during dinner',30],
['derby','22:45','espelho','Waiting near the reflecting pool',31],
// Edward Dance — dia seis
['dance','06:00','q_dance','A knock at the door: "don\'t leave the carriage" (approximate time)',32],['dance','09:30','q_dance','Wakes in an armchair; Sutcliffe and Herrington',34],
['dance','10:30','jogos','Meeting with Peter Hardcastle and the lawyers',35,null,{act:'fumando'}],
['dance','11:00','portaria','Finds Gold tied up and the butler asleep',36],['dance','11:30','estabulos','Goes to the stables',37],
['dance','11:50','hall','Comes back; the hunters gather',38],['dance','12:00','visitas','Watches Stanwin confront Bell',38],
['dance','12:15','floresta','The hunt',40,null,{act:'cacando'}],['dance','18:07','hall','Back from the hunt at 6:07 pm',41],
// Jim Rashton — dia sete
['rashton','10:13','corredor','Wakes locked in an attic cupboard; Anna lets him out',43],
['rashton','10:30','solario','Goes down the narrow stairs to the sunroom',44],['rashton','10:40','q_rashton','Catches the footman breaking into his room',44],
['rashton','10:58','corredor','Knocks Gold down with a vase',56,null,{sp:SPO}],
['rashton','11:05','q_rashton','In his room, with Grace',45,null,{fala:'grace',ate:'11:25',assunto:'Where were you yesterday?'}],
['rashton','11:40','q_stanwin','East wing: Stanwin\'s room',46],['rashton','12:30','floresta','Follows Daniel through the forest',47],
['rashton','13:10','poco','Reaches the wishing well',47],['rashton','14:00','q_bell','Searches Bell\'s room with Grace and Cunningham',48],
['rashton','14:30','poco','Throws a sack into the well, with Grace',49,null,{fala:'grace',ate:'14:40',assunto:'What\'s at the bottom of the well?'}],
['rashton','14:42','portaria','Waits in the gatehouse for Anna, shotgun in hand',50],
['rashton','20:00','espelho','Hiding in the bushes near the reflecting pool',51],
// Gregory Gold — dia oito
['gold','05:00','chale','Wakes in the cottage near the graveyard, before dawn',53],['gold','06:30','jardim','Creeps up to the sunroom through the bushes',54],
['gold','07:12','hall','Meets Anna in the hall at 7:12',55,null,{fala:'anna',ate:'07:25',assunto:'A book about me'}],
['gold','09:40','q_sutcliffe','Drinks in Sutcliffe\'s empty room',56,null,{act:'bebendo'}],
['gold','10:56','corredor','Attacks the butler with a knife',56,null,{alvo:'collins',arma:'knife',res:'ferido',sp:SPO}],['gold','10:57','corredor','Knocked down by Rashton with a vase',56,'apagado',{sp:SPO}],
['gold','11:15','portaria','Tied up by the wrists in a gatehouse room',36,'apagado'],
['gold','22:00','portaria','Anna cuts him free',58,'ok'],['gold','22:20','estabulos','Shortcut through the stables and the paddock',58],
['gold','22:55','lago','At the lake, with Anna',58],['gold','23:10','barcos','In the boathouse',59,null,{sp:SPO}],
// Anna
['anna','07:12','hall','Meets Gold',55],['anna','09:20','carver','In the forest, near Carver\'s cabin',23],
['anna','10:13','corredor','Lets Rashton out of the attic cupboard',43],['anna','11:15','portaria','Nurses the butler in the gatehouse',13],
['anna','14:42','floresta','Leaves the gatehouse to look for Evelyn',50],['anna','17:45','portaria','Dragged in by the footman and tied up',57],
['anna','22:00','portaria','Frees Gold',58],['anna','22:55','lago','Goes to the lake with Gold',58],
// Evelyn
['evelyn','08:00','poco','Collects a note at the wishing well (approximate time)',47],['evelyn','09:20','carver','Attacked near Carver\'s cabin; revolver in hand',23],
['evelyn','13:50','solario','Entertains the ladies in the sunroom',6],['evelyn','14:15','portaria','Takes Bell to visit the wounded butler',6],
['evelyn','14:35','poco','Walks with Bell to the wishing well; remembers her childhood with Michael and the morning Thomas died at the lake',7,null,{fala:'bell',ate:'14:55',assunto:'Her childhood with Michael, and Thomas\'s death at the lake'}],
['evelyn','15:20','salao','Has to be home by 3 pm to get ready for the ball',7],
['evelyn','19:45','hall','Runs through the hall in tears',30,null,{act:'chorando'}],['evelyn','19:50','q_evelyn','In her room; Madeline does her hair',30],
['evelyn','22:00','salao','At the ball',20],['evelyn','22:50','espelho','Walks out to the reflecting pool',31],
['evelyn','23:00','espelho','The 11 pm shot: silver pistol in hand',31,'morto',{sp:NSP}],
['evelyn','23:00','espelho','The 11 pm shot: drugged with poisoned whisky, she falls into the reflecting pool but survives',31,'apagado',{sp:SPO}],
['evelyn','23:12','barcos','Flees through the woods, soaked, to the boathouse',59,null,{sp:SPO,act:'correndo'}],
['evelyn','23:15','barcos','Shoots the real Evelyn',59,null,{alvo:'madeline',arma:'revolver',res:'morto',sp:SPO}],
// Michael
['michael','10:00','escritorio','In the study, dressed for the hunt',4],['michael','12:05','escritorio','Talks with Bell',4],['michael','12:15','floresta','The hunt',5,null,{act:'cacando'}],
['michael','18:07','hall','Back from the hunt',41],['michael','19:30','hall','Greets the guests coming down to dinner',29],['michael','20:00','jantar','Dinner',19,null,{act:'comendo'}],
['michael','22:00','salao','The ball',20,null,{act:'dancando'}],['michael','23:00','espelho','Kneels on the lawn, holding the body',20,null,{act:'chorando'}],
// Peter Hardcastle
['peter','10:30','jogos','Receives the lawyers and Dance',35,null,{act:'fumando'}],['peter','11:15','portaria','Hides in the gatehouse',17],
['peter','20:00','jantar','Dinner',19,null,{act:'brindando'}],['peter','22:00','salao','The ball',20],
// Helena
['helena','07:00','q_helena','In the room',null,'dormindo'],['helena','09:00','q_helena','Vanishes in the morning; nobody sees her again',17],
['helena','11:30','estabulos','Her appointment with the stable master',35],['helena','23:10','barcos','Dead in the boathouse',59,'morto',{sp:SPO}],
// Médico da Peste
['plague','03:17','q_davies','Visits Davies',10],['plague','12:30','visitas','Appears to Bell',5],['plague','21:38','portaria','Visits the butler',27],['plague','23:00','lago','Waits at the lake for the answer, at 11 pm',10],
// Lacaio
['lacaio','10:00','floresta','A presence in the forest',1],['lacaio','10:40','q_rashton','Breaks into Rashton\'s room and flees',44],
['lacaio','17:45','portaria','Drags Anna in by force',57,null,{alvo:'collins',arma:'knife',res:'apagado'}],
['lacaio','18:25','q_dance','"Run, rabbit"',41,null,{alvo:'dance',arma:'knife',res:'morto'}],
['lacaio','23:32','solario','"Only two more"',51,null,{alvo:'rashton',arma:'knife',res:'morto'}],
['lacaio','23:06','espelho','"Brave little rabbit"',31,null,{alvo:'derby',arma:'knife',res:'morto'}],
// Daniel
['daniel','10:40','hall','Greets Bell',2],['daniel','12:05','escritorio','Takes Bell to Michael',4],['daniel','12:15','floresta','The hunt',5,null,{act:'cacando'}],
['daniel','16:00','floresta','Shoots Stanwin in the forest',60,null,{alvo:'stanwin',arma:'revolver',res:'morto',sp:SPO}],
['daniel','18:07','hall','Back from the hunt',41],['daniel','20:00','jantar','Winks at Ravencourt',19,null,{act:'comendo'}],
['daniel','11:00','portaria','Talks on the road with the Plague Doctor',36,null,{fala:'plague',ate:'11:15'}],['daniel','21:55','cemiterio','At the graveyard with thugs and Silver Tear',52,null,{sp:SPO}],
['lagrima','21:55','cemiterio','The other Plague Doctor, Daniel\'s ally',52,null,{sp:SPO}],['lagrima','23:00','lago','At the lake',52,null,{sp:SPO}],['daniel','23:00','lago','At the lake',52,null,{sp:SPO}],
// Stanwin
['stanwin','10:50','visitas','Breakfast',25,null,{act:'comendo'}],['stanwin','12:00','visitas','Confronts Bell',4],['stanwin','12:15','floresta','The hunt',40,null,{act:'cacando'}],
['stanwin','16:00','floresta','Found dead in the forest',40,'morto',{sp:NSP}],
// Outros
['cunningham','10:30','q_raven','Dresses Ravencourt',11],['cunningham','11:30','biblioteca','Waits for Ravencourt',15],['cunningham','14:00','q_bell','With Rashton and Grace',48],
['millicent','10:15','jardim','On an iron bench facing the garden',24],['millicent','15:00','gab_raven','Visits Ravencourt',17],['millicent','20:00','jantar','Dinner',19,null,{act:'comendo'}],
['grace','11:05','q_rashton','With Rashton',45],['grace','14:00','q_bell','Keeps watch at the door',48],['grace','14:30','poco','At the well with Rashton',49],['grace','20:00','jantar','Dinner',19,null,{act:'comendo'}],
['madeline','22:50','portaria','Follows Gold and Anna with a lamp',59,null,{sp:SPO}],['madeline','23:05','barcos','Unmasked: she drops the French accent',59,null,{sp:SPO}],
['madeline','09:20','carver','Attacked with Evelyn near Carver\'s cabin',23],['madeline','19:45','hall','Carries a tray to the dining room',30],['madeline','19:50','q_evelyn','Does Evelyn\'s hair',30],
['dickie','10:50','q_bell','Examines Bell',3],['dickie','18:20','q_dickie','In the room',28],['dickie','23:05','espelho','Kneels by the body',31],
['lucy','10:45','cozinha','In the kitchen',9],['lucy','11:55','visitas','Serves lunch; Stanwin mistreats her',38],['lucy','14:00','galeria','Cries in secret in the gallery',16,null,{act:'chorando'}],
// Cenas encontradas na revisão do livro
['rashton','23:15','solario','Hides behind a screen in the sunroom, where the body was taken',51],
['evelyn','23:12','solario','The servants carry the body to the sunroom',51,'morto',{sp:NSP}],
['cunningham','23:15','solario','Brings Michael to his sister\'s body and leaves',51],
['cunningham','23:20','hall','Leaves the sunroom',51],
['michael','23:16','solario','Alone with his sister\'s body',51],
['michael','23:20','solario','Drops the grief and searches the body for a bullet hole',51,null,{sp:SPO}],
['michael','21:50','q_bell','Drops by Bell\'s room, already in his sun costume, on the way to the ball',8,null,{fala:'bell',ate:'21:58',assunto:'The ball, and the Plague Doctor in the corridor'}],
['evelyn','22:15','cemiterio','Goes with Bell to the graveyard with a lamp and a revolver; Anna never comes',8,null,{fala:'bell',ate:'22:33',assunto:'Waiting for Anna by the mausoleum'}],
['daniel','11:35','biblioteca','Finds Ravencourt: says he is Aiden\'s last host and that Evelyn will die at the ball',14,null,{fala:'ravencourt',ate:'11:50',assunto:'Who will die at the ball'}],
['cunningham','18:40','biblioteca','Comes back with news and helps Ravencourt back to his room',18,null,{fala:'ravencourt',ate:'18:55',assunto:'Sutcliffe\'s coat'}],
['cunningham','21:45','jantar','Fetches Ravencourt from the empty dining room',20],
['cunningham','22:00','salao','Props Ravencourt up at the ball; brings champagne',20,null,{fala:'ravencourt',ate:'22:20',assunto:'Evelyn\'s arranged marriage'}],
['plague','22:20','salao','Pushes through the crowd at the ball',20],
['lagrima','22:25','salao','Another Plague Doctor costume at the ball',20,null,{sp:SPO}],
['dickie','12:20','portaria','Visits the butler with a companion (approximate time)',21],
['derby','09:45','floresta','Finds Bell lost in the forest and marks the way back with flags',23],
['stanwin','11:10','q_stanwin','Receives Derby: his mother is behind on her payments',26,null,{fala:'derby',ate:'11:18',assunto:'Millicent\'s debts'}],
['stanwin','11:22','visitas','Hunts for Derby among the guests',26],
['michael','11:15','visitas','Laughing with Doctor Dickie and Commander Herrington',26],
['dickie','11:15','visitas','Chats with Michael; Stanwin sends him to treat the wounded thug',26],
['stanwin','11:40','q_stanwin','Receives Rashton, who has worked out that Lucy is his daughter',46,null,{fala:'rashton',ate:'11:55',assunto:'Lucy Harper'}],
['daniel','11:58','visitas','Tells Stanwin to let go of Lucy',38,null,{fala:'stanwin',ate:'12:02',assunto:'"Let the girl go, Ted"'}],
['lucy','15:20','floresta','Brings the picnic basket to the hunters, with Madeline',40],
['madeline','15:20','floresta','Brings the picnic basket to the hunters, with Lucy',40],
['lucy','15:45','cozinha','Back to the kitchen',40],
['madeline','15:45','cozinha','Back to the kitchen',40],
['michael','15:35','floresta','Stanwin grips his shoulder during the hunt picnic',40,null,{fala:'stanwin',ate:'15:45'}],
['dance','15:48','floresta','Takes Stanwin a brandy and confronts him',40,null,{fala:'stanwin',ate:'15:58',assunto:'Dance\'s secret'}],
['daniel','12:40','floresta','Meets the footman in a clearing and takes a punch',47,null,{sp:SPO}],
['lacaio','12:40','floresta','Meets Daniel in a clearing',47,null,{alvo:'daniel',arma:'fists',res:'ferido',sp:SPO}],
['daniel','12:50','floresta','Walks off into the trees with the Plague Doctor',47,'ok',{sp:SPO}],
['lagrima','12:48','floresta','Steps into the clearing and leads Daniel away',47,null,{sp:SPO,fala:'daniel',ate:'12:55'}],
['rashton','16:00','q_evelyn','Searches Evelyn\'s room: a black revolver',50],
['rashton','16:20','salao','Finds Evelyn by the ballroom stage',50,null,{fala:'evelyn',ate:'16:35',assunto:'A question about tonight'}],
['evelyn','16:10','salao','By the stage with the bandleader; Madeline pins up her hair',50],
['madeline','16:10','salao','Pins up Evelyn\'s hair, mouth full of pins',50],
['cunningham','22:55','espelho','Holds Michael back, as Rashton asked',51],
['rashton','23:01','espelho','Pulls Evelyn out of the water',51,null,{act:'correndo'}],
['madeline','05:00','chale','Wakes beside Gold in the cottage',53,null,{fala:'gold',ate:'05:08'}],
['madeline','05:12','cozinha','Runs back to the house, wrapped in a shawl',53,null,{act:'correndo'}],
['plague','05:25','chale','Visits Gold before dawn',53,null,{fala:'gold',ate:'05:45',assunto:'Who tried to kill Evelyn?'}]];
const C0=[[1,'bell','10:00','Wakes in the forest with no memory and hears a gunshot.'],[2,'bell','10:40','Reaches the house; Daniel greets him.'],[3,'bell','10:50','In his room, looking for clues about Anna.'],[4,'bell','11:45','Drawing room and study: Michael and the story of Thomas.'],
[5,'bell','12:20','The hunt leaves; the Plague Doctor; the stables.'],[6,'bell','13:40','Evelyn in the sunroom; the walk begins.'],[7,'bell','14:35','The wishing well.'],[8,'bell','22:00','The meeting at the graveyard.'],
[9,'collins','10:30','Wakes as the butler.'],[10,'davies','03:17','Wakes as Davies and runs.'],[11,'ravencourt','10:30','Wakes in Ravencourt\'s body.'],[12,'ravencourt','11:00','Off to the library.'],
[13,'collins','11:15','Taken, wounded, to the gatehouse.'],[14,'ravencourt','11:40','Library, and chess in the sunroom.'],[15,'ravencourt','12:45','Cunningham; waiting in the study.'],[16,'ravencourt','14:00','Lucy crying in the gallery.'],
[17,'ravencourt','15:00','Millicent Derby.'],[18,'ravencourt','18:00','The hunters return.'],[19,'ravencourt','20:00','Dinner.'],[20,'ravencourt','22:00','The ball and the 11 pm shot.'],
[21,'collins','12:30','In the gatehouse with Anna.'],[22,'derby','08:43','Wakes as Derby.'],[23,'derby','09:20','The ruins of Carver\'s cabin.'],[24,'derby','10:15','The garden and his mother.'],
[25,'derby','10:40','Helena\'s door; the east wing.'],[26,'derby','11:10','Stanwin\'s room.'],[27,'collins','14:00','The Plague Doctor in the gatehouse.'],[28,'derby','18:00','Wakes in the nursery.'],
[29,'derby','19:00','Before dinner.'],[30,'derby','20:15','Watching Evelyn\'s room.'],[31,'derby','22:45','The reflecting pool.'],[32,'dance','06:00','A knock at the door.'],
[33,'collins','16:45','Sedated, as it gets dark.'],[34,'dance','09:30','Wakes as Dance.'],[35,'dance','10:30','Peter Hardcastle and the lawyers.'],[36,'dance','11:00','In the gatehouse.'],
[37,'dance','11:30','The stables.'],[38,'dance','11:50','The hunt gathers.'],[39,'collins','17:15','The Plague Doctor by candlelight.'],[40,'dance','14:00','The hunt in the forest.'],
[41,'dance','18:07','The hunt returns.'],[42,'collins','17:50','The footman in the gatehouse.'],[43,'rashton','10:13','Wakes in an attic cupboard.'],[44,'rashton','10:30','The footman.'],
[45,'rashton','11:05','In his room, with Grace.'],[46,'rashton','11:40','The east wing.'],[47,'rashton','12:30','Following Daniel in the forest.'],[48,'rashton','14:00','Bell\'s room.'],
[49,'rashton','14:30','The well, with Grace.'],[50,'rashton','17:42','Waiting for Anna in the gatehouse.'],[51,'rashton','20:00','Near the reflecting pool.'],[52,'davies','22:30','The carriage.'],
[53,'gold','05:00','Wakes as Gold.'],[54,'gold','06:30','The sunroom at dawn.'],[55,'gold','07:12','Anna in the hall.'],[56,'gold','09:40','Sutcliffe\'s room.'],
[57,'collins','21:45','Anna tied up in the gatehouse.'],[58,'gold','22:00','Towards the lake.'],[59,'gold','23:00','The lake.'],[60,'gold','23:30','Afterwards.']];
const seed=()=>{const d={chars:CH0.map(([id,name,color,host])=>({id,name,color,host:!!host})),entries:E0.map(([c,t,l,n,ch,st,x])=>({c,t,l,n,ch,st:st||undefined,...(x||{})})),chapters:C0.map(([n,host,t,s])=>({n,host,t,s})),_mig1:1,_mig2:1};return d};
const KEY='hardcastle-pixel-v1';
let D;try{D=JSON.parse(localStorage.getItem(KEY))}catch(e){}
const valid=d=>d&&Array.isArray(d.chars)&&Array.isArray(d.entries)&&Array.isArray(d.chapters);
if(!valid(D))D=seed();
function autoActs(D){
  for(const e of D.entries){if(e.act)continue;
    if(e.n==='The hunt')e.act='cacando';else if(e.l==='jantar'&&e.t==='19:30')e.act='comendo';else if(e.l==='salao'&&e.t==='22:00')e.act=e.c==='peter'?'brindando':'dancando';
    else if(e.c==='rashton'&&e.n==='Investiga')e.act='investigando';else if(e.c==='davies'&&e.l==='estrada'&&e.t==='09:00')e.act='correndo'}
}
if(!D._mig2){D._mig2=1;autoActs(D);
  for(const e of D.entries)if(e.c==='collins'&&e.l==='portaria'&&e.t==='12:00'&&e.st==='ferido')e.st='acamado';
  if(D.chars.some(c=>c.id==='collins')&&!D.entries.some(e=>e.c==='collins'&&e.atacado))D.entries.push({c:'collins',t:'11:40',l:'portaria',n:'Attacked (approximate time)',st:'apagado',atacado:'?',arma:'objeto'});
  if(D.chars.some(c=>c.id==='davies')&&!D.entries.some(e=>e.c==='davies'&&e.st==='apagado'))D.entries.push({c:'davies',t:'09:40',l:'estrada',n:'Out cold for a long while (approximate time)',st:'apagado'});
}
if(!D._mig1){D._mig1=1;if(!D.entries.some(e=>e.fala)&&D.chars.some(c=>c.id==='bell')&&D.chars.some(c=>c.id==='evelyn'))D.entries.push({c:'bell',t:'10:00',l:'jardim',n:'Walk with Evelyn (approximate)',fala:'evelyn',ate:'10:45',assunto:'A walk around the estate'})}
for(const e of D.entries){if(e.st)continue;if(e.c==='collins'&&e.l==='portaria'&&e.t==='12:00')e.st='ferido';if(e.c==='evelyn'&&e.l==='espelho'&&e.t==='23:00')e.st='morto'}
let OV={};
const dchars=()=>D.chars.map(c=>OV[c.id]?{...c,...OV[c.id]}:c);
const CBY=()=>Object.fromEntries(dchars().map(c=>[c.id,c]));
const short=n=>String(n).replace(/^(Lord|Lady|Doctor|Dr\.)\s+/,'').split(' (')[0];

/* ---------- estado ---------- */
const S={mode:'time',T:420,ci:0,hidden:new Set(),sel:null,names:true,playing:null};
const sortedCh=()=>[...D.chapters].sort((a,b)=>a.n-b.n);
const curT=()=>S.mode==='time'?S.T:tm((sortedCh()[S.ci]||{t:'07:00'}).t);
const ST={},ACT={};let TK_={};
let SPOIL=false;try{SPOIL=localStorage.getItem('hardcastle-spoil')==='1'}catch(e){}
const visE=e=>!e.sp||(e.sp==='only'?SPOIL:!SPOIL);
function allEntries(){
  const cb=CBY(),out=[];
  D.entries.forEach((e,i)=>{if(!visE(e))return;out.push({...e,i});if(e.fala&&cb[e.fala])out.push({c:e.fala,t:e.t,l:e.l,ch:e.ch,n:'Talking with '+short((cb[e.c]||{name:'?'}).name)+(e.assunto?': '+e.assunto:''),i,der:1,talk:e.c});if(e.alvo&&cb[e.alvo])out.push({c:e.alvo,t:e.t,l:e.l,ch:e.ch,st:e.res||'ferido',n:'Attacked by '+short((cb[e.c]||{name:'?'}).name),i,der:1})});
  return out;
}
function activeTalks(T,ch){return D.entries.filter(e=>e.fala&&visE(e)&&(ch&&e.ch&&+e.ch===+ch.n||tm(e.t)<=T&&T<=(e.ate?tm(e.ate):tm(e.t)+30)))}
function stateAt(cid,T){let st='';for(const e of allEntries().filter(e=>e.c===cid&&LBY[e.l]&&tm(e.t)<=T).sort((p,q)=>tm(p.t)-tm(q.t)))st=e.st?e.st:(st==='dormindo'||st==='apagado')?'':st;return st==='ok'?'':st}
function where(){
  for(const k in ST)delete ST[k];for(const k in ACT)delete ACT[k];const out={},T=curT(),ch=S.mode==='chap'?sortedCh()[S.ci]:null,AE=allEntries();
  for(const c of D.chars){
    const es=AE.filter(e=>e.c===c.id&&LBY[e.l]);
    let hit=ch?es.filter(e=>+e.ch===+ch.n).pop():null;
    if(!hit){let best=null;for(const e of es){const m=tm(e.t);if(m<=T&&(!best||m>=tm(best.t)))best=e}hit=best}
    if(hit&&typeof TELE!=='undefined'&&TELE.has(c.id)&&!ch&&T-tm(hit.t)>(hit.ate?tm(hit.ate)-tm(hit.t):30))hit=null;
    if(hit){out[c.id]=hit.l;ACT[c.id]=hit.act||'';let st='';for(const e of [...es].sort((p,q)=>tm(p.t)-tm(q.t))){if(tm(e.t)>T&&e!==hit)continue;st=e.st?e.st:(st==='dormindo'||st==='apagado')?'':st;if(e===hit)break}if(hit.st)st=hit.st;ST[c.id]=st&&st!=='ok'?st:''}
  }
  return out;
}

/* ---------- desenho do diorama ---------- */
const HAIRC={preto:'#1d1814',castanho:'#5a3b22','castanho claro':'#8a6440',loiro:'#d9b46a',ruivo:'#b4532a',grisalho:'#9a958c',branco:'#e8e4da'};
const SKINS={clara:'#f1d0b0',media:'#e2b088',morena:'#c08660',escura:'#7f5236'};
const BUILDS={magro:'Slim',medio:'Medium',robusto:'Sturdy',obeso:'Very stout'};
const CLOTHES={terno:'Suit',smoking:'Dinner jacket',criado:'Servant\'s livery',vestido:'Dress',empregada:'Maid\'s uniform',capa:'Long cloak'};
const HAIRS={curto:'Short',penteado:'Slicked back',calvo:'Balding',careca:'Bald',longo:'Long',coque:'Bun',ondulado:'Wavy',desgrenhado:'Messy'};
const EXTRAS={lagrima:'Silver tear on the mask',bigode:'Moustache',barba:'Beard',oculos:'Glasses',monoculo:'Monocle',cicatriz:'Scar',queimadura:'Burns',bengala:'Cane',cartola:'Top hat',chapeu:'Hat',boina:'Beret',tricornio:'Tricorn hat',mascara:'Beaked mask',touca:'Maid\'s cap'};
const L=(b,r,rc,h,hc,s,x)=>({b,r,rc,h,hc,s,x});
const LOOK0={bell:L('medio','terno','#6b4f3a','curto','castanho','clara',[]),collins:L('medio','criado','#1d1d22','calvo','grisalho','clara',['queimadura']),davies:L('magro','terno','#c9b48a','penteado','castanho claro','clara',[]),
ravencourt:L('obeso','terno','#2a2a33','penteado','preto','clara',['bengala']),derby:L('magro','terno','#4a3f5c','penteado','preto','clara',[]),rashton:L('medio','terno','#384a5a','curto','loiro','clara',[]),
dance:L('magro','terno','#2b2b2b','calvo','branco','clara',['oculos']),gold:L('magro','terno','#3a3a3a','desgrenhado','preto','clara',['barba']),anna:L('magro','empregada','#22304a','coque','castanho','clara',['touca']),
evelyn:L('magro','vestido','#3f6b46','coque','loiro','clara',[]),michael:L('medio','terno','#5a6b4a','curto','castanho','clara',[]),peter:L('robusto','terno','#5b4a32','curto','castanho','clara',['bigode']),
helena:L('medio','vestido','#4a1f2f','coque','castanho','clara',[]),plague:L('robusto','capa','#121212','curto','preto','clara',['mascara','cartola','bengala']),lagrima:L('magro','capa','#3a3346','curto','preto','clara',['mascara','prata','capuz','lagrima']),lacaio:L('medio','criado','#2b3b2b','penteado','preto','clara',[]),
daniel:L('medio','terno','#1f2433','penteado','castanho','clara',[]),stanwin:L('robusto','terno','#3b3326','curto','preto','clara',['cicatriz']),cunningham:L('magro','criado','#2a2a2a','curto','ruivo','clara',[]),
millicent:L('medio','vestido','#5b3a5a','coque','grisalho','clara',[]),grace:L('magro','vestido','#c96b6b','ondulado','loiro','clara',[]),madeline:L('magro','empregada','#151518','coque','preto','clara',['laco','avental_curto']),
dickie:L('robusto','terno','#4a4a3a','calvo','grisalho','clara',['bigode','oculos']),lucy:L('magro','empregada','#4a2b30','coque','ruivo','clara',['touca_babado','sardas'])};
const lookOf=c=>c.look||LOOK0[c.id]||L('medio','terno',c.color,'curto','castanho','clara',[]);
const KID=(b,r,rc,h,hc,x=[])=>({b,r,rc,h,hc,s:'clara',x,kid:1});
const PAST={chars:[
 {id:'evelyn',name:'Evelyn (age 10)',color:'#9bc49b',look:KID('magro','vestido','#6a8fb5','ondulado','loiro')},
 {id:'thomas',name:'Thomas (age 7)',color:'#f2c94c',look:KID('magro','terno','#3a4a6a','curto','loiro')},
 {id:'michael',name:'Michael (age 5)',color:'#4fb8ae',look:KID('magro','terno','#5a6b4a','curto','castanho')},
 {id:'grace',name:'Grace (age 7)',color:'#e8a0a0',look:KID('magro','vestido','#c96b6b','ondulado','loiro')},
 {id:'cunningham',name:'Charles Cunningham (child)',color:'#9fa0d8',look:KID('magro','terno','#4a4a4a','curto','ruivo')},
 {id:'helena',name:'Lady Helena Hardcastle',color:'#8a2a50',look:L('medio','vestido','#4a1f2f','coque','castanho','clara',[])},
 {id:'carver',name:'Charlie Carver (gardener)',color:'#8a6a3a',look:L('robusto','terno','#5a4a32','desgrenhado','castanho','clara',['barba'])},
 {id:'stanwin',name:'Ted Stanwin (gamekeeper)',color:'#556b2f',look:L('robusto','terno','#4a5a32','curto','preto','clara',[])}],
entries:[
 {c:'evelyn',t:'08:30',l:'hall',n:'Organises a treasure hunt for the children (approximate time)'},{c:'evelyn',t:'08:45',l:'floresta',n:'The treasure hunt begins: she is in charge of the children'},
 {c:'evelyn',t:'09:15',l:'estabulos',n:'Slips away to ride her pony and leaves Thomas behind'},
 {c:'evelyn',t:'09:30',l:'portaria',n:'Ties up her pony and cuts through the woods',sp:'only'},{c:'evelyn',t:'09:45',l:'barcos',n:'Kills Thomas in the boathouse',alvo:'thomas',arma:'knife',res:'morto',sp:'only'},
 {c:'evelyn',t:'09:52',l:'lago',n:'Washes in the lake',sp:'only'},{c:'evelyn',t:'10:20',l:'estabulos',n:'Goes back to her pony as if nothing had happened',sp:'only'},{c:'evelyn',t:'11:00',l:'hall',n:'Goes back to the house'},
 {c:'thomas',t:'08:45',l:'floresta',n:'Treasure hunt',act:'correndo'},{c:'thomas',t:'09:30',l:'floresta',n:'Asks the time and runs off'},{c:'thomas',t:'09:50',l:'lago',n:'Reaches the lake',sp:'hide'},{c:'thomas',t:'09:42',l:'barcos',n:'Goes to meet Evelyn at the boathouse',sp:'only'},
 {c:'grace',t:'08:45',l:'floresta',n:'Treasure hunt',act:'correndo'},{c:'grace',t:'10:30',l:'hall',n:'The children come back'},
 {c:'michael',t:'08:45',l:'floresta',n:'Treasure hunt (he is only five)'},{c:'michael',t:'10:30',l:'hall',n:'The children come back'},
 {c:'cunningham',t:'08:45',l:'floresta',n:'Treasure hunt'},{c:'cunningham',t:'10:30',l:'cozinha',n:'Goes back to the kitchen, where the cook is raising him'},
 {c:'helena',t:'08:00',l:'q_helena',n:'In the room'},
 {c:'helena',t:'10:05',l:'barcos',n:'Stays with Thomas\'s body while Carver fetches clean clothes',act:'chorando',sp:'only'},
 {c:'carver',t:'08:00',l:'carver',n:'In the cabin'},
 {c:'carver',t:'09:55',l:'lago',n:'Official story: Carver and another man, both drunk, attack Thomas',alvo:'thomas',arma:'knife',res:'morto',sp:'hide'},
 {c:'carver',t:'09:55',l:'lago',n:'Sees his daughter Evelyn on the lakeshore, covered in blood',sp:'only'},{c:'carver',t:'10:05',l:'cozinha',n:'Goes to the house to fetch clean clothes for her',sp:'only'},{c:'carver',t:'10:25',l:'lago',n:'Takes the blame and persuades Stanwin to accuse him',sp:'only'},{c:'carver',t:'11:00',l:'carver',n:'The knife would later be found under his cabin floorboards'},
 {c:'stanwin',t:'08:00',l:'floresta',n:'Gamekeeper, in the forest'},{c:'stanwin',t:'10:02',l:'lago',n:'Comes running with his shotgun',sp:'hide'},{c:'stanwin',t:'10:12',l:'barcos',n:'Follows Carver, sees Helena with the body and concludes she did it',sp:'only'}],
chapters:[]};
let REVEALED=false;
function updateReveal(T,ch){
  const on=S.scene!=='past'&&SPOIL&&(ch?+ch.n>=59:T>=tm('23:05'));
  // com spoilers, a "Evelyn" do dia já aparece como Felicity e Madeline como a verdadeira Evelyn (ainda disfarçadas)
  OV=(!on&&SPOIL&&S.scene!=='past')?{evelyn:{name:'Felicity Maddox (posing as Evelyn)'},madeline:{name:'Evelyn Hardcastle (disguised as Madeline)'}}:on?{evelyn:{name:'Felicity Maddox (the false Evelyn)',look:L('magro','vestido','#3a5fa8','desgrenhado','loiro','clara',[])},madeline:{name:'Evelyn Hardcastle (the real one, disguised as Madeline)',color:'#9bc49b',look:L('magro','empregada','#151518','coque','loiro','clara',['avental_curto'])}}:{};
  if(S.scene!=='past'){const t=T;
    // fantasias descritas no livro (a partir da hora em que se vestem)
    if(t!=null&&t>=tm('21:45'))OV.michael={...(OV.michael||{}),look:L('medio','terno','#f08a1c','curto','castanho','clara',['sol'])};
    if(SPOIL&&t!=null&&t>=tm('19:50')&&!on)OV.evelyn={...(OV.evelyn||{}),look:L('magro','vestido','#3a5fa8','coque','loiro','clara',t>=tm('22:05')&&t<tm('22:45')?['tiara','casaco']:['tiara'])};}
  if(on!==REVEALED){REVEALED=on;onRevealSwap();
    if(on&&S.lastT!=null)toast('Reveal: the daytime "Evelyn" was Felicity Maddox. The real Evelyn was disguised as Madeline, the maid.')}
}
/* ---------- girar o mapa ---------- */
const SPEED=3; // unidades do mapa por minuto do livro
function locEntries(id){if(!LE[id])LE[id]=allEntries().filter(e=>e.c===id&&LBY[e.l]).sort((a,b)=>tm(a.t)-tm(b.t));return LE[id]}
let LE={};
const TELE=new Set(['plague','lagrima']);const VIL=new Set(['daniel','lacaio','lagrima']);
function walkPlan(id,T){
  if(S.mode!=='time'||TELE.has(id))return null;
  const es=locEntries(id);let i=-1;for(let k=0;k<es.length;k++)if(tm(es[k].t)<=T)i=k;
  if(i<0||i>=es.length-1)return null;const A=es[i],N=es[i+1];if(N.l===A.l)return null;
  const st=ST[id];if(st==='morto'||st==='apagado'||st==='dormindo'||st==='acamado')return null;
  const nodes=route(A.l,N.l),ids=[A.l,...nodes,N.l];let len=0;
  for(let k=1;k<ids.length;k++){if((ids[k-1]==='st_b'&&ids[k]==='st_t')||(ids[k-1]==='st_t'&&ids[k]==='st_b'))continue;const a=NODE(ids[k-1]),b=NODE(ids[k]);len+=Math.hypot(a[0]-b[0],a[1]-b[1])}
  const tN=tm(N.t),start=Math.max(tm(A.t),tN-len/SPEED);
  if(T<start||T>=tN)return null;
  return {ids,f:(T-start)/(tN-start||1)};
}
const RM=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const STN={ferido:'wounded',apagado:'unconscious',dormindo:'asleep',acamado:'wounded, in bed',morto:'dead',ok:'recovered'};
const ACTN={"lendo":"reading","escrevendo":"writing","comendo":"eating","bebendo":"drinking","brindando":"toasting / giving a speech","fumando":"smoking","cacando":"hunting","dancando":"dancing","investigando":"investigating","pintando":"painting","chorando":"crying","limpando":"cleaning","cozinhando":"cooking","correndo":"running / fleeing"};
const ARMAS={faca:'knife',revolver:'revolver',punhos:'fists',objeto:'heavy object'};
function aidenHosts(){if(S.scene==='past')return []; // por capítulo: o narrador; por horário: todo hospedeiro cujo dia já começou e que está acordado
  if(S.mode==='chap'){const c=sortedCh()[S.ci];return c?[c.host]:[]}
  const T=S.T,cb=CBY(),seen=[];
  for(const c of [...D.chapters].sort((a,b)=>a.n-b.n)){if(!cb[c.host]||seen.includes(c.host))continue;
    const ts=D.chapters.filter(x=>x.host===c.host).map(x=>tm(x.t)),st=stateAt(c.host,T);
    if(Math.min(...ts)<=T&&st!=='morto'&&st!=='dormindo'&&st!=='apagado')seen.push(c.host)}
  return seen;
}

// ---------------------------------------------------------------------------------------------------------------
// projection: map units → world px (top-down; a person stands on the floor of their room)
const P = (x, z) => [W.wx(x), W.wy(z)];
const LOOK_RC = new Set(), LOOK_HC = new Set();
const allLooks = () => [...Object.values(LOOK0), ...PAST.chars.map((c) => c.look),
  L('magro', 'vestido', '#3a5fa8', 'desgrenhado', 'loiro', 'clara', []), L('medio', 'terno', '#f08a1c', 'curto', 'castanho', 'clara', [])];
for (const k of allLooks()) { LOOK_RC.add(k.rc); LOOK_HC.add(HAIRC[k.hc] || k.hc); }
const hx = (h) => parseInt(String(h).slice(1), 16);
const mix = (a, b, t) => { const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), bl = (a & 255) + (((b & 255) - (a & 255)) * t); return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };
const dk = (c, t = 0.45) => mix(c, 0x000000, t), lt = (c, t = 0.3) => mix(c, 0xffffff, t);
const FIG_RAMPS = [];
for (const c of LOOK_RC) { const v = hx(c); FIG_RAMPS.push([dk(v, 0.55), dk(v, 0.25), v]); }
for (const c of LOOK_HC) { const v = hx(c); FIG_RAMPS.push([dk(v, 0.45), v, lt(v, 0.2)]); }
for (const c of Object.values(SKINS)) { const v = hx(c); FIG_RAMPS.push([dk(v, 0.55), dk(v, 0.25), v]); }
FIG_RAMPS.push([0x0a0a0c, 0x2a2a30, 0x6a6a72], [0x7a7a80, 0xd8d4cc, 0xffffff], [0x5a0a0e, 0xc0202a], [0x5a4410, 0xe8c050, 0xfff0b0], [0x404448, 0x9aa0a8, 0xdfe3ea]);
registerPalette('bh', buildPalette({ ramps: [...Object.values(W.R), ...FIG_RAMPS] }));

// ---------------------------------------------------------------------------------------------------------------
// the frame: whole-px scale, sized to the stage
const stage = $('#stage'); let canvas = $('#view');
const PXS = innerWidth >= 1500 ? 3 : 2;
let VW = Math.max(320, Math.floor(stage.clientWidth / PXS) & ~1), VH = Math.max(200, Math.floor(stage.clientHeight / PXS) & ~1);
canvas.style.width = VW * PXS + 'px'; canvas.style.height = VH * PXS + 'px';
canvas.style.marginLeft = -(VW * PXS) / 2 + 'px'; canvas.style.marginTop = -(VH * PXS) / 2 + 'px';
let ZOOM = 1;
let setZoom = (z) => { ZOOM = Math.max(1, Math.min(3, z)); canvas.style.transform = `scale(${ZOOM})`; };
let FIT_ALL = () => setZoom(1);

const CAM = { x: W.wx(0) - VW / 2, y: W.wy(-4) - VH / 2 }, CAMT = { x: CAM.x, y: CAM.y };
const clampCam = (c) => { c.x = Math.max(-VW / 2, Math.min(W.WW - VW / 2, c.x)); c.y = Math.max(-VH / 2, Math.min(W.WH - VH / 2, c.y)); };
const lookAt = (x, y, snap) => { CAMT.x = x - VW / 2; CAMT.y = y - VH / 2; clampCam(CAMT); if (snap) { CAM.x = CAMT.x; CAM.y = CAMT.y; } };
const VIEWS = { house: () => lookAt(W.wx(0), W.wy(-4)), all: () => lookAt(W.wx(4), W.wy(22)) };

// ---------------------------------------------------------------------------------------------------------------
// the light: the story clock drives the key, the fill and the lamps
const LIN = (h) => hexToLinear(h);
const KEYS = [  // [minute, key colour, key intensity, ambient, azimuth, elevation]
  [0, 0x5a6a9a, 0.12, [0.07, 0.08, 0.13], 60, 60], [300, 0x6a6a9a, 0.15, [0.08, 0.09, 0.14], 30, 30],
  [390, 0xffb080, 0.6, [0.16, 0.15, 0.17], 20, 20], [480, 0xfff0d8, 1.0, [0.27, 0.27, 0.29], 60, 42],
  [780, 0xfff8ec, 1.15, [0.31, 0.31, 0.32], 95, 58], [1020, 0xffe0b0, 0.95, [0.26, 0.25, 0.25], 140, 38],
  [1140, 0xff9a5a, 0.55, [0.16, 0.13, 0.15], 165, 18], [1230, 0x6a6aa0, 0.18, [0.08, 0.08, 0.13], 150, 40], [1440, 0x5a6a9a, 0.12, [0.07, 0.08, 0.13], 60, 60]];
const lerp = (a, b, t) => a + (b - a) * t;
function lightAt(T) {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= T) i++;
  const A = KEYS[i], B = KEYS[i + 1], t = Math.max(0, Math.min(1, (T - A[0]) / (B[0] - A[0] || 1)));
  return { col: mix(A[1], B[1], t), int: lerp(A[2], B[2], t), amb: A[3].map((v, k) => lerp(v, B[3][k], t)), az: lerp(A[4], B[4], t), el: lerp(A[5], B[5], t) };
}
const nightness = (T) => { const m = ((T % 1440) + 1440) % 1440; return m < 330 ? 1 : m < 450 ? 1 - (m - 330) / 120 : m < 1110 ? 0 : m < 1230 ? (m - 1110) / 120 : 1; };
let envKey = '';
function setLight(T) {
  const k = Math.round(T / 5), key = k + '|' + (S.scene || '');
  if (key === envKey || !app) return; envKey = key;
  const L0 = lightAt(T), n = nightness(T);
  app.renderer.setEnvironment(mergeEnv({
    palette: 'bh', ambient: { near: L0.amb, far: L0.amb.map((v) => v * 1.1) }, sun: { color: LIN(L0.col), intensity: L0.int },
    actorLight: [0.32 + 0.1 * n, 0.32 + 0.1 * n, 0.36 + 0.12 * n], bloom: { halo: 0, threshold: 0.95 }, lights: { dither: 0.02 }, litClamp: n > 0.5 ? 0.7 : 1,
    gi: { sky: L0.amb.map((v) => v * 0.6), emissiveGain: 1.6 },
  }, keyLight({ azimuth: L0.az, elevation: L0.el, caster: 22 })));
}
const NOLAMPS = new URLSearchParams(location.search).has('nolamps');
const WARM = LIN(0xffb866), COOL = LIN(0xfff0d0);
const LAMP_MAX = +(new URLSearchParams(location.search).get('lamps') || 12), LT = { x: 0, y: 0, color: WARM, intensity: 1, radius: 40, kind: 'plain', soft: true, aspect: 1 };
const LAMPS = [[], []];   // per floor: rooms, windows, the gatehouse, the outbuildings, the porch
function buildLamps() {
  for (const f of [0, 1]) {
    const L = LAMPS[f]; L.length = 0;
    for (const l of BAKE.H[f].rooms) L.push({ x: W.wx(l.x), y: W.wy(l.z) + 4, r: Math.max(40, (l.x1 - l.x0) * 5), i: 0.8, a: 1 });
    for (const [x, y] of BAKE.H[f].windows) L.push({ x, y: y + 6, r: 24, i: 0.45, a: 0.6 });
    const g = LBY.portaria; L.push({ x: W.wx(g.x), y: W.wy(g.z), r: 40, i: 0.8, a: 1 });
    for (const id of ['estabulos', 'chale', 'barcos']) { const l = LBY[id]; L.push({ x: W.wx(l.x), y: W.wy(l.z + 4), r: 22, i: 0.4, a: 1 }); }
    L.push({ x: W.wx(6), y: W.wy(10), r: 34, i: 0.9, a: 1 });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// the figures: drawn from each character's look, a body plan read at 1× (16 px tall), lit like the rest
const st = makeStyle({ z: Z.ACTOR, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' });
const BUILD_W = { magro: 5, medio: 6, robusto: 7, obeso: 8 };
/** paint one figure as a list of px rects in its own frame: x across (0 = centre), y up from the feet (0) */
function figRects(Lk, o) {
  const out = [], R = (x, y, w, h, c) => out.push(x, y, w, h, c);
  const rc = hx(Lk.rc), skin = hx(SKINS[Lk.s] || SKINS.clara), hair = hx(HAIRC[Lk.hc] || Lk.hc || '#5a3b22');
  const X = new Set(Lk.x || []), kid = !!Lk.kid, bw = BUILD_W[Lk.b] || 6, h2 = bw >> 1;
  const leg = kid ? 3 : 5, body = kid ? 4 : 6, top = leg + body, step = o.walk ? (o.phase ? 1 : -1) : 0;
  const dress = Lk.r === 'vestido' || Lk.r === 'empregada', cloak = Lk.r === 'capa';
  const trou = Lk.r === 'criado' || Lk.r === 'smoking' ? 0x16161a : dk(rc, 0.35);
  // legs and feet
  if (dress || cloak) { R(-h2 - 1, 0, bw + 2, leg + 1, cloak ? rc : dk(rc, 0.15)); R(-h2 - 1, 0, 1, leg + 1, dk(rc, 0.4)); if (o.walk) R(step > 0 ? 1 : -2, 0, 1, 1, 0x16161a); }
  else { R(-h2 + (step > 0 ? 1 : 0), 0, 2, leg, trou); R(h2 - 2 - (step < 0 ? 1 : 0), 0, 2, leg, trou); R(-h2 + (step > 0 ? 1 : 0), 0, 2, 1, 0x0e0e10); R(h2 - 2 - (step < 0 ? 1 : 0), 0, 2, 1, 0x0e0e10); }
  // body with a lit left side and a shade right side
  R(-h2, leg, bw, body, rc); R(h2 - 1, leg, 1, body, dk(rc, 0.3)); R(-h2, leg + body - 1, bw, 1, lt(rc, 0.15));
  if (Lk.r === 'empregada') { R(-h2 + 1, leg - (X.has('avental_curto') ? -2 : 1), bw - 2, X.has('avental_curto') ? 3 : body - 1, 0xf2eee4); }
  if (Lk.r === 'criado') { R(0, leg + 1, 1, body - 2, 0xe8c050); }
  if (Lk.r === 'smoking' || Lk.r === 'terno') R(0, leg + body - 3, 1, 3, 0xf2eee4);
  // arms
  const sw = o.walk ? (o.phase ? 1 : 0) : 0;
  R(-h2 - 1, leg + 1 + sw, 1, body - 1, dk(rc, 0.2)); R(h2, leg + 1 + (1 - sw) * (o.walk ? 1 : 0), 1, body - 1, dk(rc, 0.4));
  R(-h2 - 1, leg + sw, 1, 1, skin); R(h2, leg + (o.walk ? 1 - sw : 0), 1, 1, skin);
  if (X.has('bengala')) R(h2 + 1, 0, 1, leg + 2, 0x3a2414);
  // head
  const hy = top, hw = kid ? 4 : 5, hh = kid ? 4 : 5, hx0 = -(hw >> 1);
  const masked = X.has('mascara');
  R(hx0, hy, hw, hh, masked ? (X.has('prata') ? 0xcfd4dc : 0xece4cf) : skin); R(hx0 + hw - 1, hy, 1, hh, masked ? 0x9aa0a8 : dk(skin, 0.25));
  if (masked) { R(-1, hy - 2, 2, 3, X.has('prata') ? 0xb9c0cb : 0xe2d8bf); R(hx0 + 1, hy + 2, 1, 1, 0x101014); R(hx0 + hw - 2, hy + 2, 1, 1, 0x101014); if (X.has('lagrima')) R(hx0 + 1, hy + 1, 1, 1, 0xdfe3ea); }
  else { R(hx0 + 1, hy + 2, 1, 1, 0x1a1410); R(hx0 + hw - 2, hy + 2, 1, 1, 0x1a1410); }
  if (X.has('oculos') || X.has('monoculo')) R(hx0, hy + 2, hw, 1, 0xdfe3ea), R(hx0 + 1, hy + 2, 1, 1, 0x1a1410), R(hx0 + hw - 2, hy + 2, 1, 1, 0x1a1410);
  if (X.has('bigode')) R(hx0 + 1, hy + 1, hw - 2, 1, hair);
  if (X.has('barba')) R(hx0, hy, hw, 2, hair);
  if (X.has('cicatriz') || X.has('queimadura')) R(hx0 + hw - 2, hy + 1, 1, 2, 0xc0202a);
  if (X.has('sardas')) R(hx0 + 1, hy + 1, 1, 1, dk(skin, 0.3));
  // hair
  const H = Lk.h, ht = hy + hh;
  if (!masked) {
    if (H === 'careca') {} else if (H === 'calvo') { R(hx0, ht - 2, 1, 2, hair); R(hx0 + hw - 1, ht - 2, 1, 2, hair); }
    else { R(hx0, ht - 1, hw, 2, hair); R(hx0 - (H === 'desgrenhado' ? 1 : 0), ht - 2, 1, 2, hair); R(hx0 + hw - 1 + (H === 'desgrenhado' ? 1 : 0), ht - 2, 1, 2, hair);
      if (H === 'longo' || H === 'ondulado') { R(hx0 - 1, hy, 1, hh, hair); R(hx0 + hw, hy, 1, hh, hair); }
      if (H === 'coque') R(-1, ht + 1, 3, 2, hair); if (H === 'penteado') R(hx0, ht, hw, 1, lt(hair, 0.15)); }
  }
  if (X.has('touca') || X.has('touca_babado')) R(hx0, ht, hw, 1, 0xf2eee4), X.has('touca_babado') && R(hx0 - 1, ht, hw + 2, 1, 0xf2eee4);
  if (X.has('laco')) R(-2, ht + 1, 5, 1, 0x0e0e10);
  if (X.has('tiara')) R(hx0, ht + 1, hw, 1, 0xdfe3ea), R(0, ht + 2, 1, 1, 0xffffff);
  if (X.has('cartola')) { R(hx0 - 1, ht, hw + 2, 1, 0x0e0e10); R(hx0, ht + 1, hw, 4, 0x16161a); }
  if (X.has('capuz')) { R(hx0 - 1, hy, 1, hh + 1, rc); R(hx0 + hw, hy, 1, hh + 1, rc); R(hx0, ht, hw, 2, rc); }
  if (X.has('sol')) { const c = 0xe8c050; R(hx0 - 2, hy - 1, hw + 4, hh + 3, c); R(hx0 - 3, hy + 1, 1, 2, c); R(hx0 + hw + 2, hy + 1, 1, 2, c); R(-1, ht + 2, 2, 2, c); R(-1, hy - 3, 2, 2, c); R(hx0 + 1, hy + 2, 1, 1, 0x3a2410); R(hx0 + hw - 2, hy + 2, 1, 1, 0x3a2410); }
  if (X.has('casaco')) { R(-h2 - 1, 1, 2, top - 1, 0xc8b48a); R(h2 - 1, 1, 2, top - 1, 0xb9a479); }
  return out;
}
const GREY = (c) => { const y = Math.round(((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11); const g = mix(y * 0x10101, 0x9aa0a8, 0.2); return g; };
function drawFig(r, Lk, x, y, o) {
  const a = figRects(Lk, o), b = r.batch; b.style(st);
  for (let i = 0; i < a.length; i += 5) {
    let c = a[i + 4]; if (o.dead) c = GREY(c);
    if (o.lying) b.rect(x - (a[i + 1] + a[i + 3]) + 9, y - 4 + a[i], a[i + 3], a[i + 2], c);   // turned on its side: feet to the left
    else b.rect(x + a[i], y - a[i + 1] - a[i + 3], a[i + 2], a[i + 3], c);
  }
}
/** a small portrait for the chips and the find buttons: the same figure, on a 2D canvas */
function figThumb(cv, Lk, dead) {
  const ctx = cv.getContext('2d'); cv.width = 16; cv.height = 24; ctx.clearRect(0, 0, 16, 24);
  const a = figRects(Lk, {});
  for (let i = 0; i < a.length; i += 5) { const c = dead ? GREY(a[i + 4]) : a[i + 4]; ctx.fillStyle = '#' + c.toString(16).padStart(6, '0'); ctx.fillRect(8 + a[i], 22 - a[i + 1] - a[i + 3], a[i + 2], a[i + 3]); }
}

// ---------------------------------------------------------------------------------------------------------------
// tokens: where each figure stands this frame (world px), on which floor, doing what
const TOK = {};   // id → { x, y, f, tx, ty, vis, walk, lying, dead, flip, phase, lid }
let pos = {}, TK = {}, FLASH = [];
const tok = (id) => TOK[id] || (TOK[id] = { x: 0, y: 0, f: -1, tx: 0, ty: 0, vis: false, walk: false, lid: null, at: 0 });
function placeAll() {
  const T = curT(), ch = S.mode === 'chap' ? sortedCh()[S.ci] : null, cb = CBY();
  updateReveal(T, ch); LE = {}; pos = where();
  const groups = {}; for (const id in pos) { if (S.hidden.has(id) || !cb[id]) continue; (groups[pos[id]] = groups[pos[id]] || []).push(id); }
  const talks = activeTalks(T, ch).filter((t) => pos[t.c] && pos[t.c] === pos[t.fala] && !S.hidden.has(t.c) && !S.hidden.has(t.fala)); TK = {}; TK_ = TK;
  for (const t of talks) { TK[t.c] = { o: t.fala, a: t.assunto }; TK[t.fala] = { o: t.c, a: t.assunto }; const g = groups[pos[t.c]]; g.splice(g.indexOf(t.fala), 1); g.splice(g.indexOf(t.c) + 1, 0, t.fala); }
  for (const id in TOK) TOK[id].vis = false;
  for (const lid in groups) {
    const l = LBY[lid], ids = groups[lid], n = ids.length;
    ids.forEach((id, i) => {
      let x, z;
      if (l.room) { const w = l.x1 - l.x0 - 2, d = l.z1 - l.z0 - 3, cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w) / d)))), rows = Math.ceil(n / cols), c = i % cols, rr = Math.floor(i / cols); x = l.x0 + 1 + (w * (c + 0.5)) / cols; z = l.z0 + 2.2 + (d * (rr + 0.5)) / rows; }
      else { const rad = n === 1 ? 0 : Math.min(l.r, 0.8 + n * 0.55), a = (i / n) * Math.PI * 2 + 0.4; x = l.x + Math.cos(a) * rad; z = l.z + Math.sin(a) * rad * 0.8; }
      const t = tok(id), [px, py] = P(x, z), st2 = ST[id] || '';
      t.vis = true; t.tx = px; t.ty = py; t.lid = lid; t.f = l.room ? l.lv : -1;
      t.lying = st2 === 'morto' || st2 === 'apagado' || st2 === 'dormindo' || st2 === 'acamado'; t.dead = st2 === 'morto'; t.hurt = st2 === 'ferido';
      if (!t.at) { t.x = px; t.y = py; t.at = 1; }
    });
  }
  // attacks that the clock just passed: a short flash where the victim stands, and a toast
  const prevT = S.lastT; S.lastT = T;
  if (prevT != null && T > prevT && T - prevT <= 90) {
    for (const a of D.entries.filter((e) => visE(e) && ((e.alvo && cb[e.alvo] && cb[e.c]) || (e.atacado && cb[e.c])) && tm(e.t) > prevT && tm(e.t) <= T)) {
      const vid = a.atacado ? a.c : a.alvo, v = TOK[vid]; if (v) FLASH.push({ x: v.tx, y: v.ty, t: 0 });
      toast(a.atacado ? `${short(cb[a.c].name)} is attacked!` : `${short(cb[a.c].name)} attacks ${short(cb[a.alvo].name)}!`);
      if ((S.follow === a.c || S.follow === vid) && v) lookAt(v.tx, v.ty - 8);
    }
  }
}
/** walking: the clock's position along the route between two entries, in world px */
function walkPos(id) {
  const T = S.Tf ?? S.T, w = walkPlan(id, T); if (!w) return null;
  const pts = w.ids.map((n) => { const q = NODE(n); return P(q[0], q[1]); }), fl = w.ids.map(NODEF), seg = [0];
  for (let k = 1; k < pts.length; k++) { const tele = (w.ids[k - 1] === 'st_b' && w.ids[k] === 'st_t') || (w.ids[k - 1] === 'st_t' && w.ids[k] === 'st_b'); seg.push(seg[k - 1] + (tele ? 0 : Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]))); }
  const d = w.f * seg[seg.length - 1]; let k = 1; while (k < seg.length - 1 && seg[k] < d) k++;
  const a = pts[k - 1], b = pts[k], u = (d - seg[k - 1]) / (seg[k] - seg[k - 1] || 1), fa = fl[k - 1], fb = fl[k];
  return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, f: fa >= 0 && fb >= 0 && fa !== fb ? fb : fa === fb ? fa : u < 1 ? fa : fb, dx: b[0] - a[0] };
}
let tick = 0;
function stepTokens() {
  tick++;
  for (const id in TOK) {
    const t = TOK[id]; if (!t.vis) continue;
    const w = !t.lying && S.mode === 'time' ? walkPos(id) : null;
    if (w) { if (Math.abs(w.dx) > 0.5) t.flip = w.dx < 0; t.x = w.x; t.y = w.y; t.f = w.f; t.walk = true; continue; }
    t.walk = false;
    const dx = t.tx - t.x, dy = t.ty - t.y, d = Math.hypot(dx, dy);
    if (TELE.has(id) || d > 160 || d < 0.6) { t.x = t.tx; t.y = t.ty; }
    else { const s = Math.min(d, 1.4); t.x += (dx / d) * s; t.y += (dy / d) * s; t.walk = true; if (Math.abs(dx) > 0.5) t.flip = dx < 0; }
    if (!t.walk) { const k = TK[id]; if (k && TOK[k.o]) t.flip = TOK[k.o].x < t.x; }
  }
}
const onFloor = (t) => t.f < 0 || t.f === S.floor;

// ---------------------------------------------------------------------------------------------------------------
// the app
let app = null, BAKE = null, FB = null;
const sceneDef = (a) => ({
  camera: CAM,
  enter() {
    const E = W.bakeEstate({ seed: 7, view: [VW, VH], LOCS, EDG, NODE });
    const H0 = W.bakeHouse({ seed: 7, view: [VW, VH], LOCS, DOORS, lv: 0 }), H1 = W.bakeHouse({ seed: 7, view: [VW, VH], LOCS, DOORS: UDOORS, lv: 1 });
    BAKE = { E, H: [H0, H1] }; buildLamps();
    a.renderer.preloadPalette('bh');
    setFloorLayers(0, a);
  },
  update() {
    stepTokens();
    const fid = S.follow; if (fid && TOK[fid] && TOK[fid].vis) { const t = TOK[fid]; if (t.f >= 0 && t.f !== S.floor) setFloor(t.f); CAMT.x = t.x - VW / 2; CAMT.y = t.y - 10 - VH / 2; clampCam(CAMT); }
    CAM.x += (CAMT.x - CAM.x) * 0.18; CAM.y += (CAMT.y - CAM.y) * 0.18;
    if (Math.abs(CAMT.x - CAM.x) < 0.5) CAM.x = CAMT.x; if (Math.abs(CAMT.y - CAM.y) < 0.5) CAM.y = CAMT.y;
    CAM.x = Math.round(CAM.x); CAM.y = Math.round(CAM.y);
    for (const f of FLASH) f.t++; FLASH = FLASH.filter((f) => f.t < 50);
  },
  render(r) {
    const T = S.Tf ?? curT(), n = nightness(T); r.fx.style({ blend: 'alpha', lit: false, z: 0.45 });
    // the lamps: rooms of the floor in view and the windows of the facade glow after dark
    if (n > 0.05 && BAKE && S.scene !== 'past' && !NOLAMPS) {
      const cx0 = CAM.x + VW / 2, cy0 = CAM.y + VH / 2, L = LAMPS[S.floor];
      L.sort((p, q) => Math.hypot(p.x - cx0, p.y - cy0) - Math.hypot(q.x - cx0, q.y - cy0));
      for (let i = 0; i < Math.min(LAMP_MAX, L.length); i++) { const l = L[i]; LT.x = l.x; LT.y = l.y; LT.radius = l.r; LT.aspect = l.a; LT.intensity = l.i * n; r.addLight(LT); }
    }
    // still water stirs: rows of the lake and the pool shift by whole px
    if (a.fx !== false) { const lk = LBY.lago, pl = LBY.espelho; r.fx.shimmer(W.wx(lk.x + 2) - 140, W.wy(lk.z + 1) - 70, 280, 140, 1, tick / 40); r.fx.shimmer(W.wx(pl.x - 5), W.wy(pl.z - 3), 10 * W.K, 6 * W.K, 1, tick / 30); }
    // the figures, back to front
    const list = Object.entries(TOK).filter(([, t]) => t.vis && onFloor(t)).sort((p, q) => p[1].y - q[1].y), cb = CBY();
    for (const [id, t] of list) {
      const c = cb[id]; if (!c) continue;
      const x = Math.round(t.x), y = Math.round(t.y), Lk = lookOf(c);
      const phase = t.walk ? (Math.floor(tick / 8) & 1) : 0, bob = !t.walk && TK[id] && Math.floor(tick / 18) % 3 === 0 ? 1 : 0;
      r.fx.ellipse(x, y, t.lying ? 9 : 5, 2, 0x000000, 0.35);
      drawFig(r, Lk, x, y - bob, { walk: t.walk, phase, lying: t.lying, dead: t.dead });
      if (t.hurt) { r.batch.rect(x - 1, y - 8, 2, 2, 0xc0202a); }
    }
  },
  drawUi(ui) {
    // rings under the followed, the chosen, the narrator and the highlighted, in exact colours; the attack flash
    const T = curT(), ch = S.mode === 'chap' ? sortedCh()[S.ci] : null, aids = aidenHosts(), cb = CBY();
    for (const id in TOK) {
      const t = TOK[id]; if (!t.vis || !onFloor(t) || !cb[id]) continue;
      const sel = S.sel === id || S.follow === id, nar = ch && ch.host === id, aid = S.aidHL && aids.includes(id), vil = S.vilHL && VIL.has(id);
      if (!sel && !nar && !aid && !vil) continue;
      const x = Math.round(t.x - CAM.x), y = Math.round(t.y - CAM.y), col = sel ? hx(cb[id].color) : nar || aid ? 0xffd84a : 0xe0302a;
      const w = t.lying ? 18 : 10;
      ui.rect(x - w / 2, y + 1, w, 1, col, 1); ui.rect(x - w / 2 + 1, y + 2, w - 2, 1, col, 0.7); ui.rect(x - w / 2 - 1, y, 1, 1, col, 0.7); ui.rect(x + w / 2, y, 1, 1, col, 0.7);
      if (nar) { ui.rect(x - 1, y - 26, 3, 3, 0xffd84a, 1); ui.rect(x, y - 23, 1, 2, 0xffd84a, 1); }
    }
    for (const f of FLASH) { const x = Math.round(f.x - CAM.x), y = Math.round(f.y - CAM.y), r = 4 + (f.t >> 2), a = Math.max(0, 1 - f.t / 50); ui.rect(x - r, y - 8, r * 2, 1, 0xff3030, a); ui.rect(x - r, y - 8 - r, 1, r * 2, 0xff3030, a); ui.rect(x + r, y - 8 - r, 1, r * 2, 0xff3030, a); }
  },
  inspect() { return { T: curT(), floor: S.floor, follow: S.follow, n: Object.values(TOK).filter((t) => t.vis).length }; },
  boxes() { return Object.entries(TOK).filter(([, t]) => t.vis && onFloor(t)).map(([id, t]) => ({ name: id, x: Math.round(t.x) - 4, y: Math.round(t.y) - 16, w: 8, h: 16 })); },
  cameras: { house: { cx: W.wx(0), cy: W.wy(-4) }, estate: { cx: W.wx(4), cy: W.wy(22) }, lake: { cx: W.wx(38), cy: W.wy(58) } },
});
let setFloorLayers = function (f, a = app) { if (!BAKE || !a) return; a.setLayers([...BAKE.E.layers, ...BAKE.H[f].baked.layers]); }
function setFloor(f) {
  if (S.floor === f) return; S.floor = f; setFloorLayers(f);
  $('#f0').setAttribute('aria-pressed', f === 0); $('#f1').setAttribute('aria-pressed', f === 1);
}
S.floor = 0;

// ---------------------------------------------------------------------------------------------------------------
// the DOM around the map
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 3800); };
const onRevealSwap = () => {};
const STKEY = 'hardcastle-';
try { S.aidHL = localStorage.getItem(STKEY + 'aidhl') !== '0'; S.vilHL = localStorage.getItem(STKEY + 'vilhl') === '1'; } catch (e) { S.aidHL = true; S.vilHL = false; }

function apply() {
  const T = curT(), ch = S.mode === 'chap' ? sortedCh()[S.ci] : null, cb = CBY();
  $('#clk').textContent = fmt(T); const mm = ((T % 1440) + 1440) % 1440;
  $('#hH').setAttribute('transform', `rotate(${((mm / 60) % 12) * 30})`); $('#hM').setAttribute('transform', `rotate(${(mm % 60) * 6})`);
  $('#clkSub').textContent = S.scene === 'past' ? '19 years earlier · the day Thomas died' : ch ? `Chapter ${ch.n} · narrated by ${short((cb[ch.host] || { name: '?' }).name)}` : 'By time';
  placeAll(); setLight(S.Tf ?? T);
  paintFinds(); $('#vChar').classList.toggle('dim', !(S.sel || S.follow));
  if (S.follow) { const fc = CBY()[S.follow]; if (fc) $('#folN').textContent = short(fc.name); }
  renderChips(); renderItin(); renderChapCard(); infoCard();
}
function infoCard() {
  const el = $('#doing'), id = S.follow || S.sel, c = CBY()[id], t = TOK[id]; if (!c || !t || !t.vis) { el.hidden = true; return; }
  const T = S.Tf ?? curT(), es = allEntries().filter((e) => e.c === id && LBY[e.l]).sort((a, b) => tm(a.t) - tm(b.t)); let hit = null, next = null;
  for (const e of es) { if (tm(e.t) <= T) hit = e; else if (!next) next = e; }
  const stt = ST[id], act = ACT[id];
  let what = t.walk && next && walkPlan(id, T) ? `On the way to: ${LBY[next.l].name}` : (hit && hit.n) || '';
  if (!t.walk && TK[id]) what = `Talking with ${short((CBY()[TK[id].o] || { name: '?' }).name)}` + (TK[id].a ? ` — ${TK[id].a}` : '');
  const tag = stt === 'morto' ? '† dead' : stt ? STN[stt] : (act && ACTN[act]) || '';
  el.hidden = false; el.style.setProperty('--c', c.color);
  el.querySelector('.dn').textContent = (aidenHosts().includes(id) ? 'Aiden · ' : '') + short(c.name);
  el.querySelector('.dl').textContent = (pos[id] ? LBY[pos[id]].name : '') + (hit && hit.ch ? ` · ch. ${hit.ch}` : '');
  el.querySelector('.dw').textContent = what + (tag ? ` (${tag})` : '');
}
// labels and bubbles over the canvas, placed every frame
const labelsEl = $('#labels'), LBL = {};
function frameToScreen(x, y) { const r = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect(); return [r.left - s.left + ((x - CAM.x) / VW) * r.width, r.top - s.top + ((y - CAM.y) / VH) * r.height]; }
function placeLabels() {
  const cb = CBY(), ch = S.mode === 'chap' ? sortedCh()[S.ci] : null, aids = aidenHosts(), used = new Set();
  for (const id in TOK) {
    const t = TOK[id], c = cb[id]; if (!t.vis || !onFloor(t) || !c) continue;
    const sel = S.sel === id || S.follow === id, nar = ch && ch.host === id;
    const [sx, sy] = frameToScreen(t.x, t.y - (t.lying ? 8 : 20));
    if (sx < -60 || sy < -20 || sx > stage.clientWidth + 60 || sy > stage.clientHeight + 30) continue;
    if (S.names || sel || nar) {
      const k = 'l' + id; used.add(k); const el = LBL[k] || (LBL[k] = labelsEl.appendChild(document.createElement('div')));
      const stt = ST[id]; el.className = 'lb' + (sel ? ' sel' : nar ? ' nar' : '') + (stt === 'morto' ? ' dead' : '');
      const txt = (nar ? 'Narrator · ' : S.aidHL && aids.includes(id) && sel ? 'Aiden · ' : '') + short(c.name); if (el.textContent !== txt) el.textContent = txt;
      el.style.left = sx + 'px'; el.style.top = sy - (TK[id] && !t.lying ? 20 : 0) + 'px';
    }
    if (TK[id] && !t.lying && !t.walk) { const k = 'b' + id; if (TK[TK[id].o] && id > TK[id].o) continue; used.add(k); const el = LBL[k] || (LBL[k] = labelsEl.appendChild(Object.assign(document.createElement('div'), { className: 'bub', textContent: '…' }))); el.style.left = sx + 'px'; el.style.top = sy - 2 + 'px'; }
    const stt = ST[id]; if (stt === 'dormindo' || stt === 'apagado') { const k = 'z' + id; used.add(k); const el = LBL[k] || (LBL[k] = labelsEl.appendChild(Object.assign(document.createElement('div'), { className: 'zz', textContent: 'z z' }))); el.style.left = sx + 8 + 'px'; el.style.top = sy + 'px'; }
  }
  for (const l of LOCS) {
    if (l.room) continue; const [sx, sy] = frameToScreen(W.wx(l.x), W.wy(l.z) + (l.id === 'floresta' ? 0 : 18));
    if (sx < -80 || sy < -20 || sx > stage.clientWidth + 80 || sy > stage.clientHeight + 20) continue;
    const k = 'p' + l.id; used.add(k); const el = LBL[k] || (LBL[k] = labelsEl.appendChild(Object.assign(document.createElement('div'), { className: 'pl', textContent: l.name.split(' (')[0] })));
    el.style.left = sx + 'px'; el.style.top = sy + 'px';
  }
  for (const k in LBL) if (!used.has(k)) { LBL[k].remove(); delete LBL[k]; }
}

// the clock face's ticks
$('#ticks').innerHTML = [...Array(12)].map((_, i) => `<rect x="-0.8" y="-17.5" width="1.6" height="${i % 3 ? 2 : 3.5}" fill="#3a2a14" transform="rotate(${i * 30})"/>`).join('');

// find buttons: Evelyn (with spoilers: the real one, disguised) and Anna
const fndId = (id) => (id === 'evelyn' && SPOIL && S.scene !== 'past' ? 'madeline' : id);
function paintFinds() {
  const cb = CBY();
  document.querySelectorAll('.fnd').forEach((b) => { const c = cb[fndId(b.dataset.id)]; b.style.display = c ? '' : 'none'; if (!c) return; const k = JSON.stringify([c.id, lookOf(c)]); if (b.dataset.k === k) return; b.dataset.k = k; b.innerHTML = '<canvas></canvas><span>' + esc(b.dataset.id === 'evelyn' ? 'Evelyn' : short(c.name).split(' ')[0]) + '</span>'; figThumb(b.querySelector('canvas'), lookOf(c)); });
}
document.querySelectorAll('.fnd').forEach((b) => { b.onclick = () => findChar(fndId(b.dataset.id)); });
function findChar(id) {
  const c = CBY()[id]; if (!c) return; S.hidden.delete(id); apply();
  if (!pos[id]) {
    const T = curT(), ts = allEntries().filter((e) => e.c === id && LBY[e.l]).map((e) => tm(e.t)).sort((a, b) => a - b), nx = ts.find((t) => t > T);
    if (nx == null) { toast(`${short(c.name)} has no recorded place yet.`); return; }
    if (S.mode !== 'time') setMode('time'); stop(); S.T = S.Tf = nx; $('#rng').value = nx; apply(); toast(`${short(c.name)} first appears at ${fmt(nx)}. Jumped to that time.`);
  }
  S.sel = id; follow(id); apply();
  const t = TOK[id]; if (t) { if (t.f >= 0) setFloor(t.f); lookAt(t.tx, t.ty - 10); }
  const stt = ST[id]; if (pos[id]) toast(`${short(c.name)} · ${LBY[pos[id]].name}` + (stt ? ` · ${STN[stt]}` : ACT[id] ? ` · ${ACTN[ACT[id]]}` : ''));
}
function follow(id) { S.follow = id; const c = CBY()[id]; $('#fol').style.display = 'flex'; $('#folN').textContent = c ? short(c.name) : ''; }
function unfollow() { S.follow = null; $('#fol').style.display = 'none'; }
$('#folX').onclick = () => { S.sel = null; unfollow(); apply(); };
function select(id) { if (S.sel === id) { S.sel = null; unfollow(); } else { S.sel = id; S.hidden.delete(id); follow(id); } apply(); }
function renderChips() {
  const cb = CBY(), aids = aidenHosts(), el = $('#chips');
  el.innerHTML = dchars().map((c) => `<button class="chip ${S.hidden.has(c.id) ? 'off' : ''} ${S.sel === c.id ? 'on' : ''} ${ST[c.id] === 'morto' ? 'gone' : ''}" data-id="${c.id}"><canvas></canvas>${esc(short(c.name))}${aids.includes(c.id) ? ' <small>· Aiden</small>' : ''}<small>${pos[c.id] ? ' ' + esc(LBY[pos[c.id]].name) : ''}${ST[c.id] ? ' · ' + STN[ST[c.id]] : ''}</small></button>`).join('');
  el.querySelectorAll('.chip').forEach((b) => { const c = cb[b.dataset.id]; figThumb(b.querySelector('canvas'), lookOf(c), ST[c.id] === 'morto'); b.onclick = () => { select(b.dataset.id); const t = TOK[b.dataset.id]; if (t && t.vis) { if (t.f >= 0) setFloor(t.f); lookAt(t.tx, t.ty - 10); } }; });
}
function renderItin() {
  const id = S.sel, c = CBY()[id], ul = $('#itin');
  if (!c) { $('#itT').textContent = 'Route'; $('#itHint').style.display = ''; ul.innerHTML = ''; return; }
  $('#itT').textContent = 'Route of ' + short(c.name); $('#itHint').style.display = 'none';
  const cb = CBY(), es = allEntries().filter((e) => e.c === id && LBY[e.l]).sort((a, b) => tm(a.t) - tm(b.t));
  ul.innerHTML = es.map((e) => `<li style="--c:${c.color}"><b>${esc(e.t)} · ${esc(LBY[e.l].name)}</b>${e.ch ? ` <small>ch. ${esc(e.ch)}</small>` : ''}${e.st && STN[e.st] ? ` <small style="color:#a8262c">${STN[e.st]}</small>` : ''}<br>${esc(e.n || '')}${e.fala && cb[e.fala] ? ` <small>talking with ${esc(short(cb[e.fala].name))}</small>` : ''}</li>`).join('');
}
function renderChapCard() {
  const el = $('#chapCard'); if (S.mode !== 'chap') { el.innerHTML = ''; return; }
  const c = sortedCh()[S.ci], cb = CBY(); if (!c) { el.innerHTML = ''; return; }
  el.innerHTML = `<b>Chapter ${esc(c.n)}</b> · ${esc(c.t)} · narrated by ${esc(short((cb[c.host] || { name: '?' }).name))}<br>${esc(c.s || '')}`;
  $('#cLbl').textContent = `Chapter ${c.n} · ${c.t}`;
}
function setMode(m) { S.mode = m; $('#mTime').setAttribute('aria-selected', m === 'time'); $('#mChap').setAttribute('aria-selected', m === 'chap'); $('#rngW').style.display = m === 'time' ? '' : 'none'; $('#chapW').style.display = m === 'chap' ? 'flex' : 'none'; stop(); apply(); }
$('#mTime').onclick = () => setMode('time'); $('#mChap').onclick = () => setMode('chap');
const goCh = (i) => { const n = sortedCh().length; S.ci = Math.max(0, Math.min(n - 1, i)); apply(); const c = sortedCh()[S.ci]; const t = c && TOK[c.host]; if (t && t.vis) { if (t.f >= 0) setFloor(t.f); lookAt(t.tx, t.ty - 10); } };
$('#cPrev').onclick = () => goCh(S.ci - 1); $('#cNext').onclick = () => goCh(S.ci + 1);
$('#rng').oninput = (e) => { stop(); S.T = S.Tf = +e.target.value; apply(); };
S.speed = 2.5; try { S.speed = +localStorage.getItem(STKEY + 'speed') || 2.5; } catch (e) {}
$('#spd').value = String([0.5, 1, 2.5, 5, 10].includes(S.speed) ? S.speed : 2.5); S.speed = +$('#spd').value;
$('#spd').onchange = (e) => { S.speed = +e.target.value; try { localStorage.setItem(STKEY + 'speed', S.speed); } catch (x) {} };
function stop() { S.playing = null; $('#play').textContent = '▶'; }
$('#play').onclick = () => {
  if (S.playing) return stop(); if (S.mode !== 'time') setMode('time');
  if (S.T >= 1435) S.T = S.Tf = S.scene === 'past' ? 480 : 180;
  const tokn = (S.playing = {}); $('#play').textContent = '❚❚'; let last = performance.now();
  const loop = (now) => { if (S.playing !== tokn) return; const dt = Math.min(100, now - last); last = now; S.Tf = Math.min(1435, (S.Tf ?? S.T) + (S.speed * dt) / 1000); const n = Math.floor(S.Tf); if (n !== S.T) { S.T = n; $('#rng').value = n; apply(); } else infoCard(); if (S.Tf >= 1435) return stop(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
};
// tools
$('#f0').onclick = () => setFloor(0); $('#f1').onclick = () => setFloor(1);
$('#zIn').onclick = () => setZoom(ZOOM + 1); $('#zOut').onclick = () => setZoom(ZOOM - 1);
$('#vHouse').onclick = () => { unfollow(); setZoom(1); VIEWS.house(); }; $('#vAll').onclick = () => { unfollow(); FIT_ALL(); };
$('#vChar').onclick = () => { const id = S.follow || S.sel; if (!id) return toast('Tap a character first to choose who to follow up close.'); const t = TOK[id]; if (!t || !t.vis) return findChar(id); S.sel = id; follow(id); apply(); if (FB) { setZoom(99); setZoom(99); } else setZoom(2); };
$('#moreBtn').onclick = (e) => { const t = $('.tools'), o = !t.classList.contains('open'); t.classList.toggle('open', o); e.currentTarget.setAttribute('aria-expanded', o); e.currentTarget.textContent = o ? 'Less' : 'More…'; };
$('#names').onclick = (e) => { S.names = !S.names; e.currentTarget.setAttribute('aria-pressed', S.names); };
S.names = false;
function paintHL() { $('#aidHL').setAttribute('aria-pressed', S.aidHL); $('#vilHL').setAttribute('aria-pressed', !!S.vilHL); $('#spoil').setAttribute('aria-pressed', SPOIL); }
$('#aidHL').onclick = () => { S.aidHL = !S.aidHL; try { localStorage.setItem(STKEY + 'aidhl', S.aidHL ? '1' : '0'); } catch (e) {} paintHL(); apply(); };
$('#vilHL').onclick = () => { S.vilHL = !S.vilHL; try { localStorage.setItem(STKEY + 'vilhl', S.vilHL ? '1' : '0'); } catch (e) {} paintHL(); apply(); if (S.vilHL) toast('Spoiler warning: Daniel, the footman and their allies now show up in red.'); };
$('#spoil').onclick = () => { SPOIL = !SPOIL; try { localStorage.setItem('hardcastle-spoil', SPOIL ? '1' : '0'); } catch (e) {} paintHL(); apply(); toast(SPOIL ? 'Spoilers on: the ending\'s reveals now show on the map.' : 'Spoilers off.'); };
const groupPick = () => { S.sel = null; unfollow(); };
$('#qAll').onclick = () => { groupPick(); S.hidden.clear(); apply(); };
$('#qNone').onclick = () => { groupPick(); D.chars.forEach((c) => S.hidden.add(c.id)); apply(); };
$('#qHosts').onclick = () => { groupPick(); S.hidden = new Set(D.chars.filter((c) => !c.host).map((c) => c.id)); apply(); };
$('#reset').onclick = () => { stop(); groupPick(); setFloor(0); S.T = S.Tf = S.scene === 'past' ? 480 : 180; $('#rng').value = S.T; S.ci = 0; S.hidden.clear(); for (const id in TOK) TOK[id].at = 0; VIEWS.house(); setZoom(1); if (S.mode === 'chap') setMode('time'); else apply(); };
function setScene(past) {
  if (past === (S.scene === 'past')) return; stop();
  if (past) { MAIN = D; D = JSON.parse(JSON.stringify(PAST)); S.scene = 'past'; if (S.mode === 'chap') setMode('time'); S.T = S.Tf = 480; }
  else { D = MAIN; S.scene = 'main'; S.T = S.Tf = 420; }
  $('#rng').value = S.T; groupPick(); S.hidden.clear(); S.lastT = null; for (const id in TOK) delete TOK[id];
  $('#past').setAttribute('aria-pressed', past); $('#past').textContent = past ? 'Back to the ball' : '19 years earlier';
  setFloor(0); VIEWS.all(); apply(); toast(past ? '19 years earlier: the day Thomas died. Times are approximate.' : 'Back to the day of the ball.');
}
$('#past').onclick = () => setScene(S.scene !== 'past');

// dragging moves the map; a tap picks a figure or a room
let drag = null;
const toWorld = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [CAM.x + ((cx - r.left) / r.width) * VW, CAM.y + ((cy - r.top) / r.height) * VH]; };
stage.addEventListener('pointerdown', (e) => { if (e.target !== canvas) return; drag = { x: e.clientX, y: e.clientY, cx: CAMT.x, cy: CAMT.y, moved: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const r = canvas.getBoundingClientRect(), k = VW / r.width;
  const dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k; drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  if (drag.moved > 6) { if (S.follow) unfollow(); CAMT.x = drag.cx - dx; CAMT.y = drag.cy - dy; clampCam(CAMT); CAM.x = Math.round(CAMT.x); CAM.y = Math.round(CAMT.y); }
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; canvas.classList.remove('drag');
  if (d.moved > 6) return;
  const [x, y] = toWorld(e.clientX, e.clientY); let best = null, bd = 12;
  for (const id in TOK) { const t = TOK[id]; if (!t.vis || !onFloor(t)) continue; const dd = Math.hypot(t.x - x, t.y - 8 - y); if (dd < bd) { bd = dd; best = id; } }
  if (best) return select(best);
  const mx = x / W.K + W.X0, mz = y / W.K + W.Z0;
  const l = LOCS.find((l) => l.room && l.lv === S.floor && mx >= l.x0 && mx <= l.x1 && mz >= l.z0 && mz <= l.z1) || LOCS.filter((l) => !l.room).find((l) => Math.hypot(l.x - mx, l.z - mz) < l.r + 2);
  if (!l) return;
  const here = Object.keys(pos).filter((id) => pos[id] === l.id && !S.hidden.has(id)).map((id) => short(CBY()[id].name));
  toast(`${l.name} at ${fmt(curT())}: ` + (here.length ? here.join(', ') : 'nobody'));
};
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', (e) => { drag = null; canvas.classList.remove('drag'); });
stage.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(ZOOM + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });

// the gate: spoilers or not, once per visit
const gate = $('#gate'); let seen = false; try { seen = sessionStorage.getItem('hardcastle-gate') === '1'; } catch (e) {}
const go = (sp) => { if (SPOIL !== sp) { SPOIL = sp; try { localStorage.setItem('hardcastle-spoil', SPOIL ? '1' : '0'); } catch (e) {} paintHL(); apply(); } try { sessionStorage.setItem('hardcastle-gate', '1'); } catch (e) {} gate.remove(); };
if (seen || new URLSearchParams(location.search).has('nogate')) gate.remove(); else { $('#gNo').onclick = () => go(false); $('#gYes').onclick = () => go(true); }

// start
S.T = S.Tf = +(new URLSearchParams(location.search).get('t') || 420); $('#rng').value = S.T;
paintHL();
try {
  if (new URLSearchParams(location.search).has('fallback')) throw new Error('fallback asked for');
  app = await createApp({ canvas, width: VW, height: VH, seed: 7, scenes: { main: sceneDef }, initial: 'main' });
  app.renderer.setAutoQuality && app.renderer.setAutoQuality(true);
  $('#loading').style.display = 'none';
  apply(); setLight(curT());
  startView();
  app.start();
} catch (err) {
  console.warn('WebGL renderer unavailable, drawing with the 2D fallback:', err && err.message);
  app = null; startFallback();
}

function startView() { const q = new URLSearchParams(location.search); if (q.get('floor') === '1') setFloor(1); if (q.get('view')) { VIEWS[q.get('view')](); CAM.x = CAMT.x; CAM.y = CAMT.y; } }

// ---------------------------------------------------------------------------------------------------------------
// 2D FALLBACK: some graphics cards cannot build the engine's lighting shaders. Then the same baked art (albedo,
// normals, depth, occluders) is lit here on the CPU: a key from the clock with short cast shadows, lamps after dark,
// light in whole bands so it stays pixel art. Drawn to a plain 2D canvas at the same whole-px scale.
function startFallback() {
  const old = canvas, cv = document.createElement('canvas');
  cv.id = 'view'; cv.tabIndex = 0; cv.setAttribute('aria-label', old.getAttribute('aria-label')); cv.style.cssText = old.style.cssText;
  old.replaceWith(cv); canvas = cv;
  const LEVELS = [0.5, 1, 2, 3, 4];   // css px per world px: 0.5 shows the whole estate, 2 is the opening view
  let li = stage.clientWidth >= 900 ? 1 : 2;
  const fit = (keep) => {
    const s = LEVELS[li], cx = CAM.x + VW / 2, cy = CAM.y + VH / 2;
    VW = Math.max(160, Math.ceil(stage.clientWidth / s)); VH = Math.max(100, Math.ceil(stage.clientHeight / s));
    cv.width = VW; cv.height = VH; cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px';
    cv.style.marginLeft = -(VW * s) / 2 + 'px'; cv.style.marginTop = -(VH * s) / 2 + 'px'; cv.style.transform = 'none';
    ctx.imageSmoothingEnabled = false; ZOOM = s;
    if (keep !== false) { CAM.x = CAMT.x = Math.round(cx - VW / 2); CAM.y = CAMT.y = Math.round(cy - VH / 2); clampCam(CAMT); }
  };
  setZoom = (z) => { li = Math.max(0, Math.min(LEVELS.length - 1, li + (z > ZOOM ? 1 : z < ZOOM ? -1 : 0))); fit(); };
  FIT_ALL = () => { li = 0; fit(false); lookAt(W.WW / 2, W.WH / 2, true); };
  $('#vHouse').onclick = () => { unfollow(); li = stage.clientWidth >= 900 ? 1 : 2; fit(false); VIEWS.house(); };
  addEventListener('resize', () => fit());
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const E = W.bakeEstate({ seed: 7, view: [VW, VH], LOCS, EDG, NODE });
  const H0 = W.bakeHouse({ seed: 7, view: [VW, VH], LOCS, DOORS, lv: 0 }), H1 = W.bakeHouse({ seed: 7, view: [VW, VH], LOCS, DOORS: UDOORS, lv: 1 });
  BAKE = { E, H: [H0, H1] }; buildLamps();
  const N = W.WW * W.WH, bufsOf = (b) => Object.values(b.buffers || {}).filter((x) => x && x.albedo);
  // per floor: the nearest painted px of every layer
  const FL = [H0, H1].map((H) => {
    const alb = new Uint8Array(N * 3), nrm = new Int8Array(N * 2), zb = new Uint8Array(N), occ = new Uint8Array(N), emi = new Uint8Array(N);
    for (const pb of [...bufsOf(E), ...bufsOf(H.baked)]) {
      if (pb.w !== W.WW || pb.h !== W.WH) continue;
      const A = pb.albedo, X = pb.aux;
      for (let i = 0; i < N; i++) {
        const z = X[i * 4]; if (!z || (zb[i] && zb[i] < z)) continue;
        zb[i] = z; alb[i * 3] = A[i * 4]; alb[i * 3 + 1] = A[i * 4 + 1]; alb[i * 3 + 2] = A[i * 4 + 2]; occ[i] = A[i * 4 + 3];
        emi[i] = X[i * 4 + 1]; nrm[i * 2] = X[i * 4 + 2] - 128; nrm[i * 2 + 1] = X[i * 4 + 3] - 128;
      }
    }
    return { alb, nrm, zb, occ, emi, img: new ImageData(W.WW, W.WH), key: '' };
  });
  const off = document.createElement('canvas'); off.width = W.WW; off.height = W.WH; const octx = off.getContext('2d');
  const LV = new Float32Array(N * 3);
  let litKey = '';
  function relight(T) {
    const f = FL[S.floor], key = S.floor + '|' + Math.round(T / 10) + '|' + S.scene; if (key === litKey) return; litKey = key;
    const L0 = lightAt(T), n = nightness(T), az = (L0.az * Math.PI) / 180, el = (L0.el * Math.PI) / 180;
    const lx = Math.cos(az), ly = -Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    const kc = [((L0.col >> 16) & 255) / 255, ((L0.col >> 8) & 255) / 255, (L0.col & 255) / 255].map((v) => v * L0.int);
    const amb = L0.amb.map((v) => Math.min(1, v * 1.6 + 0.08));
    const reach = Math.max(3, Math.min(14, Math.round(7 / Math.tan(Math.max(0.2, el)))));
        for (let y = 0; y < W.WH; y++) for (let x = 0; x < W.WW; x++) {
      const i = y * W.WW + x, z = f.zb[i]; if (!z) { LV[i * 3] = LV[i * 3 + 1] = LV[i * 3 + 2] = 0; continue; }
      const nx = f.nrm[i * 2] / 127, ny = f.nrm[i * 2 + 1] / 127, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      let lam = Math.max(0, nx * lx * ce + ny * ly * ce + nz * se) * 0.6 + 0.4;
      if (f.occ[i] < 128) {
        for (let k = 1; k <= reach; k++) { const qx = Math.round(x + lx * k), qy = Math.round(y + ly * k); if (qx < 0 || qy < 0 || qx >= W.WW || qy >= W.WH) break; const j = qy * W.WW + qx; if (f.occ[j] >= 128 && f.zb[j] && f.zb[j] + 2 < z) { lam *= 0.35; break; } }
      }
      LV[i * 3] = amb[0] + kc[0] * lam; LV[i * 3 + 1] = amb[1] + kc[1] * lam; LV[i * 3 + 2] = amb[2] + kc[2] * lam;
    }
    if (n > 0.05 && S.scene !== 'past') {
      for (const l of LAMPS[S.floor]) {
        const r = l.r * 1.1, x0 = Math.max(0, Math.floor(l.x - r)), x1 = Math.min(W.WW - 1, Math.ceil(l.x + r)), y0 = Math.max(0, Math.floor(l.y - r * l.a)), y1 = Math.min(W.WH - 1, Math.ceil(l.y + r * l.a));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - l.x, (y - l.y) / l.a) / r; if (d >= 1) continue;
          const i = y * W.WW + x, w = Math.ceil((1 - d) * 3) / 3 * l.i * n * 0.5;
          LV[i * 3] = Math.min(1.05, LV[i * 3] + w); LV[i * 3 + 1] = Math.min(0.95, LV[i * 3 + 1] + w * 0.8); LV[i * 3 + 2] = Math.min(0.8, LV[i * 3 + 2] + w * 0.5);
        }
      }
    }
    const D = f.img.data;
    for (let i = 0; i < N; i++) {
      const o = i * 4; if (!f.zb[i]) { D[o + 3] = 255; D[o] = D[o + 1] = D[o + 2] = 10; continue; }
      const e = f.emi[i] / 255;
      for (let c = 0; c < 3; c++) { const l = Math.round(Math.min(1.25, LV[i * 3 + c] + e) * 8) / 8; D[o + c] = Math.min(255, f.alb[i * 3 + c] * l); }
      D[o + 3] = 255;
    }
    octx.putImageData(f.img, 0, 0);
  }
  FB = { lightAt: (x, y) => { const i = (Math.max(0, Math.min(W.WH - 1, y | 0)) * W.WW + Math.max(0, Math.min(W.WW - 1, x | 0))) * 3; return [Math.min(1.2, LV[i]), Math.min(1.2, LV[i + 1]), Math.min(1.2, LV[i + 2])]; } };
  const tint = (c, l, dead) => { if (dead) c = GREY(c); return `rgb(${Math.min(255, ((c >> 16) & 255) * l[0]) | 0},${Math.min(255, ((c >> 8) & 255) * l[1]) | 0},${Math.min(255, (c & 255) * l[2]) | 0})`; };
  setFloorLayers = () => { litKey = ''; };
  fit(false); VIEWS.house(); CAM.x = CAMT.x; CAM.y = CAMT.y;
  $('#loading').style.display = 'none';
  apply(); startView();
  let acc = 0, last = performance.now();
  const frame = (now) => {
    acc += Math.min(200, now - last); last = now;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; sceneDef(null).update.call(null); }
    relight(S.Tf ?? curT());
    ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, VW, VH);
    ctx.drawImage(off, -CAM.x, -CAM.y);
    const list = Object.entries(TOK).filter(([, t]) => t.vis && onFloor(t)).sort((p, q) => p[1].y - q[1].y), cb = CBY();
    for (const [id, t] of list) {
      const c = cb[id]; if (!c) continue;
      const x = Math.round(t.x - CAM.x), y = Math.round(t.y - CAM.y), Lk = lookOf(c), l = FB.lightAt(t.x, t.y + 1).map((v) => Math.max(0.55, v));
      const phase = t.walk ? (Math.floor(tick / 8) & 1) : 0, bob = !t.walk && TK[id] && Math.floor(tick / 18) % 3 === 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - (t.lying ? 9 : 4), y - 1, t.lying ? 18 : 8, 2);
      const a = figRects(Lk, { walk: t.walk, phase });
      for (let i = 0; i < a.length; i += 5) {
        ctx.fillStyle = tint(a[i + 4], l, t.dead);
        if (t.lying) ctx.fillRect(x - (a[i + 1] + a[i + 3]) + 9, y - 4 + a[i], a[i + 3], a[i + 2]);
        else ctx.fillRect(x + a[i], y - bob - a[i + 1] - a[i + 3], a[i + 2], a[i + 3]);
      }
      if (t.hurt) { ctx.fillStyle = '#c0202a'; ctx.fillRect(x - 1, y - 8, 2, 2); }
    }
    const ui = { rect: (x, y, w, h, c, al) => { ctx.globalAlpha = al; ctx.fillStyle = '#' + c.toString(16).padStart(6, '0'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; } };
    sceneDef(null).drawUi(ui);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

(function lbl() { placeLabels(); requestAnimationFrame(lbl); })();

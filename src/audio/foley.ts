// Short non-musical transients. The envelopes model contact, material resonance,
// friction and releases independently, in milliseconds. No samples or network.
export const lengths = {
  'guard.gain':90,'guard.full':130,'guard.partial':65,'guard.break':70,
  'hit.hp':132,evade:110,'status.opening':75,ko:180,
  'launch.pen':85,'launch.case':111,'launch.EN':109,'launch.SC':130,'launch.cool':118,
  'launch.TE':106,'launch.PE':111,'launch.book':96,'launch.scooter':140,'launch.speaker':120,
  'launch.teacherEN':102,'launch.teacherSC':124,'launch.teacherTE':120,'launch.teacherPE':124,
  'launch.device':97
}
export type Cue=keyof typeof lengths
export type SoundKey=Exclude<Cue,'guard.break'>
export function layers(key:SoundKey,breakGuard=true):[Cue,number,number][]{
  if(key!=='guard.partial')return [[key,0,1]]
  const result:[Cue,number,number][]=[[key,0,.78]]
  if(breakGuard)result.push(['guard.break',12,.54])
  result.push(['hit.hp',26,1])
  return result
}
export function render(key:Cue, rate:number) {
  const ms=lengths[key]
  const out=new Float32Array(Math.ceil(rate*ms/1000))
  let seed=31
  for(const char of key) seed=(seed*151+char.charCodeAt(0))>>>0
  let low=0,mid=0
  for(let i=0;i<out.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const n=seed/2147483648-1
    low+=.09*(n-low)
    mid+=.47*(n-mid)
    const high=n-mid,t=i*1000/rate,x=t/ms
    const ring=(hz:number,glide=0)=> Math.sin(.002*Math.PI*t*(hz+glide*x))
    const fall=(time:number,delay=0)=>t<delay?0:Math.exp((delay-t)/time)
    const rush=Math.sin(Math.PI*x)**2
    const chatter=(hz:number)=>Math.max(0,ring(hz))**6
    const book=fall(30)*(.54*ring(163,-48)+low)+high*fall(4)
    const rubber=fall(32)*ring(367,-176)+low*fall(21)
    const teeth=chatter(95)*(mid+.36*ring(1660))
    const glass=fall(44)*(.32*ring(3261)+.16*ring(5230))
    let v:number
    switch(key){
      case 'guard.gain':v=rush*(mid+.48*high)*(.34+chatter(61));break
      case 'guard.full':v=book+.19*ring(1820)*fall(39)+.11*ring(2891)*fall(31);break
      case 'guard.partial':v=book+low*fall(28);break
      case 'guard.break':v=high*(fall(11)+fall(8,14))+chatter(178)*mid*fall(33);break
      case 'hit.hp':v=fall(32)*(.83*ring(129,-66)+1.4*low)+mid*fall(10);break
      case 'evade':v=rush*low*1.5+fall(15,68)*(.48*high+.2*ring(810,100));break
      case 'status.opening':v=rush*chatter(135)*(n+.32*ring(740,560));break
      case 'ko':v=rubber*.65+fall(28,103)*(.65*ring(107)+low*1.1)+mid*fall(9,105);break
      case 'launch.pen':v=rush*(high*.35+mid*.34+.1*ring(1450,-371));break
      case 'launch.case':v=rush*(1.46*low+teeth*.24);break
      case 'launch.EN':v=mid*fall(18)+rush*high*chatter(44)+ring(2310)*fall(12,73)*.2;break
      case 'launch.SC':v=glass+(mid+low)*rush*.56;break
      case 'launch.cool':v=(high*.63+mid*.51)*rush;break
      case 'launch.TE':v=teeth*fall(88)+rubber*.45;break
      case 'launch.device':v=rubber*.74+ring(730,-520)*fall(36)*.19;break
      case 'launch.PE':v=high*fall(27)+rubber*.45+mid*chatter(34)*rush;break
      case 'launch.book':v=(.46+chatter(38))*rush*(mid+high*.24);break
      case 'launch.scooter':v=(low*1.34+chatter(51)*mid+.13*ring(380,210))*rush;break
      case 'launch.speaker':v=ring(82,31)*rush*(.5+chatter(23)*.23)+low*fall(20);break
      case 'launch.teacherEN':v=(high*.58+ring(1210,387)*.19)*chatter(33)+low*fall(15);break
      case 'launch.teacherSC':v=glass+fall(33,47)*(.31*ring(2740)+mid);break
      case 'launch.teacherTE':v=teeth*rush+glass*.48+low*chatter(30);break
      case 'launch.teacherPE':v=rubber*.7+mid*fall(24,62)+ring(1160,-543)*.14*rush;break
    }
    out[i]=Math.tanh(v)*.67*Math.min(1,t*2,(ms-t)*.2)
  }
  return out
}

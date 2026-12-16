import { memo, type CSSProperties } from "react";
import master from "./kalends-mark-on-dark.svg?raw";

// Build the bevels on the brand master's actual twelve silhouettes.
const sectors = master.match(/ d="([^"]+)"/)?.[1].match(/M[^Z]+Z/g) ?? [];
// The bevels use one outer arc and two radial edges per sector. If a new
// master changes that geometry, the importing page shows its flat mark.
if (sectors.length !== 12 || sectors.some(path => path.match(/[\d.]+/g)?.length !== 13)) {
  throw new Error("Unsupported Kalends artwork");
}
const months = ["January","February","March","April","May","June",
  "July","August","September","October","November","December"];
const many = <T,>(count:number, fn:(i:number)=>T) => Array.from({length:count},(_,i)=>fn(i));
const blend = (a:number,b:number,t:number) => (a + (b-a)*t).toFixed(3);
const at = (x:number,y:number) => x+" "+y;
const coordinate = (i:number) => {
  const a=i*2.39996323;
  const r=252+504*((Math.sin(i*516.8)+1)*.5)**1.25;
  return {x:500+r*Math.sin(a),y:465+r*Math.cos(a)};
};

// Snapshot the reporting calendar when the artwork mounts. Each month has
// its own arc. Place the light halfway through the current Pacific day.
function calendar() {
  const date = new Intl.DateTimeFormat("en-US",{
    timeZone:"America/Los_Angeles",month:"numeric",day:"numeric",year:"numeric",
  }).formatToParts(new Date());
  const part = (type:string)=>Number(date.find(p=>p.type===type)?.value);
  const month = part("month");
  const days = new Date(Date.UTC(part("year"),month,0)).getUTCDate();
  return {sector:month-1, progress:(part("day")-.5)/days};
}

function Sector({d,i,day}:{d:string;i:number;day:ReturnType<typeof calendar>}) {
  const [ax,ay,,,,,,bx,by,cx,cy,dx,dy]=d.match(/[\d.]+/g)!.map(Number);
  const midX=(ax+bx)/2,midY=(ay+by)/2;
  const innerX=(cx+dx)/2,innerY=(cy+dy)/2;
  const edge = "M"+at(ax,ay)+"A32 32 0 0 0 "+at(bx,by);
  const drift = {
    "--i":i, "--fall":(midY-32)*.4+"px", "--spread":(midX-32)*.46+"px",
    "--lift-x":(midX-32)*.122+"px", "--lift-y":(midY-32)*.122-.58+"px",
  } as CSSProperties;
  const tilt = [0,12,19,14,3,-11,-17,-24,-21,-9,5,17][i];
  const start = Math.atan2(ay-32,ax-32);
  const end = Math.atan2(by-32,bx-32);
  const angle = start-((start-end+2*Math.PI)%(2*Math.PI))*day.progress;
  const glass = <g className="fin">
    <defs>
      <linearGradient gradientUnits="userSpaceOnUse" id={"lacquer"+i} x1={midX} y1={midY} x2={innerX} y2={innerY}
        gradientTransform={"rotate("+tilt+" "+at(midX,midY)+")"}>
        <stop stopColor="var(--fl-shell)"/><stop offset=".027" stopColor="var(--fl-crimson)"/>
        <stop offset=".22" stopColor="var(--fl-garnet)"/><stop offset=".54" stopColor="var(--fl-plum)"/>
        <stop offset=".82" stopColor="var(--fl-ruby)"/><stop offset=".987" stopColor="var(--fl-peach)"/>
        <stop offset="1" stopColor="var(--fl-cream)"/>
      </linearGradient>
      <linearGradient id={"rib"+i} gradientUnits="userSpaceOnUse" x1={ax} y1={ay} x2={bx} y2={by}>
        <stop stopColor="var(--fl-apricot)" stopOpacity=".88"/><stop offset=".045" stopColor="var(--fl-shell)" stopOpacity=".42"/>
        <stop offset=".19" stopColor="var(--fl-coral)" stopOpacity=".18"/><stop offset=".51" stopColor="var(--fl-ruby)" stopOpacity=".12"/>
        <stop offset=".82" stopColor="var(--fl-shadow)" stopOpacity=".55"/><stop offset=".97" stopColor="var(--fl-shadow)" stopOpacity=".64"/>
        <stop offset="1" stopColor="var(--fl-peach)" stopOpacity=".85"/>
      </linearGradient>
      <clipPath id={"cut"+i}><path d={d}/></clipPath>
    </defs>
    <g fill="var(--fl-plum)" stroke="var(--fl-coral)" strokeWidth=".065">
      <path d={edge+"l.74 1.2A32 32 0 0 1 "+at(ax+.74,ay+1.2)+"Z"}/>
      <path d={"M"+at(bx,by)+"L"+at(cx,cy)+"l.74 1.2L"+at(bx+.74,by+1.2)+"Z"}/>
      <path d={"M"+at(ax,ay)+"L"+at(dx,dy)+"l.74 1.2L"+at(ax+.74,ay+1.2)+"Z"}/>
    </g>
    <path fill={"url(#lacquer"+i+")"} d={d}/>
    <g clipPath={"url(#cut"+i+")"}>
      <path fill={"url(#rib"+i+")"} d={d}/>
      <path fill="url(#film)" d={d}/>
      {[true, false].map(strong => (
        <path key={String(strong)} fill="none" stroke="var(--fl-sand)" strokeWidth=".045"
          opacity={strong ? .17 : .085}
          d={many(27, n => {
            if ((n % 3 === 0) !== strong) return "";
            const p = (n + 1) / 28;
            return "M"+blend(ax,bx,p)+" "+blend(ay,by,p)+"L"+blend(dx,cx,p)+" "+blend(dy,cy,p);
          }).join("")} />
      ))}
      <path d={d} fill="none" stroke="var(--fl-shell)" strokeWidth=".67" opacity=".22"/>
      <path className="flash" d={d} fill="url(#lit)"/>
      <path className="reflection" d={d} fill="url(#lit)" stroke="var(--fl-light)" strokeWidth=".52"/>
    </g>
    <path className="rim" d={d} fill="none" stroke="url(#rim)" strokeWidth=".126" strokeLinejoin="round"/>
    <path d={edge} fill="none" stroke="var(--fl-sand)" strokeWidth=".13" opacity=".78"/>
    <path d={"M"+at(ax,ay)+"L"+at(dx,dy)+" "+at(cx,cy)} fill="none" stroke="var(--fl-cream)" strokeWidth=".116"/>
    {i===day.sector && <g>
      <path d={edge} fill="none" stroke="var(--fl-light)" strokeWidth=".22"/>
      <g transform={"translate("+at(32+32*Math.cos(angle),32+32*Math.sin(angle))+")"}>
        <circle r="5.4" fill="url(#star)"/>
        <path d="M0 -2.6Q.08 -.08 3.9 0Q.08 .08 0 2.6Q-.08 .08 -3.9 0Q-.08 -.08 0 -2.6" fill="var(--fl-light)"/>
        <circle r=".39" fill="var(--fl-light)"/>
      </g>
    </g>}
  </g>;
  return <g className="month" style={drift}>
    <path className="recess" d={d} fill="url(#shade)" stroke="var(--fl-shell)" strokeOpacity=".45" strokeWidth=".095"/>
    <g className="lift">{glass}</g>
    <text className="month-name" x="32" y="17.55" textAnchor="middle" fill="var(--fl-engraving)">{months[i]}</text>
    {/* Hold the hit area in place as the glass rises out from under the pointer. */}
    <path className="month-hit" d={d} fill="transparent" stroke="transparent" strokeWidth=".85"/>
  </g>;
}

function Sun(){
  return <g className="pearl">
    <defs>
      <radialGradient id="lamp" cx=".34" cy=".15" r=".95">
        <stop stopColor="var(--fl-apricot)"/><stop offset=".35" stopColor="var(--fl-peach)"/>
        <stop offset=".74" stopColor="var(--fl-sunset)"/><stop offset=".9" stopColor="var(--fl-cherry)"/><stop offset="1" stopColor="var(--fl-apricot)"/>
      </radialGradient>
      <radialGradient id="lens" cx=".45" cy=".51" r=".55">
        <stop offset=".75" stopColor="var(--fl-shell)" stopOpacity="0"/>
        <stop offset=".89" stopColor="var(--fl-light)" stopOpacity=".54"/>
        <stop offset=".935" stopColor="var(--fl-shell)" stopOpacity=".18"/>
        <stop offset="1" stopColor="var(--fl-light)"/>
      </radialGradient>
      <clipPath id="disc"><circle cx="32" cy="16.6" r="15.7"/></clipPath>
    </defs>
    <circle cx="32" cy="16.6" r="15.7" fill="url(#lamp)" />
    <g clipPath="url(#disc)">
      {many(56,i=><path key={i} d={"M10 "+(24+i*.14)+" Q29 "+(16+i*.44)+" 53 "+(18+i*.32)}
        stroke="var(--fl-cream)" strokeWidth=".066" opacity={.09+.003*i} fill="none"/>)}
    </g>
    <circle cx="32" cy="16.6" r="15.7" fill="url(#lens)" stroke="var(--fl-gold)" strokeWidth=".165" />
    <circle cx="32" cy="16.6" r="15.29" fill="none" stroke="var(--fl-cream)" strokeWidth=".064"/>
  </g>;
}

// Group strokes of the same weight into a single path for each ring.
const ticks = [
  { step: 20, inner: 316, outer: 352, opacity: .8 },
  { step: 5, inner: 322, outer: 335, opacity: .42 },
  { step: 1, inner: 328, outer: 335, opacity: .24 },
].map(({ step, inner, outer, opacity }) => ({
  opacity,
  path: many(240, i => {
    if ((i % 20 === 0 ? 20 : i % 5 === 0 ? 5 : 1) !== step) return "";
    const angle = i * Math.PI / 120;
    const point = (r: number) => at(+(r * Math.sin(angle)).toFixed(2), +(-r * Math.cos(angle)).toFixed(2));
    return "M" + point(inner) + "L" + point(outer);
  }).join(""),
}));

function Dial() {
  return <g className="dial" fill="none" stroke="var(--fl-shell)" transform="translate(500 465)">
    <circle r="278" strokeOpacity=".30" strokeWidth=".8"/>
    <circle r="335" strokeOpacity=".22" strokeWidth=".8"/>
    <circle r="390" strokeOpacity=".14" strokeWidth=".8"/>
    <circle r="452" strokeOpacity=".085" strokeWidth=".8"/>
    <circle r="299" strokeOpacity=".25" strokeDasharray="1 9"/>
    {ticks.map(({ path, opacity }) => <path key={opacity} d={path} strokeOpacity={opacity} />)}
    {many(12,i=><g key={i} transform={"rotate("+i*30+")"}>
      <circle cy="-390" r={i===0?3:2} fill="var(--fl-sand)" stroke="none" opacity=".8"/>
      {i%3===0 && <path d="M0 -432v20m-5-10h10" strokeOpacity=".64"/>}
    </g>)}
    <g className="orbit">
      <path d="M-335 0A335 335 0 0 1 0 -335" stroke="url(#comet)" strokeWidth="1.3"/>
      <circle cx="0" cy="-335" r="19" fill="url(#star)" stroke="none"/>
      <circle cx="0" cy="-335" r="3" fill="var(--fl-cream)" strokeWidth=".8"/>
    </g>
  </g>;
}

export default memo(function FirstLight(){
  const day = calendar();
  return <div className="scene" aria-hidden="true">
    <svg className="sky" viewBox="0 0 1000 1000" fill="none">
      <defs>
        <linearGradient id="comet"><stop stopColor="var(--fl-shell)" stopOpacity="0"/><stop offset="1" stopColor="var(--fl-apricot)"/></linearGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--fl-gold)"/><stop offset=".38" stopColor="var(--fl-blush)"/><stop offset=".66" stopColor="var(--fl-apricot)"/><stop offset="1" stopColor="var(--fl-coral)"/>
        </linearGradient>
        <linearGradient id="shade" x2=".18" y2="1">
          <stop stopColor="var(--fl-wine)"/><stop offset=".55" stopColor="var(--fl-shadow)"/><stop offset="1" stopColor="var(--fl-burgundy)"/>
        </linearGradient>
        <linearGradient id="lit"><stop stopColor="var(--fl-blush)"/><stop offset=".45" stopColor="var(--fl-gold)"/><stop offset="1" stopColor="var(--fl-blush)"/></linearGradient>
        <linearGradient id="film" gradientUnits="userSpaceOnUse" x1="25" y1="12" x2="39" y2="66">
          <stop stopColor="var(--fl-sunset)" stopOpacity=".21"/><stop offset=".25" stopColor="var(--fl-blush)" stopOpacity=".47"/>
          <stop offset=".45" stopColor="var(--fl-blush)" stopOpacity=".03"/><stop offset=".65" stopColor="var(--fl-shadow)" stopOpacity=".20"/>
          <stop offset=".98" stopColor="var(--fl-ember)" stopOpacity=".58"/>
        </linearGradient>
        <radialGradient id="star"><stop stopColor="var(--fl-gold)"/><stop offset=".16" stopColor="var(--fl-glow)" stopOpacity=".7"/><stop offset="1" stopColor="var(--fl-ember)" stopOpacity="0"/></radialGradient>
        <linearGradient id="edge">
          <stop stopColor="var(--fl-garnet)" stopOpacity="0"/><stop offset=".23" stopColor="var(--fl-coral)" stopOpacity=".3"/>
          <stop offset=".44" stopColor="var(--fl-glow)"/><stop offset=".499" stopColor="var(--fl-light)"/><stop offset=".55" stopColor="var(--fl-glow)"/>
          <stop offset=".77" stopColor="var(--fl-rose)" stopOpacity=".4"/><stop offset="1" stopColor="var(--fl-rose)" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id="ground" cx=".5" cy="0" r=".65">
          <stop stopColor="var(--fl-ruby)"/><stop offset=".22" stopColor="var(--fl-wine)"/><stop offset=".5" stopColor="var(--fl-shadow)"/>
          <stop offset="1" stopColor="var(--fl-night)"/>
        </radialGradient>
        <path id="line" d="M-640 1200Q500 380 1640 1200"/>
      </defs>
      <g className="stars">
        {many(315,i=>{const {x,y}=coordinate(i);
          return <circle cx={x} cy={y} key={i} r={i % 17 === 0 ? 1.6 : .4 + (i % 6) * .109} opacity={.08+(i%8)*.054} fill="var(--fl-sand)"/>})}
      </g>
      <g className="halo"><Dial/></g>
      <g className="object">
        <g transform="translate(260 225) scale(7.5)">
          <Sun/>
          {sectors.map((d,i)=><Sector key={i} d={d} i={i} day={day}/>)}
        </g>
      </g>
      <g className="horizon">
        <path d="M-640 1200Q500 380 1640 1200V1680H-640Z" fill="url(#ground)"/>
        <g stroke="url(#edge)">
          <use href="#line" strokeWidth="2"/>
          {many(29,i=><use href="#line" key={i} y={4+3*i+i*i*.48} opacity={.5/(1+i*.34)} strokeWidth=".88"/>)}
        </g>
        <g className="flare">
          <ellipse cx="500" cy="790" rx="430" ry="46" fill="url(#star)" opacity=".35"/>
          <ellipse cx="500" cy="790" rx="248" ry="3" fill="url(#star)" />
          <ellipse cx="500" cy="790" rx="45" ry="8" fill="url(#star)"/>
        </g>
      </g>
    </svg>
  </div>;
});

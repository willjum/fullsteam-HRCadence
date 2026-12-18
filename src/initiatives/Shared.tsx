import {type ReactNode,useId} from "react";
import {X} from "lucide-react";
import {useDialogFocus} from "../components/ui/useDialogFocus";

export function Panel({close,title,kicker,children,wide=false}:{close:()=>void;title:string;kicker:string;children:ReactNode;wide?:boolean}){
  const ref=useDialogFocus(close);
  const id=useId();
  return <dialog className="k-dialog ih-panel" ref={ref} aria-labelledby={id} data-wide={wide||undefined}>
    <div className="ih-sheet">
      <div className="ih-cap"><span className="ih-label">Preview · {kicker}</span>
        <button type="button" className="ih-x" aria-label="Close" onClick={close}><X size={19}/></button></div>
      <div className="ih-inside"><h2 id={id}>{title}</h2>{children}</div>
    </div>
  </dialog>;
}

export function Tabs({items,active,select}:{items:[string,string,number?][];active:string;select:(tab:string)=>void}){
  return <div className="ih-tabs" role="group" aria-label="Section">
    {items.map(([key,label,count])=><button key={key} aria-pressed={key===active} onClick={()=>select(key)}>
      {label}{count!=null&&<span>{count}</span>}</button>)}
  </div>;
}


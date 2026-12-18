import type {ReactNode} from "react";
import {useDialogFocus} from "../ui/useDialogFocus";

// Only mount the dialog while visible. Feedback owns the draft and delivery
// reference across navigation and never reads the example account or records.
export default function PreviewFeedback({children,close}:{children:ReactNode;close:()=>void}) {
  const ref=useDialogFocus(close);
  return <dialog className="k-dialog ih-feedback" ref={ref} aria-label="Feedback on the HR tools preview">
    {children}
  </dialog>;
}

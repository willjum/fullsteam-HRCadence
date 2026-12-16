import { tokens, matches } from "../shell/search";
import type { AppUser } from "../../types/models";

type Audience = "reviewer"|"admin";
export type Question = {
  id:string; category:"Updates"|"Review"|"Account"|"Support"; title:string; answer:string;
  audience?:Audience; keywords?:string;
};

const questions: Question[] = [
  {id:"choose", category:"Updates", title:"Which update should I send?",
    answer:"Use Full Monthly for the regular territory report. Choose Mid-Month for changes between reports. Choose Urgent Flag when HR needs to know about an issue right away. A Mid-Month or Urgent Flag won’t count as your monthly report."},
  {id:"draft", category:"Updates", title:"How do I finish a saved draft?", keywords:"autosave resume recover",
    answer:"Full Monthly saves as you work online. Wait for “Private draft saved” before leaving. Return to My updates and choose Continue draft with the same work account. Only you can read the draft. Mid-Month and Urgent Flag need to be finished in one sitting."},
  {id:"receipt", category:"Updates", title:"How do I know my update went through?", keywords:"submitted receipt confirmation",
    answer:"Look for the confirmation after you submit, then open your history and check the territory and reporting month. A saved draft still needs to be submitted. If you lost your connection, check for a receipt before trying again."},
  {id:"duplicate", category:"Updates", title:"Why is this month already on file?", keywords:"duplicate locked",
    answer:"Each territory can file one Full Monthly report per reporting month. Check the month and territory first. Use Mid-Month to add new information or reply on the original report to clarify something."},
  {id:"reply", category:"Updates", title:"Where do I reply to HR?", keywords:"email timeline note message",
    answer:"Open the update in Kalends and choose Reply to HR. Your conversation appears in Timeline. Use the link in an email to return to the update. Replying to the notification email won’t add a message to the timeline."},
  {id:"queue", category:"Review", audience:"reviewer", title:"What belongs in Needs review?", keywords:"pending review queue",
    answer:"Needs review includes new updates, work in progress and manager replies that need your attention. Waiting holds questions that still need a manager’s reply. Your own submissions stay in My updates."},
  {id:"ask", category:"Review", audience:"reviewer", title:"How do I ask a manager a question?", keywords:"follow-up status",
    answer:"Open the submission and choose Ask a question. Sending moves it to Follow-Up. A reply brings the conversation back to HR. Resolve closes the review when no more action is needed."},
  {id:"compare", category:"Review", audience:"reviewer", title:"How do I compare answers across months?", keywords:"analytics trends history",
    answer:"In Analytics, open Compare answers, pick a question and select a territory. Choose 3, 6 or 12 months. Text-only reports have no recorded Yes or No. Open the original report to read leave or exit interview details."},
  {id:"coverage", category:"Review", audience:"reviewer", title:"Why are some months missing from a trend?", keywords:"reports imported duplicates gap",
    answer:"Trends uses Full Monthly reports from the selected source. A gap can mean there’s no report, no recorded choices or more than one filing. Open Reporting history to check the originals. A gap never counts as a No."},
  {id:"profile", category:"Account", title:"How do I change my appearance?", keywords:"dark light Graphite Porcelain theme",
    answer:"Open your account menu and select Appearance. Choose Graphite for dark mode or Porcelain for light mode. On a phone, look under your initials or More."},
  {id:"access", category:"Account", title:"What if a territory is missing?", keywords:"permissions sign in access account",
    answer:"Open My profile from your account menu. On a phone, tap More or your initials. Check your work email and which territories you submit for or review. If an assignment looks wrong, ask your administrator to check your access."},
  {id:"users", category:"Account", audience:"admin", title:"Where do I review someone’s access?", keywords:"users admin role",
    answer:"Open Users in Administration, or More on a phone. Check the person’s work email, role and assigned territories. A reviewer’s territory assignments and the territory they submit for are separate."},
  {id:"privacy", category:"Support", title:"What does a problem report include?", keywords:"broken bug error troubleshooting diagnostics log",
    answer:"Will receives your work email, the area you select and your description. You can preview and include a short technical log. It uses page names and generic event types. Leave employee details, passwords and report text out of your message."},
  {id:"feature", category:"Support", title:"Where can I suggest an improvement?", keywords:"feature request idea feedback",
    answer:"Choose Request a feature in the Help center. Describe the task you want to accomplish and how the change would help. Feature requests go to Will, outside the HR review queue."},
];

export function questionsFor(me: AppUser) {
  return questions.filter(q=>!q.audience || q.audience==="admin" && me.role==="admin" ||
    q.audience==="reviewer" && me.role!=="submitter");
}
export function faqMatches(me:AppUser, query:string) {
  const words = tokens(query);
  const keywords = words.filter(word=>!["can","do","a","an","my","the","to","how","where","is","i"].includes(word));
  const terms = keywords.length ? keywords : words;
  return questionsFor(me).filter(q=>matches([q.title,q.category,q.keywords,q.answer].join(" "),terms));
}

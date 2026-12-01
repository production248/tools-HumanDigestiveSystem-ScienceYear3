// Localize the gate without changing the verified upstream authentication code.
import {t,languages} from './js/content.js';
const p=new URLSearchParams(location.search);
const preferred=p.get('lang')||window.DIGESTIVE_CONFIG?.language;
const lang=languages.includes(preferred)?preferred:'ms';
document.documentElement.lang=lang;document.title=t('title',lang)+' · Edcloud';
const replacements=new Map([
  ['Connecting to EdCloud…','authConnecting'],
  ['Please wait while your secure tool session is verified.','authWait'],
  ['Authentication required','authRequired'],
  ['Please open this tool from EdCloud. / Sila buka alat ini melalui EdCloud. / 请从 EdCloud 打开此工具。','authOpen'],
  ['Unable to start the tool','authStartError'],
  ['Please close this window and try again from EdCloud.','authRetry']
]);
function localize(){for(const id of ['authTitle','authMessage']){const node=document.getElementById(id);const key=replacements.get(node?.textContent);if(key&&node.textContent!==t(key,lang))node.textContent=t(key,lang);}}
localize();
const gate=document.getElementById('authGate');
if(gate)new MutationObserver(localize).observe(gate,{childList:true,subtree:true,characterData:true});

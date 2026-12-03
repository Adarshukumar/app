import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Sparkles,ArrowUpRight} from 'lucide-react';
import AduLogo from './AduLogo';
import characterSvg from '../assets/adu-character.svg?raw';
import '../experience-motion.css';

const SESSION_KEY='adu-opening-v6';
const REPLAY_EVENT='adu:replay-opening';
type Stage='rise'|'exit';
const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function firstVisit(){try{return !sessionStorage.getItem(SESSION_KEY)&&!reducedMotion();}catch{return !reducedMotion();}}
function rememberVisit(){try{sessionStorage.setItem(SESSION_KEY,'seen');}catch{/* storage unavailable; opening simply shows again */}}
function visibleHome(){return Array.from(document.querySelectorAll<HTMLButtonElement>('[aria-label="adu home"]')).find(element=>element.getBoundingClientRect().width>0);}

export function MotionReplayButton(){
 const [reduced,setReduced]=useState(reducedMotion);
 useEffect(()=>{const preference=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(preference.matches);preference.addEventListener('change',change);return()=>preference.removeEventListener('change',change);},[]);
 if(reduced)return null;
 return <button type="button" className="s-icon s-motion-replay" aria-label="Replay opening animation" title="Replay adu's opening" onClick={()=>window.dispatchEvent(new Event(REPLAY_EVENT))}><Sparkles size={18}/></button>;
}

export default function ExperienceMotion(){
 const [opening,setOpening]=useState(firstVisit),[cycle,setCycle]=useState(0),[stage,setStage]=useState<Stage>('rise');
 const skipRef=useRef<HTMLButtonElement>(null),cleanupRef=useRef<()=>void>(()=>{});
 const finish=useCallback(()=>{cleanupRef.current();rememberVisit();setOpening(false);},[]);
 useEffect(()=>{
  const replay=()=>{if(reducedMotion())return;cleanupRef.current();setStage('rise');setCycle(value=>value+1);setOpening(true);};
  const preference=matchMedia('(prefers-reduced-motion: reduce)');const changed=()=>{if(preference.matches){finish();}};
  window.addEventListener(REPLAY_EVENT,replay);preference.addEventListener('change',changed);
  return()=>{window.removeEventListener(REPLAY_EVENT,replay);preference.removeEventListener('change',changed);cleanupRef.current();};
 },[finish]);
 useLayoutEffect(()=>{
 if(!opening||reducedMotion())return;
 const surface=document.querySelector<HTMLElement>('.studio');
 if(!surface)return;
 rememberVisit();
  let cancelled=false,keyboardUsed=false;
  const timers=new Set<ReturnType<typeof setTimeout>>();
  const originalZ=surface.style.zIndex,originalInert=surface.inert,originalOverflow=document.body.style.overflow,originalGutter=document.documentElement.style.scrollbarGutter;
  const originalScroll={x:scrollX,y:scrollY},previousFocus=document.activeElement as HTMLElement|null;
  if(innerWidth-document.documentElement.clientWidth>0)document.documentElement.style.scrollbarGutter='stable';
  surface.style.zIndex='215';surface.inert=true;document.body.style.overflow='hidden';
  document.documentElement.dataset.aduIntro='true';document.documentElement.dataset.aduStage='rise';
  window.scrollTo({left:0,top:0,behavior:'instant'});skipRef.current?.focus({preventScroll:true});
  const later=(callback:()=>void,ms:number)=>{const timer=setTimeout(()=>{timers.delete(timer);if(!cancelled)callback();},ms);timers.add(timer);return timer;};
  const phase=(next:Stage)=>{if(cancelled)return;document.documentElement.dataset.aduStage=next;setStage(next);};
  const cleanup=()=>{
   if(cancelled)return;cancelled=true;
   for(const timer of timers)clearTimeout(timer);timers.clear();
   surface.style.zIndex=originalZ;if(!surface.getAttribute('style')?.trim())surface.removeAttribute('style');surface.inert=originalInert;
   document.body.style.overflow=originalOverflow;document.documentElement.style.scrollbarGutter=originalGutter;window.scrollTo({left:originalScroll.x,top:originalScroll.y,behavior:'instant'});
   delete document.documentElement.dataset.aduIntro;delete document.documentElement.dataset.aduStage;
   document.removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',finish);modalObserver.disconnect();
   if(previousFocus?.isConnected&&previousFocus!==document.body)previousFocus.focus({preventScroll:true});else if(keyboardUsed)visibleHome()?.focus({preventScroll:true});
  };
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){keyboardUsed=true;event.preventDefault();event.stopPropagation();finish();}else if(event.key==='Tab'){keyboardUsed=true;event.preventDefault();skipRef.current?.focus();}else if((event.ctrlKey||event.metaKey)&&event.key==='k')finish();};
  const visibility=()=>{if(document.hidden)finish();};
  const modalObserver=new MutationObserver(()=>{if(document.querySelector('.s-experience,.s-modal-backdrop'))finish();});
  cleanupRef.current=cleanup;document.addEventListener('keydown',key,true);document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',finish);modalObserver.observe(document.body,{childList:true,subtree:true});
  later(()=>phase('exit'),3300);
  later(finish,4050);
  later(finish,5200);
  return cleanup;
 },[opening,cycle,finish]);

 if(!opening||reducedMotion())return null;
 return <><div className="adu-opening-backdrop" aria-hidden="true"/>
  <div key={cycle} className={'adu-opening adu-stage-'+stage} role="dialog" aria-modal="true" aria-label="Welcome to adu">
   <div className="adu-opening-top"><button ref={skipRef} type="button" onClick={finish} aria-label="Skip opening animation">Skip intro <ArrowUpRight size={13}/></button></div>
   <div className="adu-opening-scene">
    <div className="adu-opening-character" aria-hidden="true" dangerouslySetInnerHTML={{__html:characterSvg}}/>
    <div className="adu-opening-wordmark" aria-hidden="true"><AduLogo/><p>your space for music.</p></div>
   </div>
   <p className="sr-only">adu's character rises with a little melody floating from his phone. Skip at any time. Music never starts automatically.</p>
  </div></>;
}
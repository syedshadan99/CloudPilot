import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import { CloudPilotLogo } from '../../components/brand/CloudPilotLogo';
import { terms, privacy } from './content';
import './legal.css';

export function LegalPage() {
 const location = useLocation();
 const isPrivacy = location.pathname === '/privacy';
 const sections = isPrivacy ? privacy : terms;
 const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';
 const root = useRef<HTMLDivElement>(null);
 const heading = useRef<HTMLHeadingElement>(null);
 const [active, setActive] = useState('overview');
 const [progress, setProgress] = useState(0);
 useEffect(() => {
   const previous = document.title;
   document.title = `${title} · CloudPilot`;
   window.scrollTo(0, 0);
   heading.current?.focus({preventScroll:true});
   return () => { document.title = previous; };
 }, [title]);
 useEffect(() => {
   const update = () => {
     const doc = document.documentElement;
     const range = doc.scrollHeight - window.innerHeight;
     setProgress(range > 0 ? Math.max(0, Math.min(100, window.scrollY / range * 100)) : 100);
     let current = sections[0].id;
     for (const section of sections) {
       if ((document.getElementById(`legal-${section.id}`)?.getBoundingClientRect().top ?? Infinity) <= 150) current = section.id;
     }
     setActive(current);
   };
   update(); window.addEventListener('scroll', update, {passive:true}); window.addEventListener('resize', update);
   return () => {window.removeEventListener('scroll', update);window.removeEventListener('resize', update);};
 }, [sections]);
 useEffect(() => {
   if (!root.current) return;
   const media = gsap.matchMedia();
   media.add('(prefers-reduced-motion: no-preference)', () => {
     gsap.fromTo('.cp-legal-hero-copy, .cp-legal-art', {y:12, opacity:0}, {y:0, opacity:1, duration:.55, stagger:.09, clearProps:'transform,opacity'});
     gsap.fromTo('.cp-legal-document', {y:8, opacity:0}, {y:0, opacity:1, duration:.35, clearProps:'transform,opacity'});
     gsap.to('.cp-legal-shield', {y:-6, duration:2.6, repeat:-1, yoyo:true, ease:'sine.inOut'});
   }, root.current);
   return () => media.revert();
 }, [title]);
 const fromSignIn = new URLSearchParams(location.search).get('from') === 'signin';
 const suffix = fromSignIn ? '?from=signin' : '';
 return <div className="cp-legal" ref={root}>
   <div className="cp-legal-progress" aria-hidden="true" style={{width:`${progress}%`}}/>
   <header className="cp-legal-header"><Link to="/" aria-label="CloudPilot home"><CloudPilotLogo version="full" size={42}/></Link><span>TRUST CENTER</span><Link className="cp-legal-back" to={fromSignIn ? '/sign-in' : '/'}>← {fromSignIn ? 'Back to sign in' : 'Back to CloudPilot'}</Link></header>
   <main className="cp-legal-main" id="main">
     <section className="cp-legal-hero"><div className="cp-legal-hero-copy"><span className="cp-legal-kicker">CLOUDPILOT · TRUST CENTER</span><h1 ref={heading} tabIndex={-1}>Built on transparency.<br/><em>Designed for trust.</em></h1><p>Understand your rights, responsibilities and information in one place.</p></div><div className="cp-legal-art" aria-hidden="true"><img src="/assets/onboarding/images/cloud-ecosystem.webp" alt=""/><svg className="cp-legal-shield" viewBox="0 0 160 160"><circle cx="80" cy="80" r="72" fill="#163b30" fillOpacity=".65" stroke="#bdd4cf" strokeOpacity=".6"/><path d="M80 28 124 46V83Q124 112 80 136Q36 112 36 83V46Z" fill="#bdd4cf" fillOpacity=".2" stroke="#bdd4cf" strokeWidth="2"/><path d="m58 80 15 15 30-35" fill="none" stroke="#ffefb3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg></div></section>
     <nav className="cp-legal-tabs" aria-label="Legal documents"><Link to={`/terms${suffix}`} aria-current={!isPrivacy?'page':undefined}>Terms of Service</Link><Link to={`/privacy${suffix}`} aria-current={isPrivacy?'page':undefined}>Privacy Policy</Link></nav>
     <div className="cp-legal-grid"><aside className="cp-legal-toc"><span className="cp-legal-kicker">ON THIS PAGE</span><nav aria-label="Document sections">{sections.map(s=><a key={s.id} href={`#legal-${s.id}`} aria-current={active===s.id?'location':undefined}>{s.title}</a>)}</nav><div className="cp-legal-reading">Reading progress <strong>{Math.round(progress)}%</strong></div></aside>
     <article className="cp-legal-document"><span className="cp-legal-kicker">CLOUDPILOT LEGAL DOCUMENTATION</span><h2>{title}</h2><p className="cp-legal-meta">Draft v0.1 · Effective date pending approval</p><div className="cp-legal-notice"><strong>Development preview</strong><p>This document is informational and has not been approved for public release. It does not change your existing account or acceptance records.</p></div>{sections.map((s,i)=><section id={`legal-${s.id}`} key={s.id}><h3><span>{String(i+1).padStart(2,'0')}.</span> {s.title}</h3><p>{s.text}</p></section>)}</article></div>
   </main><footer className="cp-legal-footer"><span>© {new Date().getFullYear()} CloudPilot · Negotiate. Provision. Scale.</span><button type="button" onClick={()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}>Back to top ↑</button></footer>
 </div>;
}

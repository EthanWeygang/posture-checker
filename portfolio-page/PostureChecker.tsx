import { useEffect, useState } from 'react';
import { Bell, Check, ChevronDown, Clock3, Coffee, Settings2, ShieldCheck } from 'lucide-react';
import './PostureChecker.css';

const store = 'https://chromewebstore.google.com/detail/pgdiaifhpkncmcbbpmidjbebohbdjggb';
const assets = '/posturechecker-assets/';

function InstallLink({ compact = false }: { compact?: boolean }) {
  return <a className={`pc-install${compact ? ' pc-install-small' : ''}`} href={store} target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7"/><path d="M12 8h9M8.5 14l-4.7-8M14 15.5l-4.5 6" stroke="currentColor" strokeWidth="1.7"/></svg>Add to Chrome</a>;
}

export default function PostureChecker() {
  const [minutes, setMinutes] = useState(20);
  const [sound, setSound] = useState(true);
  useEffect(() => {
    const previous = document.title;
    document.title = 'Posture Checker — A little nudge to sit straight';
    return () => { document.title = previous; };
  }, []);
  return <div className="posture-site">
    <header className="pc-header"><a className="pc-brand" href="#top" aria-label="Posture Checker, top of page"><img src={`${assets}icon.png`} alt="" width="36" height="36"/>Posture Checker</a><InstallLink compact/></header>
    <main id="top">
      <section className="pc-hero pc-wrap" aria-labelledby="pc-heading">
        <div className="pc-hero-copy"><span className="pc-eyebrow"><span/> A SMALL EXTENSION. A GENTLE REMINDER.</span><h1 id="pc-heading">Less slouch.<br/>More <em>comfortable.</em></h1><p className="pc-lead">Deep in your work? Your posture can slip your mind. Get a friendly nudge to sit straight, right when you need it.</p><div className="pc-hero-actions"><InstallLink/><span>Free. Simple. No account needed.</span></div><div className="pc-platforms"><Check size={15} aria-hidden="true"/> Chrome on Windows &amp; macOS</div></div>
        <div className="pc-preview-area"><div className="pc-demo-label">YOUR REMINDERS, YOUR PACE</div><div className="pc-popup" aria-label="Interactive interval preview">
          <div className="pc-popup-header"><strong>Posture Checker</strong><Settings2 size={19} aria-hidden="true"/></div>
          <div className="pc-dial"><strong>{minutes}</strong><span>{minutes === 1 ? 'minute' : 'minutes'}</span></div>
          <p>Remind me every…</p><div className="pc-chips">{[15,20,30,45].map(n=><button key={n} type="button" className={minutes===n?'selected':''} aria-pressed={minutes===n} onClick={()=>setMinutes(n)}>{n}</button>)}</div>
          <label className="pc-sr-only" htmlFor="pc-interval">Reminder interval in minutes</label><input id="pc-interval" type="range" min="1" max="60" value={minutes} onChange={event=>setMinutes(Number(event.target.value))}/>
          <a className="pc-demo-start" href={store} target="_blank" rel="noopener noreferrer">Start with Posture Checker</a>
        </div><span className="pc-demo-foot">Try the slider. Find your rhythm.</span></div>
      </section>
      <section className="pc-features pc-wrap" aria-label="Features"><article><Clock3 size={22} aria-hidden="true"/><h2>On your schedule</h2><p>Choose an interval from 1 to 60 minutes. Start or stop whenever you like.</p></article><article><Bell size={22} aria-hidden="true"/><h2>A nudge, not a nag</h2><p>A simple desktop notification, with a little personality. Then back to your day.</p></article><article><ShieldCheck size={22} aria-hidden="true"/><h2>No account. No fuss.</h2><p>No sign-up or browsing-history tracking. Just reminders and anonymous usage counts.</p></article></section>
      <section className="pc-reminders"><div className="pc-wrap pc-reminder-grid"><div><span className="pc-eyebrow">A LITTLE NUDGE GOES A LONG WAY</span><h2>Easy to forget.<br/>Easy to remember.</h2><p>Whether you're working, studying, or a few tabs too deep, Posture Checker brings your attention back to how you're sitting.</p><blockquote>“You are not a croissant.<br/>Unfold a little.”</blockquote><span className="pc-small">One of the reminders that might brighten your day.</span></div><div className="pc-notifications"><figure><img src={`${assets}windows.png`} alt="Windows notification from Posture Checker saying Sit up! Thank me later, over a cherry blossom desktop" width="912" height="458" loading="lazy"/><figcaption>AT HOME ON WINDOWS</figcaption></figure><figure><img src={`${assets}mac.png`} alt="Mac desktop showing a Posture Checker notification saying Check your posture" width="800" height="210" loading="lazy"/><figcaption>AND ON YOUR MAC</figcaption></figure></div></div></section>
      <section className="pc-setup pc-wrap"><div><span className="pc-eyebrow">SET IT. SIT COMFORTABLY.</span><h2>Three steps.<br/>Then get on with your day.</h2></div><ol><li><span>01</span><div><h3>Add it to Chrome</h3><p>Install Posture Checker from the Chrome Web Store.</p></div></li><li><span>02</span><div><h3>Find your interval</h3><p>Pick how often you'd like a reminder. There's no perfect number—choose what works for you.</p></div></li><li><span>03</span><div><h3>Press Start</h3><p>We'll take care of the nudges. You take care of getting comfortable.</p></div></li></ol></section>
      <section className="pc-faq pc-wrap"><h2>A few things to know.</h2><details><summary>Does it actually track my posture?<ChevronDown size={18}/></summary><p>No. Posture Checker is a reminder, not a posture sensor. It doesn't use your camera or measure your body. It simply reminds you to check how you're sitting.</p></details><details><summary>Can I turn the sound off?<ChevronDown size={18}/></summary><p>On Windows, use the Play sound switch in the popup settings. On macOS, notification sounds are controlled by your system settings.</p><label className="pc-sound-demo"><span>Preview the switch</span><button type="button" role="switch" aria-checked={sound} aria-label="Demo sound setting" onClick={()=>setSound(!sound)} className={sound?'on':''}><span/></button></label><p className="pc-small">This is a visual demo; it doesn't change your extension settings or play sound.</p></details><details><summary>What information is collected?<ChevronDown size={18}/></summary><p>Versions with analytics send anonymous events for selected button clicks and timer starts, along with the extension page, version, and a server timestamp. No user or installation identifiers or browsing history are sent. Supabase hosts the events and processes standard network metadata. Read the <a href="https://ethanweygang.github.io/posture-checker/">privacy policy</a> for full details.</p></details><details><summary>My notifications aren't appearing. What should I do?<ChevronDown size={18}/></summary><p>Open the extension's settings and choose Help with notifications. Send a test reminder and follow the steps for your operating system. Also check Chrome's notification permission and your system's Do Not Disturb or Focus settings.</p></details></section>
      <section className="pc-final pc-wrap"><img src={`${assets}icon.png`} alt="" width="56" height="56"/><h2>Your next good habit<br/>starts with a little nudge.</h2><InstallLink/><p>Free to use. Ready when you are.</p></section>
    </main>
    <footer className="pc-footer pc-wrap"><span>Posture Checker</span><nav aria-label="Product links"><a href="https://ethanweygang.github.io/posture-checker/">Privacy policy</a><a href="https://github.com/EthanWeygang/posture-checker/issues" target="_blank" rel="noopener noreferrer">Support</a><a href="https://buymeacoffee.com/ethanwey" target="_blank" rel="noopener noreferrer"><Coffee size={15} aria-hidden="true"/>Buy me a coffee</a></nav><p>A reminder to move and readjust, not medical advice.</p></footer>
  </div>;
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, inr, when } from '../api';

const popularSpecialties = [
  { name: 'General Physician', icon: '🩺', description: 'Everyday health and common illnesses' },
  { name: 'Dermatologist', icon: '✦', description: 'Skin, hair and nail care' },
  { name: 'Cardiologist', icon: '♡', description: 'Heart and blood pressure care' },
  { name: 'Pediatrician', icon: '♧', description: 'Care for babies and children' },
  { name: 'Gynecologist', icon: '✿', description: "Women's health" },
  { name: 'Psychiatrist', icon: '☼', description: 'Mental health support' },
  { name: 'ENT Specialist', icon: '◖', description: 'Ear, nose and throat care' },
  { name: 'Orthopedic', icon: '⌁', description: 'Bones, joints and mobility' },
];

export default function Home() {
  const [q, setQ] = useState('');
  const [sp, setSp] = useState('');
  const [mx, setMx] = useState('');
  const [list, setList] = useState(null);
  const [specs, setSpecs] = useState([]);
  const [err, setErr] = useState('');
  const [sort, setSort] = useState('recommended');
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [availableOnly, setAvailableOnly] = useState(false);

  useEffect(() => { api('/doctors/specialties').then(setSpecs).catch(() => {}); }, []);

  const allSpecialties = useMemo(
    () => [...new Set([...popularSpecialties.map((s) => s.name), ...specs])].sort((a, b) => a.localeCompare(b)),
    [specs]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr('');
    const t = setTimeout(() => {
      const p = new URLSearchParams({ q: q.trim(), specialty: sp, maxFee: mx });
      api('/doctors?' + p).then((d) => { if (active) { setList(d); setErr(''); } }).catch(() => { if (active) { setList(null); setErr('Unable to load doctors. Please try again.'); } }).finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(t); };
  }, [q, sp, mx, retry]);
  const visible = useMemo(() => {
    const rows = (list || []).filter(d => !availableOnly || (d.nextAvailableAt && new Date(d.nextAvailableAt) > new Date()));
    if (sort === 'fee') rows.sort((a,b) => a.fee - b.fee);
    if (sort === 'experience') rows.sort((a,b) => b.experienceYears - a.experienceYears);
    if (sort === 'availability') rows.sort((a,b) => (a.nextAvailableAt ? Date.parse(a.nextAvailableAt) : Infinity) - (b.nextAvailableAt ? Date.parse(b.nextAvailableAt) : Infinity));
    return rows;
  }, [list, sort, availableOnly]);

  function chooseSpecialty(name) {
    setSp((current) => current === name ? '' : name);
    setQ('');
    document.getElementById('doctor-search')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <>
      <section className="hero premium-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> CARE THAT COMES TO YOU</p>
          <h1>The right doctor.<br /><span>Right when you need one.</span></h1>
          <p className="hero-description">Find trusted specialists, compare consultation fees and book an online appointment — all in one place.</p>
          <form className="hero-search" onSubmit={(e) => { e.preventDefault(); document.getElementById('doctor-search')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search doctor or specialty" placeholder="Doctor name, specialty or qualification" value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="submit" className="p">Find a doctor <span aria-hidden="true">→</span></button>
          </form>
          <div className="hero-trust">
            <span><b aria-hidden="true">✓</b> Doctor profiles reviewed</span>
            <span><b aria-hidden="true">✓</b> Clear consultation fees</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg className="care-illustration" viewBox="0 0 460 345" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="12" width="410" height="318" rx="40" fill="#dceee8"/><circle cx="275" cy="150" r="127" fill="#c3e3d9"/><path d="M115 275c0-61 42-103 92-113l48 38 48-38c55 12 93 52 93 113v55H115z" fill="#fff"/><path d="M208 163l47 37-32 41-35-68m113-10-46 37 31 41 36-69" fill="#e2eae7"/><path d="M232 137h46v48l-23 15-23-15z" fill="#b98264"/><rect x="208" y="53" width="94" height="116" rx="45" fill="#d9a282"/><path d="M209 110c-14-25-7-65 21-77 36-17 82 1 80 40l-8 32-9-28c-28 11-49 6-69-4z" fill="#243a38"/><path d="M228 116h12m29 0h12" stroke="#34423d" strokeWidth="3" strokeLinecap="round"/><path d="M245 143q10 8 21 0" fill="none" stroke="#8b4b42" strokeWidth="3" strokeLinecap="round"/><path d="M187 181v36c0 37 45 37 45 0v-15m69-21v64" stroke="#15796e" strokeWidth="5" fill="none" strokeLinecap="round"/><circle cx="301" cy="252" r="10" stroke="#15796e" strokeWidth="4" fill="#fff"/><rect x="324" y="209" width="40" height="35" rx="8" fill="#e1f3eb"/><path d="M344 218v17m-8-8h16" stroke="#15796e" strokeWidth="4" strokeLinecap="round"/><rect x="10" y="72" width="135" height="54" rx="14" fill="#fff"/><circle cx="36" cy="99" r="14" fill="#e0f3eb"/><path d="M30 99l4 4 8-9" stroke="#15796e" strokeWidth="2.5" fill="none" strokeLinecap="round"/><path d="M59 94h67m-67 12h46" stroke="#9ab4ac" strokeWidth="5" strokeLinecap="round"/><rect x="19" y="243" width="134" height="60" rx="15" fill="#15796e"/><rect x="34" y="258" width="30" height="30" rx="7" fill="#ffffff" opacity=".2"/><path d="M41 266h13v14H41z m13 4 5-3v12l-5-3" fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round"/><path d="M74 265h63m-63 12h44" stroke="#c8e9df" strokeWidth="4" strokeLinecap="round"/></svg><div className="floating-care-card"><span className="floating-care-icon">✓</span><span><b>Choose your doctor</b><small>Book online, at your convenience</small></span></div>
        </div>
      </section>

      <div className="em premium-em"><span aria-hidden="true">!</span><p><b>Medical emergency?</b> Doctor247 is not an emergency service. Call 112 or go to the nearest hospital.</p></div>

      <section className="specialty-section premium-section" aria-labelledby="specialty-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PERSONALISED FOR YOU</p>
            <h2 id="specialty-heading">Find care by specialty</h2>
            <p className="m">Start with what you need. We'll help you find the right care.</p>
          </div>
          {sp && <button type="button" onClick={() => setSp('')}>Clear selection ×</button>}
        </div>
        <div className="specialty-grid">
          {popularSpecialties.map((s, i) => (
            <button type="button" className={`specialty-card premium-specialty specialty-tone-${i % 4}${sp === s.name ? ' selected' : ''}`} key={s.name} aria-pressed={sp === s.name} onClick={() => chooseSpecialty(s.name)}>
              <span className="specialty-icon" aria-hidden="true">{s.icon}</span>
              <span className="specialty-name">{s.name}</span>
              <span className="specialty-description">{s.description}</span>
              <span className="specialty-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </section>

      <section className="doctor-search premium-section" id="doctor-search" aria-label="Search doctors">
        <div className="section-heading doctor-heading">
          <div>
            <p className="eyebrow">MEET YOUR CARE TEAM</p>
            <h2>{sp ? `Find a ${sp}` : 'Doctors ready to help'}</h2>
            <p className="m">Explore doctor profiles and choose an appointment that suits you.</p>
          </div>
          <span className="doctor-count" aria-live="polite">{loading ? 'Finding doctors…' : err ? 'Unavailable' : visible.length + (visible.length === 1 ? ' doctor found' : ' doctors found')}</span>
        </div>
        <div className="fl premium-filters">
          <label className="search-input-wrap"><span aria-hidden="true">⌕</span><input aria-label="Search" placeholder="Search by doctor name or specialty" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select aria-label="Specialty" value={sp} onChange={(e) => setSp(e.target.value)}>
            <option value="">All specialties</option>
            {allSpecialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Fee" value={mx} onChange={(e) => setMx(e.target.value)}>
            <option value="">Any fee</option>
            <option value="500">Up to ₹500</option>
            <option value="700">Up to ₹700</option>
            <option value="1000">Up to ₹1,000</option>
          </select>
        </div>

        <div className="directory-controls"><button type="button" aria-pressed={availableOnly} className={availableOnly ? 'p' : ''} onClick={() => setAvailableOnly(v => !v)}>Available appointments</button><label>Sort by <select value={sort} onChange={e => setSort(e.target.value)}><option value="recommended">Recommended</option><option value="fee">Lowest fee</option><option value="experience">Most experienced</option><option value="availability">Earliest appointment</option></select></label></div>
        {loading && <div className="directory-loading" role="status">Finding doctors…</div>}
        {err && <div className="wn" role="alert">{err} <button type="button" onClick={() => setRetry(v => v + 1)}>Retry</button></div>}
        {!loading && list && !visible.length && !err && (
          <div className="empty-state premium-empty">
            <span className="empty-state-icon" aria-hidden="true">⌕</span>
            <h3>{sp ? `No ${sp.toLowerCase()}s available just yet` : 'No doctors match your search yet'}</h3>
            <p className="m">Try another specialty or remove a filter. Public doctor profiles appear after administrator verification.</p>
            {(sp || q || mx || availableOnly) && <button type="button" className="p" onClick={() => { setSp(''); setQ(''); setMx(''); setAvailableOnly(false); }}>Clear filters</button>}
          </div>
        )}
        <div className="g premium-doctor-grid">
          {!loading && visible.map((d) => (
            <article className="c doctor-card premium-doctor-card" key={d.id}>
              <div className="doctor-card-top">
                <div className="av premium-avatar">{d.profileImage ? <img src={d.profileImage} alt={d.name} loading="lazy" /> : <span>{d.name.replace(/^Dr\.\s*/i, '').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>}</div>
                <span className="doctor-verified"><span aria-hidden="true">✓</span> Verified</span>
              </div>
              <h3>{d.name}</h3>
              <p className="doctor-specialty">{d.specialty}</p>
              <p className="doctor-qualification">{d.qualification}</p>
              <div className="doctor-meta"><span aria-hidden="true">◷</span> {d.experienceYears} years' experience</div>
              {d.languages && <div className="doctor-languages">Speaks {d.languages}</div>}
              <div className="doctor-availability">{d.nextAvailableAt ? <>Next slot · {when(d.nextAvailableAt)}</> : <>Check profile for slots</>}</div>
              <div className="doctor-card-footer">
                <div className="doctor-fee"><small>Consultation fee</small><strong>{inr(d.fee)}</strong></div>
                <Link className="p doctor-link" to={'/doctors/' + d.id}>Book appointment <span aria-hidden="true">→</span></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="how-it-works" aria-labelledby="how-heading">
        <div><p className="eyebrow">SIMPLE FROM START TO FINISH</p><h2 id="how-heading">Your next appointment, in three steps</h2><p className="m">Getting care should feel straightforward.</p></div>
        <div className="how-steps">
          <article><span>01</span><h3>Find your doctor</h3><p>Browse specialties and review doctor profiles and fees.</p></article>
          <article><span>02</span><h3>Choose a time</h3><p>Select an available date and consultation slot that works for you.</p></article>
          <article><span>03</span><h3>Book with confidence</h3><p>Complete booking and find your appointment details in your account.</p></article>
        </div>
      </section>
      <section className="patient-faq"><p className="eyebrow">HELPFUL TO KNOW</p><h2>Frequently asked questions</h2><details><summary>How do I book an online consultation?</summary><p>Choose a doctor, select an available time, sign in as a patient and complete the booking.</p></details><details><summary>How are doctors verified?</summary><p>Doctor profiles become public after an administrator approves their registration details.</p></details><details><summary>Where can I find my consultation link and medical records?</summary><p>Sign in and open My appointments to access available consultation links, prescriptions and reports associated with your appointment.</p></details><details><summary>Can I use Doctor247 for an emergency?</summary><p>No. Call 112 or visit your nearest hospital for an emergency.</p></details></section>
    </>
  );
}

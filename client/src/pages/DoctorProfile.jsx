import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, inr, timeOnly } from '../api';
import { useAuth } from '../auth.jsx';
import { toast } from '../ui.jsx';
import PayModal from './PayModal.jsx';

export default function DoctorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [pay, setPay] = useState(null);
  const [busy, setBusy] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const requestId = useRef(0);
  const reserving = useRef(false);

  const dayKey = (date) => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(date));
    const values = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };
  const load = () => {
    const version = ++requestId.current;
    return api('/doctors/' + id).then((data) => {
    if (version !== requestId.current) return;
    setD(data);
    setSelectedDay((current) => current && data.slots.some((slot) => dayKey(slot.startsAt) === current) ? current : data.slots.length ? dayKey(data.slots[0].startsAt) : '');
    setErr('');
  }).catch((e) => { if (version === requestId.current) setErr(e.message); });
  };
  useEffect(() => { setD(null); setErr(''); setSelectedDay(''); load(); return () => { requestId.current++; }; }, [id]);

  async function book(slot) {
    if (!user) return nav('/login', { state: { from: loc.pathname } });
    if (user.role !== 'PATIENT') return toast('Only patient accounts can book.');
    if (reserving.current || pay) return;
    reserving.current = true;
    setBusy(slot.id);
    try { setPay(await api('/appointments', { method: 'POST', body: { slotId: slot.id } })); }
    catch (e) { toast(e.message); load(); }
    finally { reserving.current = false; setBusy(''); }
  }

  if (err) return <div className="c state-panel" role="alert"><h2>Unable to load this doctor</h2><p className="m">{err}</p><button className="p" onClick={() => { setErr(''); load(); }}>Try again</button> <Link className="ln" to="/">Find doctors</Link></div>;
  if (!d) return <div className="c state-panel" role="status">Loading doctor profile…</div>;

  const days = {};
  d.slots.forEach((slot) => {
    const key = dayKey(slot.startsAt);
    (days[key] = days[key] || []).push(slot);
  });
  const dayLabel = (key) => new Date(`${key}T12:00:00+05:30`).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });
  const selectedSlots = days[selectedDay] || [];

  return (
    <>
      <Link className="ln breadcrumb" to="/">← All doctors</Link>
      <div className="profile-layout"><section className="c profile-info">
        <div className="doctor-profile-heading">
          <div className="doctor-profile-photo">{d.profileImage ? <img src={d.profileImage} alt={d.name} /> : <span aria-hidden="true">{d.name.replace('Dr. ', '')[0]}</span>}</div>
          <div><h2>{d.name} <span className="b">Verified</span></h2>
          <p className="m">{d.specialty}, {d.experienceYears} years of experience</p></div>
        </div>
        <div className="profile-facts"><div><small>Qualifications</small><strong>{d.qualification}</strong></div><div><small>Experience</small><strong>{d.experienceYears} years</strong></div><div><small>Languages</small><strong>{d.languages}</strong></div><div><small>Registration number</small><strong>{d.registrationNo}</strong></div></div>
        {d.bio && <div className="profile-about"><h3>About the doctor</h3><p>{d.bio}</p></div>}
        <div className="profile-care-note"><strong>Online consultation</strong><p className="m">Connect remotely at your selected appointment time.</p></div></section>
        <section className="c profile-booking"><p className="eyebrow">BOOK YOUR CONSULTATION</p><div className="booking-heading"><div><h2>Choose a date and time</h2><p className="m">All times shown in IST</p></div><div className="booking-fee"><small>Consultation fee</small><strong>{inr(d.fee)}</strong></div></div>
        <p className="m">Select a date to see available consultation times.</p>
        {!d.slots.length && <p className="m">No open slots right now. Check back soon.</p>}
        {!!Object.keys(days).length && <div className="booking-date-strip" role="group" aria-label="Available dates">
          {Object.keys(days).sort().map((day) => (
            <button type="button" key={day} className={`booking-date${selectedDay === day ? ' selected' : ''}`} aria-pressed={selectedDay === day} onClick={() => setSelectedDay(day)}>
              <span>{new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' })}</span>
              <strong>{Number(day.slice(-2))}</strong>
              <small>{new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short' })}</small>
            </button>
          ))}
        </div>}
        {selectedDay && <div className="booking-times">
          <div className="row"><b>{dayLabel(selectedDay)}</b><span className="b">{selectedSlots.length} available</span></div>
          <div className="sl">
            {selectedSlots.map((s) => <button className="slot-button" key={s.id} disabled={Boolean(busy) || Boolean(pay)} onClick={() => book(s)} aria-label={`Book appointment for ${timeOnly(s.startsAt)}`}>
              <span className="slot-time">{timeOnly(s.startsAt)}</span>
              <span className="slot-action">{busy === s.id ? "Reserving…" : "Book this time"} <span aria-hidden="true">→</span></span>
            </button>)}
          </div>
        </div>}
        <p className="m">A selected time is held briefly during checkout. Once booked, it disappears from availability.</p>
      </section></div>
      {pay && (
        <PayModal
          data={pay}
          doctorName={d.name}
          onDone={() => nav('/appointments')}
          onCancel={() => { setPay(null); load(); }}
        />
      )}
    </>
  );
}

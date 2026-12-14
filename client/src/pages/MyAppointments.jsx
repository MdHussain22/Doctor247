import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, inr, when } from '../api';
import { Badge, toast } from '../ui.jsx';
import Chat from './Chat.jsx';
import AppointmentRecords from './AppointmentRecords.jsx';

export default function MyAppointments() {
  const [list, setList] = useState(null);
  const [chat, setChat] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('ALL');
  const load = () => { setError(''); return api('/appointments').then(setList).catch((e) => setError(e.message)); };
  useEffect(() => { load(); }, []);

  async function cancel(a) {
    if (!confirm('Cancel this appointment? You will be refunded.')) return;
    try { await api(`/appointments/${a.id}/cancel`, { method: 'POST' }); toast('Cancelled. Refund started.'); load(); }
    catch (e) { toast(e.message); }
  }

  return (
    <>
      <div className="patient-page-heading"><div><p className="eyebrow">YOUR CARE</p><h1>My appointments</h1><p className="m">Manage consultations, reports and prescriptions in one place.</p></div><Link className="p doctor-link" to="/">Find a doctor →</Link></div>
      <p><Link to="/account">Manage my account</Link></p>
      <div className="appointment-tabs" role="group" aria-label="Filter appointments">{[['ALL','All appointments'],['ACTIVE','Active'],['HISTORY','Past and cancelled']].map(([key,label]) => <button key={key} type="button" aria-pressed={view===key} className={view===key?'p':''} onClick={()=>setView(key)}>{label}</button>)}</div>
      {error && <div role="alert" className="wn">{error} <button onClick={load}>Retry</button></div>}
      {!list && !error && <div className="c state-panel" role="status">Loading appointments…</div>}
      {list && !list.filter(a => view==='ALL' || (view==='ACTIVE' ? ['CONFIRMED','IN_PROGRESS','PENDING_PAYMENT'].includes(a.status) : !['CONFIRMED','IN_PROGRESS','PENDING_PAYMENT'].includes(a.status))).length && <div className="c state-panel"><h3>No appointments in this view</h3><p className="m">Your consultations will appear here.</p><Link className="p doctor-link" to="/">Browse doctors</Link></div>}
      {(list || []).filter(a => view==='ALL' || (view==='ACTIVE' ? ['CONFIRMED','IN_PROGRESS','PENDING_PAYMENT'].includes(a.status) : !['CONFIRMED','IN_PROGRESS','PENDING_PAYMENT'].includes(a.status))).map((a) => {
        const live = a.status === 'CONFIRMED' || a.status === 'IN_PROGRESS';
        return (
          <article className="c patient-appointment" key={a.id}>
            <div className="row appointment-title"><h3>{a.doctor.name}</h3><Badge s={a.status} /></div>
            <p className="m">{a.doctor.specialty}, {when(a.startsAt)}, {inr(a.fee)}</p>
            {a.status !== 'CANCELLED' && a.status !== 'REFUNDED' && a.paymentStatus === 'PAID' && (
              <div className="appointment-contact">
                <p><b>Doctor contact:</b> {a.doctor.phone ? <a href={'tel:' + a.doctor.phone}>{a.doctor.phone}</a> : 'The doctor has not added a contact number yet.'}</p>
                {a.meetUrl ? <p><b>Google Meet:</b> <a href={a.meetUrl} target="_blank" rel="noreferrer" className="p doctor-link">Join consultation</a></p> : <p className="m">Your booking is paid. The online meeting link will appear here once the meeting integration is configured.</p>}
              </div>
            )}
            {a.notes && <p><b>Consultation notes:</b> {a.notes}</p>}
            {a.paymentStatus === 'PAID' && !['CANCELLED', 'REFUNDED'].includes(a.status) && <AppointmentRecords appointment={a} role="PATIENT" />}
            <div className="row">
              {live && <button onClick={() => setChat(a.id)}>Open chat</button>}
              {a.status === 'CONFIRMED' && <button onClick={() => cancel(a)}>Cancel and refund</button>}
            </div>
          </article>
        );
      })}
      {chat && <Chat appointmentId={chat} onClose={() => setChat(null)} />}
    </>
  );
}

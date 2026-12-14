import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { toast } from '../ui.jsx';

export default function AccountSettings() {
  const { user, deleteAccount } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  async function submit(e) {
    e.preventDefault();
    if (submitting.current || confirmation !== 'DELETE' || !password) return;
    submitting.current = true;
    setBusy(true); setError('');
    try {
      await deleteAccount(password, confirmation);
      nav('/', { replace: true });
      toast('Your account has been deleted.');
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  function cancel() {
    setOpen(false); setPassword(''); setConfirmation(''); setError('');
  }
  return <div className="account-settings">
    <div className="patient-page-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h1>Account settings</h1><p className="m">Manage your profile and account access.</p></div><Link to={user.role === 'DOCTOR' ? '/doctor' : '/appointments'}>Back to dashboard</Link></div>
    <section className="c"><h2>Your profile</h2><p><b>Name:</b> {user.name}</p><p><b>Email:</b> {user.email}</p><p><b>Account type:</b> {user.role === 'DOCTOR' ? 'Doctor' : 'Patient'}</p></section>
    <section className="c account-danger">
      <h2>Delete my account</h2>
      <p>Close your account permanently. You will be signed out and will no longer be able to access your account. {user.role === 'DOCTOR' && 'Your public doctor profile and availability will be removed.'}</p>
      <p className="m">Your contact details and login credentials will be removed. Past consultation, prescription, payment and audit records may be retained for medical, financial and record-keeping purposes. Save any records you need before continuing.</p>
      <p className="m">Active appointments must be completed or cancelled and pending payment issues resolved first.</p>
      {!open ? <button type="button" className="account-delete-button" onClick={() => setOpen(true)}>Delete my account</button> :
        <form onSubmit={submit}>
          <h3>Confirm permanent account closure</h3>
          <label>Current password<input autoFocus autoComplete="current-password" type="password" required maxLength={100} value={password} disabled={busy} onChange={e => setPassword(e.target.value)} /></label>
          <label>Type DELETE to confirm<input autoComplete="off" required value={confirmation} disabled={busy} onChange={e => setConfirmation(e.target.value)} /></label>
          {error && <p className="wn" role="alert">{error}</p>}
          <div className="account-delete-actions"><button type="button" disabled={busy} onClick={cancel}>Cancel</button><button className="account-delete-button" disabled={busy || confirmation !== 'DELETE' || !password}>{busy ? 'Deleting…' : 'Permanently delete account'}</button></div>
        </form>}
    </section>
  </div>;
}

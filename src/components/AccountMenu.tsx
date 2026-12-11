import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound, LogOut, UserRound, X, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { Session, logout, changePassword } from '../utils/auth';

interface Props {
  session: Session;
}

export const AccountMenu: React.FC<Props> = ({ session }) => {
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [username, setUsername] = useState(session.username ?? '');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="account-btn"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="account-avatar">{(username || '?').charAt(0).toUpperCase()}</span>
        <span className="account-name">{username}</span>
        <ChevronDown size={15} />
      </button>

      {open && (
        <div className="account-menu" role="menu">
          <div className="account-menu-head">
            <UserRound size={15} />
            <span>
              Logged in as <strong>{username}</strong>
            </span>
          </div>
          <button
            type="button"
            role="menuitem"
            className="account-item"
            onClick={() => {
              setOpen(false);
              setModal(true);
            }}
          >
            <KeyRound size={16} /> Change password
          </button>
          <button
            type="button"
            role="menuitem"
            className="account-item danger"
            onClick={() => {
              setOpen(false);
              if (window.confirm('Log out of Maths Portal?')) logout();
            }}
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}

      {modal && (
        <ChangePasswordModal
          username={username}
          onClose={() => setModal(false)}
          onChanged={(name) => setUsername(name)}
        />
      )}
    </div>
  );
};

const ChangePasswordModal: React.FC<{
  username: string;
  onClose: () => void;
  onChanged: (username: string) => void;
}> = ({ username, onClose, onChanged }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [newName, setNewName] = useState(username);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!current || !next) return setError('Please fill in all the password boxes.');
    if (next.length < 6) return setError('The new password must have at least 6 characters.');
    if (next !== confirm) return setError('The two new passwords do not match.');
    if (next === current && newName.trim() === username) return setError('The new password is the same as the current one.');
    setBusy(true);
    try {
      const name = await changePassword(current, next, newName.trim());
      onChanged(name);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const type = show ? 'text' : 'password';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="pw-modal" role="dialog" aria-label="Change password" onClick={(e) => e.stopPropagation()}>
        <div className="pw-head">
          <div className="pw-icon">
            <KeyRound size={20} />
          </div>
          <div>
            <h2>Change password</h2>
            <p>Use something you will remember but others can't guess.</p>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {done ? (
          <div className="pw-done">
            <CheckCircle2 size={44} />
            <h3>Password changed!</h3>
            <p>
              From now on, log in with username <strong>{newName.trim() || username}</strong> and your new
              password. Other devices have been logged out.
            </p>
            <button type="button" className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="pw-form">
            {error && (
              <div className="pw-error" role="alert">
                {error}
              </div>
            )}
            <label>
              Current password
              <input
                ref={firstRef}
                type={type}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <label>
              New password
              <input type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
            </label>
            <label>
              Confirm new password
              <input
                type={type}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            <label>
              <span>
                Username <span className="pw-optional">(you can change this too)</span>
              </span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoComplete="username"
                spellCheck={false}
              />
            </label>
            <button type="button" className="pw-show" onClick={() => setShow((s) => !s)}>
              {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? 'Hide passwords' : 'Show passwords'}
            </button>
            <div className="pw-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Saving…' : 'Change password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { LogOut, Lock } from 'lucide-react';
import { signInWithEmail, signOutSupabase } from '../../lib/supabase';
import { NativeDialog } from '../Common/NativeDialog';

interface AuthModalProps {
  open: boolean;
  session: Session | null;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, session, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await signInWithEmail(email.trim(), password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setPassword('');
    onClose();
  };

  const handleSignOut = async () => {
    setLoading(true);
    await signOutSupabase();
    setLoading(false);
    onClose();
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      overline="SUPABASE AUTH"
      title={session ? 'Account Connected' : 'Sign In to Edit'}
      subtitle={
        session
          ? 'Your session is active. Changes sync directly to your Archival Supabase database.'
          : 'Reading your Field Guide is public. Sign in with your Archival account to add, edit, or delete spots.'
      }
      maxWidth={440}
    >
      {session ? (
        <div className="fg-modal-form">
          <div className="fg-auth-status-card">
            <span className="archival-overline">SIGNED IN AS</span>
            <strong className="font-mono">{session.user?.email || session.user?.id}</strong>
          </div>
          <div className="fg-modal-footer">
            <span />
            <button
              type="button"
              className="archival-btn-danger"
              onClick={handleSignOut}
              disabled={loading}
            >
              <LogOut size={13} />
              {loading ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      ) : (
        <form className="fg-modal-form" onSubmit={handleSignIn}>
          <div className="form-field">
            <label htmlFor="fg-auth-email">Email</label>
            <input
              id="fg-auth-email"
              type="email"
              className="archival-input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="form-field">
            <label htmlFor="fg-auth-password">Password</label>
            <input
              id="fg-auth-password"
              type="password"
              className="archival-input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && <div className="fg-form-error">{error}</div>}

          <div className="fg-modal-footer">
            <span />
            <button type="submit" className="archival-btn-primary" disabled={loading}>
              <Lock size={13} />
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </div>
        </form>
      )}
    </NativeDialog>
  );
};

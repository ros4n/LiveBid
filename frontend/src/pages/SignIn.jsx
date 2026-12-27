import { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { loginUser } from '../api/auth';
import { AuthShell } from '../components/layout/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Form';
import { Notice } from '../components/ui/Feedback';

const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshProfile } = useContext(AuthContext);

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginUser(form);
      // Give the auth cookie a beat to land before the profile probe.
      await new Promise((resolve) => setTimeout(resolve, 120));
      const ok = await refreshProfile();
      if (!ok) {
        setError('Signed in, but your browser did not keep the session. Allow cookies for this site and try again.');
        return;
      }
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Those details did not match an account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      statement="Pick up your paddle"
      note="Your bids, saved lots and sales are all in one account. Registering for a lot is always free."
      footnote="Bids are public and binding"
    >
      <h1 className="display text-4xl">Sign in</h1>
      <p className="mt-3 text-base text-ink-2">
        New here?{' '}
        <Link to="/register" className="link text-ink">Create an account</Link>
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set('email')}
        />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={set('password')}
         
        />

        {error && <Notice tone="error">{error}</Notice>}

        <Button type="submit" size="block" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-sm leading-relaxed text-ink-3">
        By continuing you agree to the terms of sale and the privacy policy.
      </p>
    </AuthShell>
  );
};

export default SignIn;

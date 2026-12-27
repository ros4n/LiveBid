import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { loginUser, registerUser } from '../api/auth';
import { AuthShell } from '../components/layout/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Form';
import { Notice } from '../components/ui/Feedback';

const SignUp = () => {
  const navigate = useNavigate();
  const { refreshProfile } = useContext(AuthContext);

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setStatus('');

    if (form.password !== form.confirmPassword) {
      setError('Those passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerUser({ name: form.name, email: form.email, password: form.password });
      setStatus('Account created. Signing you in…');

      await new Promise((resolve) => setTimeout(resolve, 120));
      await loginUser({ email: form.email, password: form.password });
      await new Promise((resolve) => setTimeout(resolve, 120));
      await refreshProfile();

      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'That account could not be created. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      statement="One paddle for every lot"
      note="Bid, sell and follow every lot from one place. New accounts start with a balance to bid with."
      footnote="Free to join, free to register for any lot"
    >
      <h1 className="display text-4xl">Create your account</h1>
      <p className="mt-3 text-base text-ink-2">
        Already registered?{' '}
        <Link to="/login" className="link text-ink">Sign in</Link>
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <Field
          label="Name"
          name="name"
          autoComplete="name"
          required
          value={form.name}
          onChange={set('name')}
        />
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set('email')}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            required
            value={form.password}
            onChange={set('password')}
           
          />
          <Field
            label="Confirm password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={form.confirmPassword}
            onChange={set('confirmPassword')}
           
          />
        </div>

        {error && <Notice tone="error">{error}</Notice>}
        {status && <Notice tone="success">{status}</Notice>}

        <Button type="submit" size="block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-sm leading-relaxed text-ink-3">
        By continuing you agree to the terms of sale and the privacy policy.
      </p>
    </AuthShell>
  );
};

export default SignUp;

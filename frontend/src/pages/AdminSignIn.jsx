import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { loginAdmin } from '../api/auth';
import { AuthShell } from '../components/layout/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Form';
import { Notice } from '../components/ui/Feedback';

const AdminSignIn = () => {
  const navigate = useNavigate();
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
      const res = await loginAdmin(form);
      const adminUser = res.data?.user || { email: form.email, name: 'Admin', role: 'admin' };
      localStorage.setItem('adminToken', 'admin-session');
      localStorage.setItem('adminUser', JSON.stringify(adminUser));
      await refreshProfile();
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Those credentials were not accepted.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      statement="Behind the saleroom"
      note="Settle lots and manage accounts. For authorised staff only."
      footnote=""
    >
      <h1 className="display text-4xl">Admin sign in</h1>
      <p className="mt-3 text-base text-ink-2">Sign in with your staff credentials.</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <Field
          label="Staff email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set('email')}
        />
        <Field
          label="Password"
          type="password"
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
    </AuthShell>
  );
};

export default AdminSignIn;

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, Mail, Lock, AlertCircle, Loader2 } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateField = (fieldName, value) => {
    let error = '';
    switch (fieldName) {
      case 'email':
        if (!value.trim()) error = 'Email is required';
        else if (!/^\S+@\S+\.\S+$/.test(value)) error = 'Invalid email format';
        break;
      case 'password':
        if (!value) error = 'Password is required';
        break;
      default:
        break;
    }
    return error;
  };

  const validateAll = () => {
    const errs = {};
    Object.keys(form).forEach((field) => {
      const error = validateField(field, form[field]);
      if (error) errs[field] = error;
    });
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validateAll();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await login({ email: form.email, password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      let message = 'Something went wrong. Please try again.';
      if (typeof detail === 'string') {
        message = detail;
      } else if (Array.isArray(detail)) {
        message = detail[0]?.msg || 'Validation error';
      } else if (err.response?.data?.message) {
        message = err.response.data.message;
      }
      setApiError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    const newValue = e.target.value;
    setForm({ ...form, [field]: newValue });
    
    // Inline validation
    const fieldError = validateField(field, newValue);
    setErrors((prev) => ({
      ...prev,
      [field]: fieldError
    }));

    if (apiError) setApiError('');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-surface-alt">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/20">
              <Eye className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-text">
              DR <span className="text-primary">Detect</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-text">Welcome back</h1>
          <p className="text-text-secondary mt-1">
            Sign in to access your screening dashboard
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-900/5 border border-border p-8">
          {apiError && (
            <div className="mb-6 flex items-start gap-3 bg-danger-50 border border-danger/20 text-danger-dark px-4 py-3 rounded-xl text-sm animate-fade-in">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-text mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-text-muted" />
                <input
                  id="login-email"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-colors focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none ${
                    errors.email
                      ? 'border-danger focus:ring-danger/20 focus:border-danger'
                      : 'border-border'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-text"
                >
                  Password
                </label>
                <button
                  type="button"
                  className="text-xs text-primary hover:text-primary-dark font-medium transition-colors"
                  onClick={() => {}}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-text-muted" />
                <input
                  id="login-password"
                  type="password"
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-colors focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none ${
                    errors.password
                      ? 'border-danger focus:ring-danger/20 focus:border-danger'
                      : 'border-border'
                  }`}
                />
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-xl transition-colors shadow-sm shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              id="login-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-text-secondary mt-6">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="text-primary hover:text-primary-dark font-semibold transition-colors"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, Mail, Lock, User, AlertCircle, Loader2 } from 'lucide-react';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateField = (fieldName, value, currentForm) => {
    let error = '';
    switch (fieldName) {
      case 'full_name':
        if (!value.trim()) error = 'Full name is required';
        break;
      case 'email':
        if (!value.trim()) error = 'Email is required';
        else if (!/^\S+@\S+\.\S+$/.test(value)) error = 'Invalid email format';
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 8) error = 'Password must be at least 8 characters';
        else if (!/[a-zA-Z]/.test(value)) error = 'Password must contain at least one letter';
        else if (!/\d/.test(value)) error = 'Password must contain at least one number';
        break;
      case 'confirmPassword':
        if (value !== currentForm.password) error = 'Passwords do not match';
        break;
      default:
        break;
    }
    return error;
  };

  const validateAll = () => {
    const errs = {};
    Object.keys(form).forEach((field) => {
      const error = validateField(field, form[field], form);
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
      await register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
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
    const newForm = { ...form, [field]: newValue };
    setForm(newForm);
    
    // Inline validation
    const fieldError = validateField(field, newValue, newForm);
    setErrors((prev) => ({
      ...prev,
      [field]: fieldError,
      // If we just changed password, re-validate confirmPassword inline
      ...(field === 'password' && newForm.confirmPassword 
           ? { confirmPassword: validateField('confirmPassword', newForm.confirmPassword, newForm) } 
           : {})
    }));
    
    if (apiError) setApiError('');
  };

  const fields = [
    {
      id: 'register-name',
      field: 'full_name',
      label: 'Full Name',
      type: 'text',
      placeholder: 'Dr. Jane Smith',
      icon: User,
      autoComplete: 'name',
    },
    {
      id: 'register-email',
      field: 'email',
      label: 'Email Address',
      type: 'email',
      placeholder: 'you@example.com',
      icon: Mail,
      autoComplete: 'email',
    },
    {
      id: 'register-password',
      field: 'password',
      label: 'Password',
      type: 'password',
      placeholder: 'At least 6 characters',
      icon: Lock,
      autoComplete: 'new-password',
    },
    {
      id: 'register-confirm',
      field: 'confirmPassword',
      label: 'Confirm Password',
      type: 'password',
      placeholder: 'Re-enter your password',
      icon: Lock,
      autoComplete: 'new-password',
    },
  ];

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
          <h1 className="text-2xl font-bold text-text">Create your account</h1>
          <p className="text-text-secondary mt-1">
            Start screening retinal images with AI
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
            {fields.map(({ id, field, label, type, placeholder, icon: Icon, autoComplete }) => (
              <div key={field}>
                <label
                  htmlFor={id}
                  className="block text-sm font-medium text-text mb-1.5"
                >
                  {label}
                </label>
                <div className="relative">
                  <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-text-muted" />
                  <input
                    id={id}
                    type={type}
                    value={form[field]}
                    onChange={handleChange(field)}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-colors focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none ${
                      errors[field]
                        ? 'border-danger focus:ring-danger/20 focus:border-danger'
                        : 'border-border'
                    }`}
                  />
                </div>
                {errors[field] && (
                  <p className="mt-1.5 text-xs text-danger flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors[field]}
                  </p>
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-xl transition-colors shadow-sm shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              id="register-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-text-secondary mt-6">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary hover:text-primary-dark font-semibold transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

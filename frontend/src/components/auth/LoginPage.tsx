import React, { useState } from 'react';
import { api, User } from '../../services/api';
import {
  Mail,
  Lock,
  UserCheck,
  KeyRound,
  Sparkles,
  Store,
  Heart,
  ShieldCheck,
  Award,
  ArrowRight,
  User as UserIcon
} from 'lucide-react';

interface LoginPageProps {
  onAuthSuccess: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'VERIFY'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const switchMode = (nextMode: 'LOGIN' | 'REGISTER' | 'VERIFY') => {
    setError(null);
    setInfoMessage(null);
    setMode(nextMode);
  };

  const handleLogin = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    setInfoMessage(null);

    const targetEmail = customEmail || email;
    try {
      const res = await api.login(targetEmail, customPass || password);
      if (res.user && res.user.is_verified) {
        onAuthSuccess(res.user);
      } else {
        setEmail(targetEmail);
        setInfoMessage('Please verify your email address before continuing.');
        setMode('VERIFY');
      }
    } catch (err: any) {
      if (err.data?.requires_verification) {
        setEmail(err.data.email || targetEmail);
        if (err.data.verification_code) {
          setVerificationCode(err.data.verification_code);
          setInfoMessage(
            `Account needs verification first. Enter your 6-digit code: ${err.data.verification_code}`
          );
        } else {
          setInfoMessage('Please enter your 6-digit verification code to activate your account.');
        }
        setMode('VERIFY');
      } else {
        setError(err.data?.detail || err.message || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      const res = await api.register({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      });
      if (res.verification_code) {
        setVerificationCode(res.verification_code);
        setInfoMessage(
          `Account created! Enter your 6-digit verification code (${res.verification_code}) to continue.`
        );
      } else {
        setInfoMessage('Account created! Please verify your email to enter PawHaven.');
      }
      setMode('VERIFY');
    } catch (err: any) {
      setError(
        err.data?.email?.[0] ||
          err.data?.password?.[0] ||
          err.data?.detail ||
          err.message ||
          'Could not create account.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const verifyRes = await api.verify(email, verificationCode);
      const user = verifyRes.data?.user || (await api.getProfile());
      if (user && user.is_verified) {
        onAuthSuccess(user);
      } else {
        setError('Verification could not be confirmed. Please try again.');
      }
    } catch (err: any) {
      setError(err.data?.detail || err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-container animate-fadeIn">
        {/* Left Boutique Brand Showcase */}
        <div className="auth-showcase">
          <div className="auth-showcase-bg" />
          <div className="auth-showcase-content">
            <div className="auth-brand-pill">
              <span className="auth-brand-emoji">🐾</span>
              <span>PawHaven Boutique</span>
            </div>

            <div className="auth-hero-copy">
              <div className="auth-eyebrow">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Verified Pet Adoption & Boutique</span>
              </div>
              <h1 className="auth-title">
                Every Loving Home Starts With Trust.
              </h1>
              <p className="auth-subtitle">
                Sign in or verify your account to meet health-certified puppies, kittens, birds, and gentle companions waiting for their forever family.
              </p>
            </div>

            <div className="auth-perks">
              <div className="auth-perk-card">
                <div className="auth-perk-icon">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <strong>Verified Members Only</strong>
                  <span>Safe, trusted community for adopters and caretakers</span>
                </div>
              </div>
              <div className="auth-perk-card">
                <div className="auth-perk-icon">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <strong>Veterinarian Health Certified</strong>
                  <span>Every pet includes medical records & 30-day care guarantee</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth Card */}
        <div className="auth-panel">
          <div className="auth-panel-inner">
            {/* Mode Switcher Tabs (Hidden during Verify step) */}
            {mode !== 'VERIFY' ? (
              <div className="auth-tabs">
                <button
                  type="button"
                  onClick={() => switchMode('LOGIN')}
                  className={`auth-tab ${mode === 'LOGIN' ? 'auth-tab-active' : ''}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('REGISTER')}
                  className={`auth-tab ${mode === 'REGISTER' ? 'auth-tab-active' : ''}`}
                >
                  Create Account
                </button>
              </div>
            ) : (
              <div className="auth-verify-header">
                <div className="auth-verify-badge">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h2>Verify Your Account</h2>
                <p>Enter the 6-digit verification code sent to <strong>{email}</strong></p>
              </div>
            )}

            {mode !== 'VERIFY' && (
              <div className="auth-heading">
                <h2>{mode === 'LOGIN' ? 'Welcome back' : 'Join PawHaven'}</h2>
                <p>
                  {mode === 'LOGIN'
                    ? 'Sign in with your verified account to continue.'
                    : 'Create your customer account and verify to browse & adopt.'}
                </p>
              </div>
            )}

            {/* Quick Demo Sign In Buttons */}
            {mode === 'LOGIN' && (
              <div className="auth-demo-box">
                <span className="auth-demo-label">
                  <Sparkles className="w-3.5 h-3.5" /> Instant Demo Access
                </span>
                <div className="auth-demo-grid">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleLogin(undefined, 'owner@petshop.com', 'owner123')}
                    className="auth-demo-btn"
                  >
                    <Store className="w-4 h-4 text-rose-500 flex-shrink-0" />
                    <div>
                      <strong>Store Owner</strong>
                      <span>Admin Panel</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleLogin(undefined, 'customer@example.com', 'customer123')}
                    className="auth-demo-btn"
                  >
                    <Heart className="w-4 h-4 text-rose-500 flex-shrink-0" />
                    <div>
                      <strong>Adopter</strong>
                      <span>Storefront</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {error && <div className="auth-alert auth-alert-error">{error}</div>}
            {infoMessage && <div className="auth-alert auth-alert-success">{infoMessage}</div>}

            {/* LOGIN FORM */}
            {mode === 'LOGIN' && (
              <form onSubmit={(e) => handleLogin(e)} className="auth-form">
                <div className="auth-field">
                  <label>Email Address</label>
                  <div className="auth-input-wrap">
                    <Mail className="w-4 h-4 auth-input-icon" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label>Password</label>
                  <div className="auth-input-wrap">
                    <Lock className="w-4 h-4 auth-input-icon" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="auth-submit-btn">
                  {loading ? 'Signing in...' : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {mode === 'REGISTER' && (
              <form onSubmit={handleRegister} className="auth-form">
                <div className="auth-name-grid">
                  <div className="auth-field">
                    <label>First Name</label>
                    <div className="auth-input-wrap">
                      <UserIcon className="w-4 h-4 auth-input-icon" />
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Sarah"
                      />
                    </div>
                  </div>
                  <div className="auth-field">
                    <label>Last Name</label>
                    <div className="auth-input-wrap">
                      <UserIcon className="w-4 h-4 auth-input-icon" />
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Jenkins"
                      />
                    </div>
                  </div>
                </div>

                <div className="auth-field">
                  <label>Email Address</label>
                  <div className="auth-input-wrap">
                    <Mail className="w-4 h-4 auth-input-icon" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label>Password</label>
                  <div className="auth-input-wrap">
                    <Lock className="w-4 h-4 auth-input-icon" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="auth-submit-btn">
                  {loading ? 'Creating Account...' : (
                    <>
                      <span>Continue to Verification</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* VERIFY FORM */}
            {mode === 'VERIFY' && (
              <form onSubmit={handleVerify} className="auth-form">
                <div className="auth-field">
                  <label>6-Digit Verification Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    className="auth-otp-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="auth-submit-btn auth-submit-verify"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{loading ? 'Verifying...' : 'Verify & Enter PawHaven'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('LOGIN')}
                  className="auth-back-link"
                >
                  Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import { Brand, Theme } from '../Experience';
import { readDraft } from '../jobDraft';
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api/client';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import Tour from '../Tour';

export default function Login({ register = false }) {
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const hiring = params.get('intent') === 'hiring';
  const social = params.get('social');
  const pending = social === 'pending';
  const mode = register ? 'register' : 'login';
  const intent = hiring ? '?intent=hiring' : '';
  const duplicate = 'Already registered. Sign in using your original method.';
  const [message, setMessage] = useState(
    social === 'duplicate'
      ? duplicate
      : social === 'failed'
        ? 'Could not verify your account. Allow access to a verified email and retry.'
        : params.has('access')
          ? 'Account access changed. Sign in again.'
          : params.has('logout')
            ? 'Logged out successfully'
            : '',
  );
  const [providers, setProviders] = useState(null);
  const [verified, setVerified] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, reveal] = useState(false);
  useEffect(() => {
    let active = true;
    if (pending)
      api
        .get('/auth/social/pending')
        .then(({ data }) => {
          if (data.mode !== mode) throw Error();
          if (active) setVerified(data.email);
        })
        .catch(() => {
          if (active) setMessage('Session expired. Start again.');
        });
    else
      api
        .get('/auth/social')
        .then(({ data }) => {
          if (active) setProviders(Array.isArray(data) ? data : []);
        })
        .catch(() => {
          if (active) setProviders([]);
        });
    return () => {
      active = false;
    };
  }, [pending, mode]);
  function start(name) {
    const key = name.toLowerCase();
    if (!providers?.includes(key))
      return setMessage(name + ' sign-in is unavailable here. You can still use email.');
    location.assign(
      api.defaults.baseURL + '/auth/social/' + key + '/start?mode=' + mode + (hiring ? '&intent=hiring' : ''),
    );
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await api.post(pending ? '/auth/social/finish' : '/auth/' + mode, body);
      const { user, accessToken } = res.data.data;
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify(user));
      navigate(
        user.accessRole === 'admin'
          ? '/admin'
          : user.accessRole === 'recruiter'
            ? '/recruiter'
            : hiring
              ? '/access'
              : readDraft()
                ? '/dashboard/gaps'
                : '/dashboard',
        { replace: true },
      );
    } catch (err) {
      const info = err.response?.data?.message;
      setMessage(
        info === 'User already exists'
          ? duplicate
          : err.response?.status === 410
            ? 'Session expired. Start again.'
            : info || 'Unable to continue. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="authPage">
      <header className="siteBar">
        <div className="accountHead">
          <Brand />
          <Theme />
        </div>
      </header>
      <div className="split">
        <Tour hiring={hiring} />
        <div className="credentials">
          <h1>{register ? (pending ? 'Complete your profile' : 'Create Account') : 'Welcome Back'}</h1>
          <p>
            {hiring
              ? 'Recruiter access requires approval.'
              : register
                ? 'Tell us a little about yourself.'
                : 'Pick up where you left off.'}
          </p>
          {!pending && (
            <>
              <div className="providers">
                {['Google', 'LinkedIn', 'GitHub'].map((name) => (
                  <button
                    key={name}
                    disabled={!providers?.includes(name.toLowerCase())}
                    title={
                      providers?.includes(name.toLowerCase()) ? name : name + ' sign-in is not configured'
                    }
                    onClick={() => start(name)}
                  >
                    <img src={'/tour/' + name.toLowerCase() + '.svg'} alt="" />
                    {name}
                  </button>
                ))}
              </div>
              <div className="or">
                {providers?.length ? 'or use email' : 'Email sign-in only in this environment'}
              </div>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          <form onSubmit={submit}>
            {register && (
              <>
                <label>
                  Full name
                  <input
                    required
                    name="fullName"
                    autoComplete="name"
                    maxLength={90}
                    pattern=".*\S.*"
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Career stage
                  <select name="stage" required defaultValue={hiring ? 'Recruiter' : ''}>
                    <option disabled value="">
                      Choose your current stage
                    </option>
                    {['Student', 'Job seeker', 'Working professional', 'Recruiter'].map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {pending ? (
              <p>{verified}</p>
            ) : (
              <>
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </label>
                <label>
                  Password
                  <span className="password">
                    <input
                      name="password"
                      type={show ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder={register ? 'At least 6 characters' : 'Your password'}
                      autoComplete={register ? 'new-password' : 'current-password'}
                    />
                    <button
                      type="button"
                      aria-label={show ? 'Hide password' : 'Show password'}
                      onClick={() => reveal(!show)}
                    >
                      {show ? <EyeOff /> : <Eye />}
                    </button>
                  </span>
                </label>
              </>
            )}
            <button type="submit" disabled={busy || (pending && !verified)}>
              {busy ? 'Please wait…' : register ? 'Create Account' : 'Sign In'} <ArrowRight size={17} />
            </button>
          </form>
          <p>
            {pending ? (
              <Link to={'/' + mode + intent}>Start again</Link>
            ) : register ? (
              <>
                Already registered? <Link to={'/login' + intent}>Sign in here</Link>
              </>
            ) : (
              <>
                New here? <Link to={'/register' + intent}>Register here</Link>
              </>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}

import { capture } from '../services/posthog.js';
import { identifyUser } from '../services/posthog';
import { afterLogin, destination, rememberNext, socialNext } from '../navigation';
import { SiteHeader } from '../components/Frame';
import { readDraft } from '../jobDraft';
import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api/client';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import Tour from '../Tour';

export default function Login({ register = false }) {
  const { search } = useLocation();
  return <AccountForm key={search} register={register} search={search} />;
}

function AccountForm({ register, search }) {
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const hiring = params.get('intent') === 'hiring';
  const social = params.get('social');
  const pending = social === 'pending';
  const mode = register ? 'register' : 'login';
  const next = destination(params.get('next')) || (social ? socialNext() : '');
  const intent = hiring ? '?intent=hiring' : next ? '?next=' + encodeURIComponent(next) : '';
  const duplicate = 'Already registered. Sign in using your original method.';
  const notices = new Map([
    ['duplicate', duplicate],
    ['cancelled', 'Sign-in cancelled. Choose another method or try again.'],
    ['expired', 'Your sign-in session expired. Allow cookies and start again.'],
    ['failed', 'Could not verify your account. Allow access to a verified email and retry.'],
  ]);
  const [message, setMessage] = useState(notices.get(social) ||
    (params.has('access') ? 'Account access changed. Sign in again.' :
      params.has('logout') ? 'Logged out successfully' : ''));
  const [retry, setRetry] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [providers, setProviders] = useState(null);
  const [verified, setVerified] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, reveal] = useState(false);
  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    if (pending)
      api
        .get('/auth/social/pending')
        .then(({ data }) => {
          if (data.mode !== mode || !data.email) throw Error();
          if (active) setVerified(data.email);
        })
        .catch((error) => {
          if (!active) return;
          if (error.response?.status === 410) setMessage('Session expired. Start again.');
          else setLoadFailed(true);
        });
    else
      api
        .get('/auth/social')
        .then(({ data }) => {
          if (active) setProviders(Array.isArray(data) ? data : []);
        })
        .catch(() => {
          if (active) setLoadFailed(true);
        });
    return () => {
      active = false;
    };
  }, [pending, mode, retry]);
  const available = ['Google', 'LinkedIn', 'GitHub'].filter((name) =>
    providers?.includes(name.toLowerCase()),
  );
  function start(name) {
    const key = name.toLowerCase();
    if (!providers?.includes(key))
      return setMessage(name + ' sign-in is unavailable here. You can still use email.');
    rememberNext(next);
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
      identifyUser(user);
      rememberNext('');
      navigate(afterLogin(user.accessRole, next, hiring, readDraft()), { replace: true });
    } catch (err) {
      capture(mode === 'register' ? 'signup_failed' : 'login_failed', { status_code: err.response?.status });
      if (err.response?.status === 410) setVerified('');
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
    <main className="authPage" data-mode={register?"join":"login"}>
      <SiteHeader/>
      <div className="split">
        <div className="credentials">
          <div className="accountContext">{pending?'Identity check':hiring?'Recruiter access':register?'New workspace':'Your workspace'}</div>
          <h1>{register ? (pending ? 'Complete your profile' : 'Create Account') : 'Welcome Back'}</h1>
          <p>
            {hiring
              ? 'Recruiter access requires approval.'
              : register
                ? 'Tell us a little about yourself.'
                : 'Pick up where you left off.'}
          </p>
          {loadFailed && (
            <div className="authRetry" role="alert">
              {pending ? 'Could not check your session.' : 'Social sign-in could not load. Email is still available.'}
              <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
            </div>
          )}
          {pending && !verified && !message && !loadFailed && <p role="status">Checking your account…</p>}
          {!pending && available.length > 0 && (
            <>
              <div className="providers">
                {available.map((name) => (
                  <button key={name} type="button" onClick={() => start(name)}>
                    <img src={'/tour/' + name.toLowerCase() + '.svg'} alt="" />
                    {name}
                  </button>
                ))}
              </div>
              <div className="or">or use email</div>
            </>
          )}
          {message && <p role="alert">{message}</p>}
          {(!pending || verified) && <form onSubmit={submit}>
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
              <p className="verifiedEmail">{verified}</p>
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
          </form>}
          {register && <p className="signupTerms">Review our <Link to="/terms" target="_blank" rel="noopener">Terms of use</Link> and <Link to="/privacy" target="_blank" rel="noopener">Privacy notice</Link> before registering.</p>}
          <p>
            {pending ? (
              <Link replace to={'/' + mode + intent}>Start again</Link>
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
        <Tour hiring={hiring} />
      </div>
    </main>
  );
}

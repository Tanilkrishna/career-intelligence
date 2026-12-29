import { Brand, Theme } from '../Experience';
import { readDraft } from '../jobDraft';
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../services/api/client';
import { useToast } from '../components/ToastProvider';
import { Target, Loader2, ArrowRight } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const hiring = new URLSearchParams(location.search).get('intent') === 'hiring';
  const toast = useToast();

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('logout')) {
      toast.success("Logged out successfully");
      // Clear the param from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const { accessToken, user } = res.data.data;
      
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      toast.success("Login successful ✅");
      navigate(user.accessRole === 'admin' ? '/admin' : user.accessRole === 'recruiter' ? '/recruiter' : hiring ? '/access' : readDraft() ? '/dashboard/gaps' : '/dashboard');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to login';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex items-center justify-between mb-6"><Brand/><Theme/></div>
      <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-bl-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-tr-full blur-3xl"></div>
        
        <div className="relative z-10 flex flex-col items-center">
          <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-3 rounded-2xl mb-6 shadow-lg shadow-blue-900/20">
            <Target className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-gray-400 mb-8 text-center">{hiring ? 'Sign in to request recruiter access.' : 'Sign in to your Career Intelligence workspace.'}</p>

          {location.search.includes('access=changed') && <p role="status" className="text-teal-200">Account access changed. Sign in again.</p>}
          <form onSubmit={handleLogin} className="w-full space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1" htmlFor="Email">Email</label>
              <input
                id="Email" type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1" htmlFor="Password">Password</label>
              <input
                id="Password" type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="••••••••"
              />
            </div>

            {/* Removed inline error for toasts */}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Sign In</span>}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="text-gray-500 text-sm mt-8">
            Don't have an account? <Link to={hiring?'/register?intent=hiring':'/register'} className="text-blue-400 hover:text-blue-300 font-medium transition-colors">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

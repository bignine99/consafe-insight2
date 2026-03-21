import React, { useState } from 'react';

const ADMIN_PASSWORD = '0172';
const ADMIN_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';

interface Props {
  onConnect: (key: string) => void;
}

export const ApiKeyModal: React.FC<Props> = ({ onConnect }) => {
  const [value, setValue] = useState('');
  const [mode, setMode] = useState<'password' | 'apikey'>('password');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    if (!value.trim()) {
      setError('Enter value');
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 500));

    if (mode === 'password') {
      if (value === ADMIN_PASSWORD) {
        if (!ADMIN_API_KEY) {
          setError('Server API key not configured. Please use API Key mode instead.');
          setLoading(false);
          return;
        }
        localStorage.setItem('consafe_api_key', ADMIN_API_KEY);
        onConnect(ADMIN_API_KEY);
      } else {
        setError('Wrong password');
        setLoading(false);
      }
    } else {
      if (value.startsWith('AIza') && value.length > 20) {
        localStorage.setItem('consafe_api_key', value);
        onConnect(value);
      } else {
        setError('Invalid API key format. Must start with "AIza"');
        setLoading(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="w-full max-w-md mx-4 bg-slate-800/90 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 items-center justify-center mb-5 shadow-lg shadow-amber-500/30">
            <i className="fas fa-hard-hat text-4xl text-white"></i>
          </div>
          <h1 className="text-2xl font-black text-white mb-2">ConSafe Insight</h1>
          <p className="text-slate-400 text-sm">Construction Site Safety AI</p>
        </div>

        <div className="flex gap-2 bg-black/20 rounded-2xl p-1.5 mb-6">
          <button
            onClick={() => { setMode('password'); setError(''); setValue(''); }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'password'
                ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <i className="fas fa-lock mr-2"></i>Admin Login
          </button>
          <button
            onClick={() => { setMode('apikey'); setError(''); setValue(''); }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'apikey'
                ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <i className="fas fa-key mr-2"></i>API Key
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="block text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">
            {mode === 'password' ? 'Admin Password' : 'Gemini API Key'}
          </label>
          <input
            type={mode === 'password' ? 'password' : 'text'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={mode === 'password' ? 'Password' : 'AIza...'}
            autoFocus
            className="w-full px-5 py-4 bg-black/30 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none mb-4"
          />
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mb-4 text-red-300 text-sm">
              <i className="fas fa-exclamation-circle mr-2"></i>{error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-white bg-gradient-to-r from-amber-400 to-amber-600 hover:shadow-lg hover:shadow-amber-500/20 disabled:opacity-60 transition-all"
          >
            {loading ? 'Connecting...' : 'Connect AI Engine'}
          </button>
        </form>

        <p className="text-slate-500 text-xs text-center mt-6">
          <i className="fas fa-lock mr-1"></i>API key stored in browser only
        </p>
      </div>
    </div>
  );
};

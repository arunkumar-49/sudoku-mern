import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../api';
import toast from 'react-hot-toast';

export default function GoogleSuccess() {
  const [searchParams] = useSearchParams();
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) { navigate('/login'); return; }

    localStorage.setItem('token', token);

    authAPI.getMe()
      .then(({ data }) => {
        loginWithToken(token, data.user);
        toast.success(`Welcome, ${data.user.name}! 🎯`);
        navigate('/');
      })
      .catch(() => {
        navigate('/login?error=google_failed');
      });
  }, []);

  return (
    <div className="loading-page">
      <div className="spinner" style={{ width: 48, height: 48 }} />
      <p>Signing you in with Google...</p>
    </div>
  );
}

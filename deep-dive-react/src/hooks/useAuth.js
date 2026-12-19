import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../context/AuthContext';
import { API_URL } from '../api';

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { loginSuccess, logout: contextLogout } = useAuthContext();

  const authenticate = async (email, password, isSignUp = false) => {
    setLoading(true);
    setError(null);

    const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Authorisation failed');
      }

      if (data.token) {
        loginSuccess(data.token, data.email, data.phone, data.name, data.avatar);
        navigate('/cabinet');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    contextLogout();
    navigate('/login');
  };

  return { authenticate, logout, loading, error };
};

import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('userEmail'));

  const loginSuccess = (newToken, email, phone, name) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('userEmail', email);
    localStorage.setItem('userName', name || email.split('@')[0]);
    if (phone) {
      localStorage.setItem('userPhone', phone);
    }
    setToken(newToken);
    setUserEmail(email);
  };

  const logout = () => {
    const currentEmail = localStorage.getItem('userEmail');
    if (currentEmail) {
      localStorage.removeItem(`userBookings_${currentEmail}`);
    }
    localStorage.removeItem('userBookings');
    localStorage.removeItem('token');
    localStorage.removeItem('userPhone');
    localStorage.removeItem('userAvatar');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');

    setToken(null);
    setUserEmail(null);
    window.dispatchEvent(new Event('bookingsUpdated'));
  };

  return (
    <AuthContext.Provider value={{ token, userEmail, isAuth: !!token, loginSuccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useContext(AuthContext);

import { useState } from 'react';

export const usePost = (url) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const postData = async (data) => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(responseData.message || `Server error: ${response.status}`);
      }

      if (url.includes('/api/bookings')) {
        const userEmail = localStorage.getItem('userEmail') || 'guest';
        const storageKey = `userBookings_${userEmail}`;
        const existingBookings = JSON.parse(localStorage.getItem(storageKey)) || [];

        const newBooking = {
          id: responseData.id || Date.now(),
          title: data.title || 'Diving Tour',
          price: data.price || 0,
          date: new Date().toLocaleDateString(),
        };

        localStorage.setItem(storageKey, JSON.stringify([...existingBookings, newBooking]));
        window.dispatchEvent(new Event('bookingsUpdated'));
      }

      return responseData;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { postData, loading, error };
};

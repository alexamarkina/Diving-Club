import React, { useState, useRef } from 'react';
import styles from './Profile.module.css';
import { useAuth } from '../hooks/useAuth';
import { useAuthContext } from '../context/AuthContext';
import { API_URL } from '../api';

export default function Profile() {
  const { logout } = useAuth();
  const { loginSuccess } = useAuthContext();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(localStorage.getItem('userName') || 'Sashka');
  const [avatar, setAvatar] = useState(localStorage.getItem('userAvatar') || null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(name);

  const [email, setEmail] = useState(localStorage.getItem('userEmail') || '');
  const [phone, setPhone] = useState(localStorage.getItem('userPhone') || '+380 00 000 00 00');
  const [isEditingContacts, setIsEditingContacts] = useState(false);
  const [tempEmail, setTempEmail] = useState(email);
  const [tempPhone, setTempPhone] = useState(phone);
  const [errorMsg, setErrorMsg] = useState('');

  const updateProfileOnServer = async (
    updatedEmail,
    updatedPhone,
    updatedName,
    updatedAvatar = avatar
  ) => {
    setErrorMsg('');
    const response = await fetch(`${API_URL}/api/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({
        email: updatedEmail,
        phone: updatedPhone,
        name: updatedName,
        avatar: updatedAvatar,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to update profile');
    }

    loginSuccess(data.token, data.email, data.phone, data.name, data.avatar);
    return data;
  };

  const handleSaveName = async () => {
    try {
      await updateProfileOnServer(email, phone, tempName, avatar);
      setName(tempName);
      setIsEditingName(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveContacts = async () => {
    try {
      await updateProfileOnServer(tempEmail, tempPhone, name, avatar);
      setEmail(tempEmail);
      setPhone(tempPhone);
      setIsEditingContacts(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Image = reader.result;
      try {
        await updateProfileOnServer(email, phone, name, base64Image);
        setAvatar(base64Image);
      } catch (err) {
        setErrorMsg(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className={styles.profileSection}>
      <div className={styles.headerCentered}>
        <div
          className={styles.avatarWrapper}
          onClick={() => fileInputRef.current.click()}
          title="Change photo"
        >
          {avatar ? (
            <img src={avatar} alt="Avatar" className={styles.avatarImg} />
          ) : (
            <div className={styles.avatarPlaceholder}>👤</div>
          )}
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleAvatarUpload}
          />
        </div>

        {isEditingName ? (
          <div className={styles.editNameBox}>
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              className={styles.nameInput}
            />
            <button onClick={handleSaveName} className={styles.saveBtn}>
              Save
            </button>
          </div>
        ) : (
          <h1 className={styles.userName}>
            {name}
            <span onClick={() => setIsEditingName(true)} className={styles.editIcon}>
              ✏️
            </span>
          </h1>
        )}
        <p className={styles.status}>Status: experienced fish</p>
      </div>

      <div className={styles.contactCard}>
        {errorMsg && <p style={{ color: '#ff6b6b', marginBottom: '10px' }}>{errorMsg}</p>}
        {isEditingContacts ? (
          <div className={styles.editContactsBox}>
            <input type="email" value={tempEmail} onChange={(e) => setTempEmail(e.target.value)} />
            <input type="tel" value={tempPhone} onChange={(e) => setTempPhone(e.target.value)} />
            <button onClick={handleSaveContacts} className={styles.saveBtn}>
              Save info
            </button>
          </div>
        ) : (
          <>
            <p>
              Email: <strong>{email}</strong>
            </p>
            <p>
              Phone: <strong>{phone}</strong>
            </p>
            <button onClick={() => setIsEditingContacts(true)} className={styles.changeInfoText}>
              Change info
            </button>
          </>
        )}
      </div>

      <button onClick={logout} className={styles.logoutBtn}>
        Log out
      </button>
    </section>
  );
}

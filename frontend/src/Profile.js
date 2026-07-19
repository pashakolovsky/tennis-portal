import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useDisplayMode } from './DisplayModeContext';

const API = 'http://localhost:5001/api';

const levelDescriptions = {
  '1.0-1.5': 'Игрок только начинает знакомство с теннисом, отсутствует соревновательный опыт и базовое понимание правил.',
  '2.0': 'Начинающий игрок, умеет вводить мяч в игру, поддерживать короткие розыгрыши и понимает основные правила.',
  '2.5': 'Любитель начального уровня, способен контролировать простые удары, удерживать мяч в корте и играть тренировочные матчи.',
  '3.0': 'Первый серьёзный уровень. Теннисист уверенно играет с задней линии, использует основные вращения и начинает понимать тактику игры.',
  '3.5': 'Один из самых распространённых уровней среди любителей. Игрок стабильно выполняет удары справа и слева, контролирует подачу и способен участвовать в любительских турнирах.',
  '4.0': 'Продвинутый любитель. Характерна уверенная техника, хорошие перемещения по корту и разнообразная тактика.',
  '4.5': 'Очень сильный любитель. Часто участвует в турнирах и обладает широким техническим арсеналом.',
  '5.0': 'Полупрофессиональный уровень. Игрок регулярно выступает на серьёзных соревнованиях.',
  '5.5-7.0': 'Профессиональные теннисисты. Спортсмены национального и международного уровня.'
};

const compressImage = (file, maxWidth = 600, maxHeight = 600, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

function Profile({ userId, onUpdate }) {
  const { mode } = useDisplayMode();
  const isDesktop = mode === 'desktop';

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [level, setLevel] = useState('');
  const [photo, setPhoto] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [editingPhone, setEditingPhone] = useState(false);
  const [editingLocation, setEditingLocation] = useState(false);
  const [editingLevel, setEditingLevel] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  
  const fileInputRef = useRef(null);

  const locationOptions = ['Марсель', 'Марсель 2', 'ЕБ', 'Другое'];
  const levelOptions = ['1.0-1.5', '2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0', '5.5-7.0'];

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    try {
      const res = await axios.get(`${API}/players/profile/${userId}`);
      setProfile(res.data);
      setPhone(res.data.phone || '');
      setLocation(res.data.location || '');
      setLevel(res.data.level || '');
      setPhoto(res.data.photo || '');
      setLoading(false);
    } catch (err) {
      setMessage({ text: 'Ошибка загрузки профиля', type: 'error' });
      setLoading(false);
    }
  };

  const handleUpdatePhone = async () => {
    try {
      await axios.put(`${API}/players/phone/${userId}`, { phone });
      setMessage({ text: 'Телефон успешно обновлён', type: 'success' });
      setEditingPhone(false);
      loadProfile();
      if (onUpdate) onUpdate();
    } catch (err) {
      setMessage({ text: 'Ошибка обновления телефона', type: 'error' });
    }
  };

  const handleUpdateLocation = async () => {
    try {
      await axios.put(`${API}/players/location/${userId}`, { location });
      setMessage({ text: 'Место жительства обновлено', type: 'success' });
      setEditingLocation(false);
      loadProfile();
      if (onUpdate) onUpdate();
    } catch (err) {
      setMessage({ text: 'Ошибка обновления места жительства', type: 'error' });
    }
  };

  const handleUpdateLevel = async () => {
    try {
      await axios.put(`${API}/players/level/${userId}`, { level });
      setMessage({ text: 'Уровень игры обновлён', type: 'success' });
      setEditingLevel(false);
      loadProfile();
      if (onUpdate) onUpdate();
    } catch (err) {
      setMessage({ text: 'Ошибка обновления уровня', type: 'error' });
    }
  };

  const handlePhotoUpload = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Файл слишком большой. Максимум 5MB', type: 'error' });
      return;
    }

    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Пожалуйста, выберите изображение', type: 'error' });
      return;
    }

    try {
      setMessage({ text: 'Обработка фото...', type: 'success' });
      
      const compressedPhoto = await compressImage(file, 600, 600, 0.7);
      
      await axios.put(`${API}/players/photo/${userId}`, { photo: compressedPhoto });
      setMessage({ text: 'Фото успешно загружено', type: 'success' });
      setPhoto(compressedPhoto);
      loadProfile();
      if (onUpdate) onUpdate();
    } catch (err) {
      setMessage({ text: 'Ошибка загрузки фото', type: 'error' });
      console.error(err);
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('Удалить фото профиля?')) return;
    try {
      await axios.put(`${API}/players/photo/${userId}`, { photo: null });
      setMessage({ text: 'Фото удалено', type: 'success' });
      setPhoto('');
      loadProfile();
      if (onUpdate) onUpdate();
    } catch (err) {
      setMessage({ text: 'Ошибка удаления фото', type: 'error' });
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 4) {
      setMessage({ text: 'Новый пароль должен быть не менее 4 символов', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ text: 'Пароли не совпадают', type: 'error' });
      return;
    }

    try {
      await axios.put(`${API}/players/password/${userId}`, {
        oldPassword,
        newPassword
      });
      setMessage({ text: 'Пароль успешно изменён', type: 'success' });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setEditingPassword(false);
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage({ text: err.response.data.error, type: 'error' });
      } else {
        setMessage({ text: 'Ошибка смены пароля', type: 'error' });
      }
    }
  };

  const styles = {
    container: {
      maxWidth: 800,
      margin: '0 auto'
    },
    card: {
      background: 'white',
      padding: isDesktop ? '28px' : '16px',
      borderRadius: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      marginBottom: isDesktop ? '24px' : '16px'
    },
    cardTitle: {
      fontSize: isDesktop ? '20px' : '18px',
      fontWeight: '600',
      color: '#1a1a2e',
      marginBottom: isDesktop ? '20px' : '16px',
      borderBottom: '2px solid #f0f0f5',
      paddingBottom: isDesktop ? '12px' : '10px'
    },
    profileHeader: {
      display: 'flex',
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: 'center',
      gap: isDesktop ? '30px' : '16px',
      marginBottom: isDesktop ? '24px' : '20px'
    },
    avatarContainer: {
      width: isDesktop ? '120px' : '80px',
      height: isDesktop ? '120px' : '80px',
      flexShrink: 0
    },
    avatar: {
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      objectFit: 'cover',
      border: '3px solid #f0f0f5',
      background: '#f8f9fc'
    },
    avatarPlaceholder: {
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      background: '#f0f0f5',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: isDesktop ? '48px' : '32px',
      color: '#b0b0b8',
      border: '3px solid #f0f0f5'
    },
    photoActions: {
      marginTop: isDesktop ? '8px' : '6px',
      display: 'flex',
      gap: isDesktop ? '8px' : '6px',
      justifyContent: 'center'
    },
    photoButton: {
      padding: isDesktop ? '4px 12px' : '4px 10px',
      fontSize: isDesktop ? '12px' : '11px',
      background: '#1a1a2e',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer'
    },
    photoButtonDanger: {
      padding: isDesktop ? '4px 12px' : '4px 10px',
      fontSize: isDesktop ? '12px' : '11px',
      background: '#e94560',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer'
    },
    infoRow: {
      display: 'flex',
      flexDirection: isDesktop ? 'row' : 'column',
      padding: isDesktop ? '10px 0' : '8px 0',
      borderBottom: '1px solid #f5f5fa'
    },
    infoLabel: {
      fontWeight: '500',
      color: '#4a4a6a',
      width: isDesktop ? '140px' : '100%',
      fontSize: isDesktop ? '14px' : '13px'
    },
    infoValue: {
      color: '#1a1a2e',
      flex: 1,
      fontSize: isDesktop ? '14px' : '13px'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: isDesktop ? 'repeat(3, 1fr)' : 'repeat(3, 1fr)',
      gap: isDesktop ? '16px' : '10px',
      marginTop: isDesktop ? '12px' : '12px'
    },
    statItem: {
      background: '#f8f9fc',
      padding: isDesktop ? '16px' : '12px',
      borderRadius: '10px',
      textAlign: 'center'
    },
    statNumber: {
      fontSize: isDesktop ? '28px' : '22px',
      fontWeight: '700',
      color: '#1a1a2e'
    },
    statLabel: {
      fontSize: isDesktop ? '13px' : '11px',
      color: '#7f8c8d',
      marginTop: '2px'
    },
    input: {
      padding: isDesktop ? '10px 14px' : '8px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      background: '#fafafa',
      marginRight: isDesktop ? '10px' : '6px',
      marginBottom: isDesktop ? '10px' : '8px',
      width: isDesktop ? '240px' : '100%',
      boxSizing: 'border-box'
    },
    select: {
      padding: isDesktop ? '10px 14px' : '8px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      background: '#fafafa',
      marginRight: isDesktop ? '10px' : '6px',
      marginBottom: isDesktop ? '10px' : '8px',
      width: isDesktop ? '240px' : '100%',
      boxSizing: 'border-box'
    },
    button: {
      padding: isDesktop ? '10px 20px' : '8px 16px',
      background: '#1a1a2e',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      width: isDesktop ? 'auto' : '100%'
    },
    buttonSecondary: {
      padding: isDesktop ? '10px 20px' : '8px 16px',
      background: 'transparent',
      color: '#1a1a2e',
      border: '1px solid #ddd',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      marginLeft: isDesktop ? '10px' : '6px',
      width: isDesktop ? 'auto' : '100%'
    },
    editLink: {
      color: '#3498db',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      marginLeft: isDesktop ? '12px' : '10px',
      textDecoration: 'underline',
      display: 'inline-block'
    },
    message: {
      padding: isDesktop ? '12px 16px' : '10px 14px',
      borderRadius: '8px',
      marginBottom: '16px',
      fontSize: isDesktop ? '14px' : '13px'
    },
    success: {
      background: '#e8f5e9',
      color: '#2e7d32'
    },
    error: {
      background: '#fee',
      color: '#e94560'
    },
    levelHint: {
      background: '#f8f9fc',
      padding: isDesktop ? '12px 16px' : '10px 14px',
      borderRadius: '8px',
      fontSize: isDesktop ? '13px' : '12px',
      color: '#4a4a6a',
      marginTop: isDesktop ? '8px' : '6px',
      borderLeft: '3px solid #3498db'
    },
    hiddenInput: {
      display: 'none'
    },
    buttonRow: {
      display: 'flex',
      flexDirection: isDesktop ? 'row' : 'column',
      gap: isDesktop ? '10px' : '6px',
      width: isDesktop ? 'auto' : '100%'
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Загрузка профиля...</div>;
  }

  if (!profile) {
    return <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Профиль не найден</div>;
  }

  return (
    <div style={styles.container}>
      {message.text && (
        <div style={{ ...styles.message, ...(message.type === 'success' ? styles.success : styles.error) }}>
          {message.text}
        </div>
      )}

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Мой профиль</h3>
        
        <div style={styles.profileHeader}>
          <div style={styles.avatarContainer}>
            {photo ? (
              <img src={photo} alt="Фото профиля" style={styles.avatar} />
            ) : (
              <div style={styles.avatarPlaceholder}>👤</div>
            )}
          </div>
          <div style={{ textAlign: isDesktop ? 'left' : 'center' }}>
            <h2 style={{ margin: 0, color: '#1a1a2e', fontSize: isDesktop ? '24px' : '20px' }}>{profile.name}</h2>
            <p style={{ color: '#7f8c8d', margin: '4px 0', fontSize: isDesktop ? '14px' : '13px' }}>@{profile.login}</p>
            <div style={styles.photoActions}>
              <button style={styles.photoButton} onClick={handlePhotoUpload}>Загрузить фото</button>
              {photo && (
                <button style={styles.photoButtonDanger} onClick={handleRemovePhoto}>Удалить</button>
              )}
              <input
                type="file"
                ref={fileInputRef}
                style={styles.hiddenInput}
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
          </div>
        </div>

        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Место жительства</span>
          <span style={styles.infoValue}>
            {profile.location || 'Не указано'}
            <span style={styles.editLink} onClick={() => setEditingLocation(!editingLocation)}>
              {editingLocation ? 'Отмена' : 'Изменить'}
            </span>
          </span>
        </div>
        {editingLocation && (
          <div style={{ marginTop: isDesktop ? '12px' : '8px' }}>
            <select
              style={styles.select}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="">Выберите вариант</option>
              {locationOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <button style={styles.button} onClick={handleUpdateLocation}>Сохранить</button>
          </div>
        )}

        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Телефон</span>
          <span style={styles.infoValue}>
            {profile.phone || 'Не указан'}
            <span style={styles.editLink} onClick={() => setEditingPhone(!editingPhone)}>
              {editingPhone ? 'Отмена' : 'Изменить'}
            </span>
          </span>
        </div>
        {editingPhone && (
          <div style={{ marginTop: isDesktop ? '12px' : '8px' }}>
            <input
              style={styles.input}
              placeholder="+79001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^+\d]/g, ''))}
            />
            <button style={styles.button} onClick={handleUpdatePhone}>Сохранить</button>
          </div>
        )}

        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Уровень игры</span>
          <span style={styles.infoValue}>
            {profile.level || 'Не указан'}
            <span style={styles.editLink} onClick={() => setEditingLevel(!editingLevel)}>
              {editingLevel ? 'Скрыть' : 'Изменить'}
            </span>
          </span>
        </div>
        {editingLevel && (
          <div style={{ marginTop: isDesktop ? '12px' : '8px' }}>
            <select
              style={styles.select}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="">Выберите уровень</option>
              {levelOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <button style={styles.button} onClick={handleUpdateLevel}>Сохранить</button>
            {level && levelDescriptions[level] && (
              <div style={styles.levelHint}>
                <strong>{level}:</strong> {levelDescriptions[level]}
              </div>
            )}
          </div>
        )}

        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Роль</span>
          <span style={styles.infoValue}>
            {profile.role === 'admin' ? 'Администратор' : 'Пользователь'}
          </span>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Дата регистрации</span>
          <span style={styles.infoValue}>
            {new Date(profile.created_at).toLocaleDateString('ru-RU')}
          </span>
        </div>
      </div>

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Моя статистика</h3>
        <div style={styles.statsGrid}>
          <div style={styles.statItem}>
            <div style={styles.statNumber}>{profile.stats?.wins || 0}</div>
            <div style={styles.statLabel}>Победы</div>
          </div>
          <div style={styles.statItem}>
            <div style={styles.statNumber}>{profile.stats?.total_matches || 0}</div>
            <div style={styles.statLabel}>Матчей сыграно</div>
          </div>
          <div style={styles.statItem}>
            <div style={styles.statNumber}>{profile.stats?.win_rate || 0}%</div>
            <div style={styles.statLabel}>Винрейт</div>
          </div>
        </div>
      </div>

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Сменить пароль</h3>
        {!editingPassword ? (
          <button style={styles.button} onClick={() => setEditingPassword(true)}>
            Сменить пароль
          </button>
        ) : (
          <div>
            <input
              style={styles.input}
              type="password"
              placeholder="Старый пароль"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
            <input
              style={styles.input}
              type="password"
              placeholder="Новый пароль (мин. 4 символа)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <input
              style={styles.input}
              type="password"
              placeholder="Повторите новый пароль"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <div style={styles.buttonRow}>
              <button style={styles.button} onClick={handleChangePassword}>Сохранить</button>
              <button style={styles.buttonSecondary} onClick={() => {
                setEditingPassword(false);
                setOldPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setMessage({ text: '', type: '' });
              }}>Отмена</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Profile;
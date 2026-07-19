import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5001/api';

function transliterate(text) {
  const map = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E',
    'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
    'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
    'Ф': 'F', 'Х': 'Kh', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Shch',
    'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya'
  };
  
  return text.split('').map(char => map[char] || char).join('');
}

function Login({ onLogin, onRegister }) {
  const [isLogin, setIsLogin] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const locationOptions = ['Марсель', 'Марсель 2', 'ЕБ', 'Другое'];

  const handleLastNameChange = (value) => {
    setLastName(value);
    const transliterated = transliterate(value).toLowerCase();
    const cleanLogin = transliterated.replace(/[^a-z]/g, '');
    setLogin(cleanLogin);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!login.trim() || !password.trim()) {
      setError('Введите логин и пароль');
      return;
    }

    try {
      const res = await axios.post(`${API}/players/login`, {
        login: login.trim().toLowerCase(),
        password: password.trim()
      });
      
      if (res.data) {
        onLogin(res.data);
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.error || 'Ошибка входа');
      } else {
        setError('Ошибка подключения к серверу');
      }
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('Имя и фамилия обязательны');
      return;
    }

    if (!login.trim()) {
      setError('Логин не сгенерирован. Проверьте фамилию');
      return;
    }

    if (password.length < 4) {
      setError('Пароль должен быть не менее 4 символов');
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    if (!location) {
      setError('Выберите место жительства');
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    try {
      const checkRes = await axios.get(`${API}/players/check-login/${login}`);
      if (checkRes.data.exists) {
        setError('Логин уже занят. Попробуйте другую фамилию');
        return;
      }

      const res = await axios.post(`${API}/players/register`, {
        name: fullName,
        login: login.toLowerCase(),
        password: password.trim(),
        phone: phone.trim() || null,
        location: location
      });

      if (res.data) {
        setSuccess('Регистрация успешна! Войдите в систему.');
        setFirstName('');
        setLastName('');
        setLogin('');
        setPassword('');
        setConfirmPassword('');
        setPhone('');
        setLocation('');
        setTimeout(() => {
          setIsLogin(true);
          setSuccess('');
        }, 2000);
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.error || 'Ошибка регистрации');
      } else {
        setError('Ошибка подключения к серверу');
      }
    }
  };

  const styles = {
    container: {
      maxWidth: 420,
      margin: '20px auto',
      padding: '24px',
      background: 'white',
      borderRadius: '16px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      '@media (min-width: 768px)': {
        margin: '40px auto',
        padding: '40px'
      }
    },
    title: {
      fontSize: '22px',
      fontWeight: '700',
      color: '#1a1a2e',
      textAlign: 'center',
      marginBottom: 4,
      '@media (min-width: 768px)': {
        fontSize: '26px'
      }
    },
    subtitle: {
      color: '#7f8c8d',
      textAlign: 'center',
      marginBottom: '20px',
      fontSize: '13px',
      '@media (min-width: 768px)': {
        marginBottom: '28px',
        fontSize: '14px'
      }
    },
    inputGroup: {
      display: 'grid',
      gridTemplateColumns: '1fr',
      gap: '8px',
      marginBottom: '8px',
      '@media (min-width: 768px)': {
        gridTemplateColumns: '1fr 1fr',
        gap: '12px',
        marginBottom: '12px'
      }
    },
    input: {
      width: '100%',
      padding: '10px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: '14px',
      boxSizing: 'border-box',
      background: '#fafafa',
      transition: '0.2s',
      '@media (min-width: 768px)': {
        padding: '12px',
        fontSize: '15px'
      }
    },
    inputFull: {
      width: '100%',
      padding: '10px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: '14px',
      boxSizing: 'border-box',
      background: '#fafafa',
      marginBottom: '8px',
      transition: '0.2s',
      '@media (min-width: 768px)': {
        padding: '12px',
        fontSize: '15px',
        marginBottom: '12px'
      }
    },
    inputDisabled: {
      width: '100%',
      padding: '10px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: '14px',
      boxSizing: 'border-box',
      background: '#f0f0f5',
      color: '#666',
      marginBottom: '8px',
      cursor: 'not-allowed',
      '@media (min-width: 768px)': {
        padding: '12px',
        fontSize: '15px',
        marginBottom: '12px'
      }
    },
    select: {
      width: '100%',
      padding: '10px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: '14px',
      boxSizing: 'border-box',
      background: '#fafafa',
      marginBottom: '8px',
      transition: '0.2s',
      '@media (min-width: 768px)': {
        padding: '12px',
        fontSize: '15px',
        marginBottom: '12px'
      }
    },
    button: {
      width: '100%',
      padding: '12px',
      background: '#1a1a2e',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '15px',
      fontWeight: '600',
      cursor: 'pointer',
      marginTop: '4px',
      transition: '0.2s',
      '@media (min-width: 768px)': {
        padding: '14px',
        fontSize: '16px',
        marginTop: '8px'
      }
    },
    error: {
      background: '#fee',
      color: '#e94560',
      padding: '8px 12px',
      borderRadius: '8px',
      fontSize: '13px',
      marginBottom: '12px',
      textAlign: 'center',
      '@media (min-width: 768px)': {
        padding: '10px',
        fontSize: '14px',
        marginBottom: '16px'
      }
    },
    success: {
      background: '#e8f5e9',
      color: '#2e7d32',
      padding: '8px 12px',
      borderRadius: '8px',
      fontSize: '13px',
      marginBottom: '12px',
      textAlign: 'center',
      '@media (min-width: 768px)': {
        padding: '10px',
        fontSize: '14px',
        marginBottom: '16px'
      }
    },
    switchButton: {
      background: 'none',
      border: 'none',
      color: '#3498db',
      cursor: 'pointer',
      fontSize: '13px',
      marginTop: '12px',
      display: 'block',
      width: '100%',
      textDecoration: 'underline',
      '@media (min-width: 768px)': {
        fontSize: '14px',
        marginTop: '16px'
      }
    },
    label: {
      fontSize: '12px',
      fontWeight: '500',
      color: '#4a4a6a',
      marginBottom: '3px',
      display: 'block',
      '@media (min-width: 768px)': {
        fontSize: '13px',
        marginBottom: '4px'
      }
    },
    warningBox: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '8px',
      background: '#fff3cd',
      border: '2px solid #ffc107',
      borderRadius: '10px',
      padding: '10px 12px',
      marginBottom: '16px',
      boxShadow: '0 0 0 4px rgba(255, 193, 7, 0.15)',
      '@media (min-width: 768px)': {
        gap: '12px',
        padding: '14px 16px',
        marginBottom: '20px'
      }
    },
    warningIcon: {
      fontSize: '18px',
      flexShrink: 0,
      marginTop: '2px',
      '@media (min-width: 768px)': {
        fontSize: '24px'
      }
    },
    warningText: {
      fontSize: '12px',
      color: '#856404',
      lineHeight: '1.4',
      '@media (min-width: 768px)': {
        fontSize: '14px'
      }
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Теннисный клуб "Марсель"</h1>
      <p style={styles.subtitle}>
        {isLogin ? 'Войдите по логину и паролю' : 'Создайте аккаунт для участия в турнирах'}
      </p>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      {isLogin ? (
        <form onSubmit={handleLoginSubmit}>
          <label style={styles.label}>Логин</label>
          <input
            style={styles.inputFull}
            placeholder="Ваш логин (например, kolovskii)"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
          />

          <label style={styles.label}>Пароль</label>
          <input
            style={styles.inputFull}
            type="password"
            placeholder="Введите пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button style={styles.button} type="submit">Войти</button>
        </form>
      ) : (
        <>
          <div style={styles.warningBox}>
            <div style={styles.warningIcon}>⚠️</div>
            <div style={styles.warningText}>
              <strong>Важно!</strong> Используйте простой пароль, который вы точно не забудете.{' '}
              Не используйте пароль, который совпадает с паролем от социальных сетей, почты,{' '}
              госуслуг и других сервисов!
            </div>
          </div>

          <form onSubmit={handleRegisterSubmit}>
            <div style={styles.inputGroup}>
              <div>
                <label style={styles.label}>Имя *</label>
                <input
                  style={styles.input}
                  placeholder="Имя"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={styles.label}>Фамилия *</label>
                <input
                  style={styles.input}
                  placeholder="Фамилия"
                  value={lastName}
                  onChange={(e) => handleLastNameChange(e.target.value)}
                  required
                />
              </div>
            </div>

            <label style={styles.label}>Логин (автоматически из фамилии) *</label>
            <input
              style={styles.inputDisabled}
              placeholder="Логин сгенерируется автоматически"
              value={login}
              readOnly
            />

            <label style={styles.label}>Придумайте пароль *</label>
            <input
              style={styles.inputFull}
              type="password"
              placeholder="Минимум 4 символа"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <label style={styles.label}>Повторите пароль *</label>
            <input
              style={styles.inputFull}
              type="password"
              placeholder="Повторите пароль"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <label style={styles.label}>Телефон (необязательно)</label>
            <input
              style={styles.inputFull}
              placeholder="+79001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^+\d]/g, ''))}
            />

            <label style={styles.label}>Место жительства *</label>
            <select
              style={styles.select}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            >
              <option value="">Выберите вариант</option>
              {locationOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>

            <button style={styles.button} type="submit">Зарегистрироваться</button>
          </form>
        </>
      )}

      <button style={styles.switchButton} onClick={() => {
        setIsLogin(!isLogin);
        setError('');
        setSuccess('');
        setFirstName('');
        setLastName('');
        setLogin('');
        setPassword('');
        setConfirmPassword('');
        setPhone('');
        setLocation('');
      }}>
        {isLogin ? 'Нет аккаунта? Зарегистрируйтесь' : 'Уже есть аккаунт? Войдите'}
      </button>
    </div>
  );
}

export default Login;
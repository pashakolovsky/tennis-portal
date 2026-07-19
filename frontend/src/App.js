import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Login from './Login';
import Home from './Home';
import Profile from './Profile';
import Bracket from './Bracket';
import { DisplayModeProvider, useDisplayMode } from './DisplayModeContext';

const API = 'http://localhost:5001/api';

// ===== МОДАЛЬНОЕ ОКНО ДЛЯ РЕДАКТИРОВАНИЯ ТУРНИРА =====
const EditTournamentModal = ({ tournament, isOpen, onClose, onSave }) => {
  const { mode } = useDisplayMode();
  const isDesktop = mode === 'desktop';
  
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    description: '',
    photoLink: '',
    isDouble: false,
    entryFee: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tournament) {
      setFormData({
        name: tournament.name || '',
        date: tournament.date || '',
        description: tournament.description || '',
        photoLink: tournament.photo_link || '',
        isDouble: tournament.is_double === 1,
        entryFee: tournament.entry_fee || ''
      });
    }
  }, [tournament]);

  const handleSubmit = async () => {
    if (!formData.name || !formData.date) {
      alert('Название и дата обязательны');
      return;
    }
    setLoading(true);
    try {
      await onSave(tournament.id, {
        name: formData.name,
        date: formData.date,
        description: formData.description,
        photo_link: formData.photoLink,
        is_double: formData.isDouble ? 1 : 0,
        entry_fee: parseInt(formData.entryFee) || 0
      });
      onClose();
    } catch (err) {
      alert('Ошибка сохранения');
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  const modalStyles = {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    },
    modal: {
      background: 'white',
      padding: isDesktop ? '32px' : '24px',
      borderRadius: '16px',
      maxWidth: '500px',
      width: '100%',
      maxHeight: '90vh',
      overflowY: 'auto',
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
    },
    title: {
      fontSize: isDesktop ? '22px' : '20px',
      fontWeight: '700',
      color: '#1a1a2e',
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      color: '#4a4a6a',
      marginBottom: '4px'
    },
    input: {
      width: '100%',
      padding: isDesktop ? '10px 14px' : '8px 12px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      marginBottom: '16px',
      boxSizing: 'border-box'
    },
    checkboxLabel: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      color: '#4a4a6a',
      marginBottom: '16px',
      cursor: 'pointer'
    },
    buttonRow: {
      display: 'flex',
      gap: '10px',
      justifyContent: 'flex-end',
      marginTop: '8px'
    },
    button: {
      padding: isDesktop ? '10px 24px' : '8px 20px',
      background: '#1a1a2e',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500'
    },
    buttonCancel: {
      padding: isDesktop ? '10px 24px' : '8px 20px',
      background: 'transparent',
      color: '#4a4a6a',
      border: '1px solid #ddd',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500'
    }
  };

  return (
    <div style={modalStyles.overlay} onClick={onClose}>
      <div style={modalStyles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={modalStyles.title}>✏️ Редактировать турнир</h3>
        
        <label style={modalStyles.label}>Название *</label>
        <input
          style={modalStyles.input}
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Название турнира"
        />
        
        <label style={modalStyles.label}>Дата *</label>
        <input
          style={modalStyles.input}
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
        />
        
        <label style={modalStyles.label}>Описание</label>
        <input
          style={modalStyles.input}
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Описание турнира"
        />
        
        <label style={modalStyles.label}>Ссылка на фотоотчёт</label>
        <input
          style={modalStyles.input}
          value={formData.photoLink}
          onChange={(e) => setFormData({ ...formData, photoLink: e.target.value })}
          placeholder="https://..."
        />
        
        <label style={modalStyles.label}>Взнос за участие (руб)</label>
        <input
          style={modalStyles.input}
          type="number"
          value={formData.entryFee}
          onChange={(e) => setFormData({ ...formData, entryFee: e.target.value })}
          placeholder="0"
        />
        
        <label style={modalStyles.checkboxLabel}>
          <input
            type="checkbox"
            checked={formData.isDouble}
            onChange={(e) => setFormData({ ...formData, isDouble: e.target.checked })}
          />
          Парный турнир
        </label>
        
        <div style={modalStyles.buttonRow}>
          <button style={modalStyles.buttonCancel} onClick={onClose}>Отмена</button>
          <button style={modalStyles.button} onClick={handleSubmit} disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ===== ОСНОВНОЙ КОМПОНЕНТ APP =====
function AppContent() {
  const { mode, toggleMode } = useDisplayMode();
  const isDesktop = mode === 'desktop';

  const [players, setPlayers] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [bracketRefresh, setBracketRefresh] = useState(0);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newTournament, setNewTournament] = useState({ 
    name: '', 
    date: '', 
    description: '', 
    photoLink: '', 
    isDouble: false,
    entryFee: ''
  });
  const [activeTab, setActiveTab] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentUserLogin, setCurrentUserLogin] = useState(null);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [currentUserSuperAdmin, setCurrentUserSuperAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [editingTournament, setEditingTournament] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('tennis_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user.name);
        setCurrentUserId(user.id);
        setCurrentUserLogin(user.login);
        setCurrentUserRole(user.role);
        setCurrentUserSuperAdmin(user.is_super_admin || false);
        setIsLoggedIn(true);
        
        if (user.login === 'kolovskiy' && user.role !== 'admin') {
          setCurrentUserRole('admin');
          setCurrentUserSuperAdmin(true);
          const updatedUser = { ...user, role: 'admin', is_super_admin: true };
          localStorage.setItem('tennis_user', JSON.stringify(updatedUser));
        }
      } catch (e) {
        localStorage.removeItem('tennis_user');
      }
    }
  }, []);

  const loadPlayers = async () => {
    const res = await axios.get(`${API}/players`);
    setPlayers(res.data);
  };

  const loadTournaments = async () => {
    const res = await axios.get(`${API}/tournaments`);
    setTournaments(res.data);
  };

  const loadRanking = async () => {
    const res = await axios.get(`${API}/ranking`);
    setRanking(res.data);
  };

  useEffect(() => {
    if (isLoggedIn) {
      loadPlayers();
      loadTournaments();
      loadRanking();
    }
  }, [isLoggedIn]);

  const handleRegister = (player) => {
    const userData = {
      id: player.id,
      name: player.name,
      login: player.login,
      role: player.role,
      is_super_admin: player.is_super_admin || false
    };
    localStorage.setItem('tennis_user', JSON.stringify(userData));
    setCurrentUser(player.name);
    setCurrentUserId(player.id);
    setCurrentUserLogin(player.login);
    setCurrentUserRole(player.role);
    setCurrentUserSuperAdmin(player.is_super_admin || false);
    setIsLoggedIn(true);
  };

  const handleLogin = (player) => {
    const userData = {
      id: player.id,
      name: player.name,
      login: player.login,
      role: player.role,
      is_super_admin: player.is_super_admin || false
    };
    localStorage.setItem('tennis_user', JSON.stringify(userData));
    setCurrentUser(player.name);
    setCurrentUserId(player.id);
    setCurrentUserLogin(player.login);
    setCurrentUserRole(player.role);
    setCurrentUserSuperAdmin(player.is_super_admin || false);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('tennis_user');
    setCurrentUser(null);
    setCurrentUserId(null);
    setCurrentUserLogin(null);
    setCurrentUserRole(null);
    setCurrentUserSuperAdmin(false);
    setIsLoggedIn(false);
    setActiveTab('home');
  };

  const refreshUserRole = async () => {
    if (!currentUserId) return;
    try {
      const res = await axios.get(`${API}/players/${currentUserId}`);
      if (res.data) {
        const userData = {
          id: res.data.id,
          name: res.data.name,
          login: res.data.login,
          role: res.data.role,
          is_super_admin: res.data.is_super_admin || false
        };
        localStorage.setItem('tennis_user', JSON.stringify(userData));
        setCurrentUserRole(res.data.role);
        setCurrentUserSuperAdmin(res.data.is_super_admin || false);
        setTimeout(() => {
          window.location.reload();
        }, 300);
      }
    } catch (err) {
      console.error('Ошибка обновления роли:', err);
    }
  };

  const isAdmin = currentUserRole === 'admin';

  const addPlayer = async () => {
    if (!newPlayerName.trim()) return;
    await axios.post(`${API}/players`, { name: newPlayerName });
    setNewPlayerName('');
    loadPlayers();
    loadRanking();
  };

  const deletePlayer = async (id) => {
    if (!window.confirm('Удалить игрока?')) return;
    await axios.delete(`${API}/players/${id}`);
    loadPlayers();
    loadRanking();
  };

  const createTournament = async () => {
    if (!newTournament.name || !newTournament.date) return;
    await axios.post(`${API}/tournaments`, {
      name: newTournament.name,
      date: newTournament.date,
      description: newTournament.description,
      photo_link: newTournament.photoLink,
      is_double: newTournament.isDouble ? 1 : 0,
      entry_fee: parseInt(newTournament.entryFee) || 0
    });
    setNewTournament({ name: '', date: '', description: '', photoLink: '', isDouble: false, entryFee: '' });
    loadTournaments();
  };

  const loadTournamentDetails = async (id) => {
    const res = await axios.get(`${API}/tournaments/${id}`);
    setSelectedTournament(res.data);
    setBracketRefresh(prev => prev + 1);
  };

  const addMatch = async (player1Id, player2Id) => {
    if (!selectedTournament) return;
    await axios.post(`${API}/matches`, {
      tournament_id: selectedTournament.id,
      player1_id: player1Id,
      player2_id: player2Id
    });
    await loadTournamentDetails(selectedTournament.id);
  };

  const finishMatch = async (matchId, score1, score2) => {
    const match = selectedTournament.matches.find(m => m.id === matchId);
    const winner = score1 > score2 ? match.player1_id : match.player2_id;
    await axios.put(`${API}/matches/${matchId}`, { score1, score2, winner_id: winner });
    await loadTournamentDetails(selectedTournament.id);
    loadRanking();
    setBracketRefresh(prev => prev + 1);
  };

  const updateTournament = async (id, data) => {
    await axios.put(`${API}/tournaments/${id}`, data);
    loadTournaments();
    if (selectedTournament && selectedTournament.id === id) {
      loadTournamentDetails(id);
    }
  };

  // ===== СТИЛИ =====
  const styles = {
    container: {
      maxWidth: isDesktop ? 1200 : '100%',
      margin: '0 auto',
      padding: isDesktop ? '20px' : '12px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      background: '#f4f6f8',
      minHeight: '100vh'
    },
    header: {
      display: 'flex',
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: 'center',
      justifyContent: isDesktop ? 'space-between' : 'center',
      padding: isDesktop ? '20px 30px' : '16px 20px',
      background: 'white',
      borderRadius: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      marginBottom: isDesktop ? '24px' : '16px',
      gap: isDesktop ? '0' : '10px'
    },
    logo: {
      fontSize: isDesktop ? '22px' : '18px',
      fontWeight: '700',
      color: '#1a1a2e',
      letterSpacing: '-0.5px',
      textAlign: 'center'
    },
    logoAccent: {
      color: '#e94560'
    },
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      flexWrap: 'wrap',
      justifyContent: 'center'
    },
    userInfo: {
      display: 'flex',
      alignItems: 'center',
      gap: isDesktop ? '15px' : '12px',
      fontSize: isDesktop ? '14px' : '13px',
      color: '#4a4a6a',
      flexWrap: 'wrap',
      justifyContent: 'center'
    },
    logoutBtn: {
      background: 'none',
      border: '1px solid #ddd',
      padding: isDesktop ? '6px 16px' : '4px 14px',
      borderRadius: '20px',
      cursor: 'pointer',
      fontSize: isDesktop ? '13px' : '12px',
      color: '#555'
    },
    modeToggleBtn: {
      background: '#f0f0f5',
      border: '1px solid #ddd',
      padding: isDesktop ? '6px 16px' : '4px 14px',
      borderRadius: '20px',
      cursor: 'pointer',
      fontSize: isDesktop ? '13px' : '12px',
      color: '#555',
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    },
    tabs: {
      display: 'flex',
      gap: isDesktop ? '6px' : '4px',
      background: 'white',
      padding: isDesktop ? '6px' : '4px',
      borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      marginBottom: isDesktop ? '24px' : '16px',
      flexWrap: 'wrap',
      justifyContent: 'center'
    },
    tab: {
      padding: isDesktop ? '10px 22px' : '8px 12px',
      cursor: 'pointer',
      background: 'transparent',
      border: 'none',
      borderRadius: '10px',
      fontSize: isDesktop ? '15px' : '13px',
      fontWeight: '500',
      color: '#4a4a6a',
      whiteSpace: 'nowrap'
    },
    activeTab: {
      background: '#1a1a2e',
      color: 'white'
    },
    card: {
      background: 'white',
      padding: isDesktop ? '24px' : '16px',
      borderRadius: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      marginBottom: isDesktop ? '24px' : '16px'
    },
    cardTitle: {
      fontSize: isDesktop ? '18px' : '16px',
      fontWeight: '600',
      color: '#1a1a2e',
      marginBottom: isDesktop ? '20px' : '16px',
      borderBottom: '2px solid #f0f0f5',
      paddingBottom: isDesktop ? '12px' : '10px'
    },
    input: {
      padding: isDesktop ? '10px 14px' : '8px 12px',
      marginRight: isDesktop ? '10px' : '6px',
      border: '1px solid #e0e0e6',
      borderRadius: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      background: '#fafafa',
      marginBottom: isDesktop ? '10px' : '8px',
      width: isDesktop ? 'auto' : '100%',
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
    dangerButton: {
      padding: isDesktop ? '4px 12px' : '4px 10px',
      background: '#e94560',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '12px' : '11px'
    },
    editButton: {
      padding: isDesktop ? '4px 12px' : '4px 10px',
      background: '#3498db',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '12px' : '11px'
    },
    smallButton: {
      padding: isDesktop ? '4px 12px' : '4px 10px',
      background: '#3498db',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '11px' : '10px',
      whiteSpace: 'nowrap'
    },
    playerList: {
      display: 'grid',
      gridTemplateColumns: isDesktop ? 'repeat(auto-fill, minmax(220px, 1fr))' : '1fr',
      gap: isDesktop ? '10px' : '8px',
      marginTop: '10px'
    },
    playerItem: {
      background: '#f8f9fc',
      padding: isDesktop ? '10px 14px' : '8px 12px',
      borderRadius: '8px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: isDesktop ? '14px' : '13px',
      flexWrap: 'wrap',
      gap: '4px'
    },
    tournamentItem: {
      background: '#f8f9fc',
      padding: isDesktop ? '12px 16px' : '10px 12px',
      borderRadius: '8px',
      marginBottom: isDesktop ? '8px' : '6px',
      cursor: 'pointer',
      borderLeft: '4px solid #1a1a2e'
    },
    rankingItem: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: isDesktop ? '10px 0' : '8px 0',
      borderBottom: '1px solid #f0f0f5',
      fontSize: isDesktop ? '14px' : '13px'
    },
    ratingFormula: {
      background: '#f0f4ff',
      padding: isDesktop ? '16px 20px' : '12px 16px',
      borderRadius: '12px',
      marginBottom: isDesktop ? '20px' : '16px',
      border: '1px solid #d6e4ff'
    },
    rankingTable: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: isDesktop ? '14px' : '12px'
    },
    th: {
      padding: isDesktop ? '10px 12px' : '6px 8px',
      textAlign: 'left',
      borderBottom: '2px solid #e0e0e6',
      color: '#4a4a6a',
      fontWeight: '600',
      fontSize: isDesktop ? '13px' : '11px'
    },
    td: {
      padding: isDesktop ? '10px 12px' : '6px 8px',
      borderBottom: '1px solid #f0f0f5',
      color: '#1a1a2e'
    },
    trEven: {
      background: '#fafafa'
    },
    trOdd: {
      background: 'white'
    },
    rankBadge: {
      display: 'inline-block',
      width: isDesktop ? '28px' : '24px',
      height: isDesktop ? '28px' : '24px',
      lineHeight: isDesktop ? '28px' : '24px',
      textAlign: 'center',
      borderRadius: '50%',
      background: '#f0f0f5',
      fontSize: isDesktop ? '13px' : '12px',
      fontWeight: 'bold',
      color: '#4a4a6a'
    },
    gold: {
      background: '#ffd700',
      color: '#856404'
    },
    silver: {
      background: '#c0c0c0',
      color: '#4a4a6a'
    },
    bronze: {
      background: '#cd7f32',
      color: 'white'
    }
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} onRegister={handleRegister} />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.logo}>
          Теннисный клуб <span style={styles.logoAccent}>"Марсель"</span>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.userInfo}>
            <span>{currentUser}</span>
            <button style={styles.logoutBtn} onClick={handleLogout}>Выйти</button>
          </div>
          <button style={styles.modeToggleBtn} onClick={toggleMode}>
            {mode === 'mobile' ? '💻 ПК-версия' : '📱 Мобильная'}
          </button>
        </div>
      </div>

      <div style={styles.tabs}>
        <button style={{ ...styles.tab, ...(activeTab === 'home' ? styles.activeTab : {}) }} onClick={() => setActiveTab('home')}>
          Главная
        </button>
        {isAdmin && (
          <button style={{ ...styles.tab, ...(activeTab === 'players' ? styles.activeTab : {}) }} onClick={() => setActiveTab('players')}>
            Игроки
          </button>
        )}
        <button style={{ ...styles.tab, ...(activeTab === 'tournaments' ? styles.activeTab : {}) }} onClick={() => setActiveTab('tournaments')}>
          Турниры
        </button>
        <button style={{ ...styles.tab, ...(activeTab === 'ranking' ? styles.activeTab : {}) }} onClick={() => setActiveTab('ranking')}>
          Рейтинг
        </button>
        <button style={{ ...styles.tab, ...(activeTab === 'profile' ? styles.activeTab : {}) }} onClick={() => setActiveTab('profile')}>
          Профиль
        </button>
      </div>

      {activeTab === 'home' && (
        <Home currentUser={currentUser} currentUserId={currentUserId} tournaments={tournaments} players={players} ranking={ranking} />
      )}

      {activeTab === 'players' && isAdmin && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Список игроков</h3>
          <div style={{ marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <input style={styles.input} placeholder="Имя игрока" value={newPlayerName} onChange={(e) => setNewPlayerName(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && addPlayer()} />
            <button style={styles.button} onClick={addPlayer}>Добавить</button>
          </div>
          <div style={styles.playerList}>
            {players.map(p => {
              const isCurrentUserSuperAdmin = currentUserSuperAdmin;
              const isTargetSuperAdmin = p.is_super_admin === 1;
              const isTargetAdmin = p.role === 'admin';
              const canManage = isCurrentUserSuperAdmin && !isTargetSuperAdmin && p.id !== currentUserId;
              
              return (
                <div key={p.id} style={styles.playerItem}>
                  <span>
                    {p.name}
                    {p.role === 'admin' && <span style={{ marginLeft: 8, fontSize: 12, color: '#e94560' }}>👑 Админ</span>}
                    {p.is_super_admin === 1 && <span style={{ marginLeft: 8, fontSize: 12, color: '#ffc107' }}>⭐ Супер-админ</span>}
                  </span>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {canManage && (
                      <button 
                        style={{ ...styles.smallButton, background: isTargetAdmin ? '#e94560' : '#3498db' }}
                        onClick={() => {
                          const newRole = isTargetAdmin ? 'user' : 'admin';
                          const action = isTargetAdmin ? 'снять' : 'назначить';
                          if (window.confirm(`Вы действительно хотите ${action} админа с игрока "${p.name}"?`)) {
                            axios.put(`${API}/players/${p.id}/role`, { role: newRole, adminId: currentUserId })
                              .then(() => {
                                loadPlayers();
                                if (p.id === currentUserId) {
                                  refreshUserRole();
                                }
                              })
                              .catch(err => alert(err.response?.data?.error || 'Ошибка изменения роли'));
                          }
                        }}
                      >
                        {isTargetAdmin ? 'Снять админа' : 'Назначить админа'}
                      </button>
                    )}
                    <button style={styles.dangerButton} onClick={() => deletePlayer(p.id)}>✕</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'tournaments' && (
        <div>
          {isAdmin ? (
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Создать турнир</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <input style={styles.input} placeholder="Название" value={newTournament.name} onChange={(e) => setNewTournament({ ...newTournament, name: e.target.value })} />
                <input style={styles.input} type="date" value={newTournament.date} onChange={(e) => setNewTournament({ ...newTournament, date: e.target.value })} />
                <input style={styles.input} placeholder="Описание" value={newTournament.description} onChange={(e) => setNewTournament({ ...newTournament, description: e.target.value })} />
                <input style={styles.input} placeholder="Ссылка на фотоотчёт" value={newTournament.photoLink} onChange={(e) => setNewTournament({ ...newTournament, photoLink: e.target.value })} />
                <input style={styles.input} placeholder="Взнос за участие (руб)" type="number" value={newTournament.entryFee} onChange={(e) => setNewTournament({ ...newTournament, entryFee: e.target.value })} />
                <label style={{ fontSize: isDesktop ? '14px' : '13px', color: '#4a4a6a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input type="checkbox" checked={newTournament.isDouble || false} onChange={(e) => setNewTournament({ ...newTournament, isDouble: e.target.checked })} />
                  Парный турнир
                </label>
              </div>
              <button style={{ ...styles.button, width: 'auto' }} onClick={createTournament}>Создать</button>
            </div>
          ) : (
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Все турниры</h3>
              <p style={{ color: '#95a5a6', fontSize: 14 }}>Просмотр турниров доступен всем</p>
            </div>
          )}

          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Все турниры</h3>
            {tournaments.map(t => (
              <div key={t.id} style={styles.tournamentItem} onClick={() => loadTournamentDetails(t.id)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '6px' }}>
                  <div style={{ fontSize: isDesktop ? '14px' : '13px' }}>
                    <strong>{t.name}</strong> — {t.date} {t.description && `(${t.description})`}
                    {t.photo_link && <span style={{ marginLeft: 10, fontSize: 12, color: '#3498db' }}>📸</span>}
                    {t.is_double === 1 && <span style={{ marginLeft: 10, fontSize: 12, color: '#e94560' }}>🎾 Парный</span>}
                    {t.entry_fee > 0 && <span style={{ marginLeft: 10, fontSize: 12, color: '#2e7d32' }}>💰 {t.entry_fee} руб</span>}
                  </div>
                  {isAdmin && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button style={styles.editButton} onClick={(e) => { e.stopPropagation(); setEditingTournament(t); setIsEditModalOpen(true); }}>✏️</button>
                      <button style={styles.dangerButton} onClick={(e) => { e.stopPropagation(); if (window.confirm(`Удалить турнир "${t.name}"?`)) { axios.delete(`${API}/tournaments/${t.id}`).then(() => { loadTournaments(); if (selectedTournament && selectedTournament.id === t.id) setSelectedTournament(null); }).catch(err => alert('Ошибка удаления')); } }}>🗑️</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {selectedTournament && (
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>{selectedTournament.name}</h3>
              <p>Дата: {selectedTournament.date}</p>
              {selectedTournament.description && <p>{selectedTournament.description}</p>}
              {selectedTournament.entry_fee > 0 && <p style={{ color: '#2e7d32', fontWeight: 'bold' }}>💰 Взнос: {selectedTournament.entry_fee} руб</p>}
              {selectedTournament.photo_link && <p><a href={selectedTournament.photo_link} target="_blank" rel="noopener noreferrer" style={{ color: '#3498db' }}>📸 Смотреть фотоотчёт</a></p>}

              <div style={{ marginTop: 20 }}>
                <h4 style={{ marginBottom: 10 }}>🏆 Турнирная сетка</h4>
                <Bracket tournamentId={selectedTournament.id} isAdmin={isAdmin} onUpdate={() => loadTournamentDetails(selectedTournament.id)} refreshTrigger={bracketRefresh} />
              </div>

              <h4 style={{ marginTop: 20, marginBottom: 10 }}>Матчи</h4>
              {selectedTournament.matches && selectedTournament.matches.length === 0 && <p style={{ color: '#888' }}>Матчей пока нет</p>}
              {selectedTournament.matches && selectedTournament.matches.map(m => (
                <div key={m.id} style={{ ...styles.playerItem, marginBottom: 8 }}>
                  <span style={{ fontSize: isDesktop ? '14px' : '12px' }}>
                    {m.player1_name} vs {m.player2_name} {m.status === 'completed' ? ` → Победил: ${m.winner_name} (${m.score1}:${m.score2})` : ' (ожидает)'}
                  </span>
                  {m.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap', marginTop: '4px' }}>
                      <input type="number" style={{ width: isDesktop ? '40px' : '36px', padding: '4px' }} placeholder="сч1" />
                      <input type="number" style={{ width: isDesktop ? '40px' : '36px', padding: '4px' }} placeholder="сч2" />
                      <button style={{ ...styles.button, padding: '4px 12px', fontSize: '12px', width: 'auto' }} onClick={(e) => { const inputs = e.target.parentElement.querySelectorAll('input'); finishMatch(m.id, parseInt(inputs[0].value), parseInt(inputs[1].value)); }}>Завершить</button>
                    </div>
                  )}
                </div>
              ))}

              <h4 style={{ marginTop: 20, marginBottom: 10 }}>Добавить матч</h4>
              <select onChange={(e) => { const [p1, p2] = e.target.value.split(','); if (p1 && p2) addMatch(parseInt(p1), parseInt(p2)); e.target.value = ''; }} style={{ ...styles.input, width: '100%' }} defaultValue="">
                <option value="">Выберите пару</option>
                {players.map(p1 => players.filter(p2 => p2.id > p1.id).map(p2 => (<option key={`${p1.id}-${p2.id}`} value={`${p1.id},${p2.id}`}>{p1.name} vs {p2.name}</option>)))}
              </select>
            </div>
          )}
        </div>
      )}

      {activeTab === 'ranking' && (
        <div>
          <div style={styles.ratingFormula}>
            <h4 style={{ marginBottom: 8, color: '#1a1a2e', fontSize: isDesktop ? '16px' : '15px' }}>📊 Как считается рейтинг?</h4>
            <p style={{ fontSize: isDesktop ? '14px' : '13px', color: '#4a4a6a', marginBottom: 4 }}>
              <strong>Формула:</strong> Рейтинг = (Победы × 2) + (Участия × 1) + (Победы в турнирах × 3)
            </p>
            <p style={{ fontSize: isDesktop ? '13px' : '12px', color: '#888' }}>
              Где победы — количество выигранных матчей, участия — общее количество матчей,
              победы в турнирах — количество турниров, где игрок стал победителем.
            </p>
          </div>

          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Таблица рейтинга</h3>
            {ranking.length === 0 ? (
              <p style={{ color: '#888' }}>Нет данных для рейтинга</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={styles.rankingTable}>
                  <thead>
                    <tr>
                      <th style={styles.th}>№</th>
                      <th style={styles.th}>Игрок</th>
                      <th style={styles.th}>Место</th>
                      <th style={styles.th}>Рейтинг</th>
                      <th style={styles.th}>Победы</th>
                      <th style={styles.th}>Матчи</th>
                      <th style={styles.th}>Винрейт</th>
                      <th style={styles.th}>🏆 Турниров</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.map((p, idx) => (
                      <tr key={p.id} style={idx % 2 === 0 ? styles.trEven : styles.trOdd}>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.rankBadge,
                            ...(idx === 0 ? styles.gold : {}),
                            ...(idx === 1 ? styles.silver : {}),
                            ...(idx === 2 ? styles.bronze : {})
                          }}>
                            {idx + 1}
                          </span>
                        </td>
                        <td style={styles.td}>{p.name}</td>
                        <td style={styles.td}>{p.location}</td>
                        <td style={{ ...styles.td, fontWeight: 'bold', color: '#1a1a2e', fontSize: isDesktop ? '16px' : '15px' }}>{p.rating}</td>
                        <td style={styles.td}>{p.wins}</td>
                        <td style={styles.td}>{p.total_matches}</td>
                        <td style={styles.td}>
                          <span style={{
                            color: p.win_rate >= 70 ? '#2e7d32' : (p.win_rate >= 40 ? '#f39c12' : '#e94560')
                          }}>
                            {p.win_rate}%
                          </span>
                        </td>
                        <td style={styles.td}>
                          {p.tournament_wins > 0 ? `🏆 ${p.tournament_wins}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'profile' && <Profile userId={currentUserId} onUpdate={() => {}} />}

      <EditTournamentModal tournament={editingTournament} isOpen={isEditModalOpen} onClose={() => { setIsEditModalOpen(false); setEditingTournament(null); }} onSave={updateTournament} />
    </div>
  );
}

function App() {
  return (
    <DisplayModeProvider>
      <AppContent />
    </DisplayModeProvider>
  );
}

export default App;
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Bracket from './Bracket';
import MatchHistory from './MatchHistory';
import { useDisplayMode } from './DisplayModeContext';

const API = 'http://localhost:5001/api';

function Home({ currentUser, currentUserId, tournaments, players }) {
  const { mode } = useDisplayMode();
  const isDesktop = mode === 'desktop';

  const [upcomingTournaments, setUpcomingTournaments] = useState([]);
  const [pastTournament, setPastTournament] = useState(null);
  const [calendarTournaments, setCalendarTournaments] = useState([]);
  const [registrations, setRegistrations] = useState({});
  const [isRegistered, setIsRegistered] = useState({});
  const [loading, setLoading] = useState({});
  const [message, setMessage] = useState({});
  const [showBracket, setShowBracket] = useState({});
  const [showPastBracket, setShowPastBracket] = useState(false);
  const [bracketRefresh, setBracketRefresh] = useState(0);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (tournaments.length > 0) {
      const sorted = [...tournaments].sort((a, b) => a.date.localeCompare(b.date));
      
      const upcoming = sorted.filter(t => t.date >= today).slice(0, 2);
      setUpcomingTournaments(upcoming);
      
      const past = [...sorted].reverse().find(t => t.date < today);
      setPastTournament(past || null);
      
      const month = today.substring(0, 7);
      const calendar = sorted.filter(t => t.date.startsWith(month));
      setCalendarTournaments(calendar);
      
      upcoming.forEach(t => {
        loadRegistrations(t.id);
        if (currentUserId) {
          checkRegistration(t.id);
        }
        if (t.id === upcoming[0]?.id) {
          setShowBracket(prev => ({ ...prev, [t.id]: true }));
        }
      });
    }
  }, [tournaments, currentUserId]);

  const loadRegistrations = async (tournamentId) => {
    try {
      const res = await axios.get(`${API}/tournaments/${tournamentId}/registrations`);
      setRegistrations(prev => ({ ...prev, [tournamentId]: res.data }));
    } catch (err) {
      console.error('Ошибка загрузки регистраций', err);
    }
  };

  const checkRegistration = async (tournamentId) => {
    if (!currentUserId) return;
    try {
      const res = await axios.get(`${API}/tournaments/${tournamentId}/registered/${currentUserId}`);
      setIsRegistered(prev => ({ ...prev, [tournamentId]: res.data.registered }));
    } catch (err) {
      console.error('Ошибка проверки регистрации', err);
    }
  };

  const handleRegister = async (tournamentId, partnerId = null) => {
    if (!currentUserId) {
      setMessage(prev => ({ ...prev, [tournamentId]: 'Войдите в систему, чтобы зарегистрироваться' }));
      return;
    }
    
    setLoading(prev => ({ ...prev, [tournamentId]: true }));
    setMessage(prev => ({ ...prev, [tournamentId]: '' }));
    
    try {
      await axios.post(`${API}/tournaments/${tournamentId}/register`, {
        player_id: currentUserId,
        partner_id: partnerId === 0 ? null : partnerId
      });
      setMessage(prev => ({ ...prev, [tournamentId]: 'Вы успешно зарегистрировались!' }));
      
      const checkRes = await axios.get(`${API}/tournaments/${tournamentId}/registered/${currentUserId}`);
      setIsRegistered(prev => ({ ...prev, [tournamentId]: checkRes.data.registered }));
      
      const regRes = await axios.get(`${API}/tournaments/${tournamentId}/registrations`);
      setRegistrations(prev => ({ ...prev, [tournamentId]: regRes.data }));
      setBracketRefresh(prev => prev + 1);
      
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(prev => ({ ...prev, [tournamentId]: err.response.data.error }));
      } else {
        setMessage(prev => ({ ...prev, [tournamentId]: 'Ошибка регистрации' }));
      }
    }
    setLoading(prev => ({ ...prev, [tournamentId]: false }));
  };

  const handleUnregister = async (tournamentId) => {
    if (!currentUserId) return;
    
    setLoading(prev => ({ ...prev, [tournamentId]: true }));
    setMessage(prev => ({ ...prev, [tournamentId]: '' }));
    
    try {
      await axios.delete(`${API}/tournaments/${tournamentId}/register`, {
        data: { player_id: currentUserId }
      });
      setMessage(prev => ({ ...prev, [tournamentId]: 'Вы отменили регистрацию' }));
      
      const checkRes = await axios.get(`${API}/tournaments/${tournamentId}/registered/${currentUserId}`);
      setIsRegistered(prev => ({ ...prev, [tournamentId]: checkRes.data.registered }));
      
      const regRes = await axios.get(`${API}/tournaments/${tournamentId}/registrations`);
      setRegistrations(prev => ({ ...prev, [tournamentId]: regRes.data }));
      setBracketRefresh(prev => prev + 1);
      
    } catch (err) {
      setMessage(prev => ({ ...prev, [tournamentId]: 'Ошибка отмены регистрации' }));
    }
    setLoading(prev => ({ ...prev, [tournamentId]: false }));
  };

  const toggleBracket = (tournamentId) => {
    setShowBracket(prev => ({ ...prev, [tournamentId]: !prev[tournamentId] }));
  };

  const togglePastBracket = () => {
    setShowPastBracket(!showPastBracket);
  };

  // ===== СТИЛИ =====
  const styles = {
    container: {
      maxWidth: 1200,
      margin: '0 auto'
    },
    welcome: {
      fontSize: isDesktop ? '24px' : '20px',
      color: '#1a1a2e',
      marginBottom: 4
    },
    subtitle: {
      color: '#7f8c8d',
      marginBottom: isDesktop ? '24px' : '16px',
      fontSize: isDesktop ? '14px' : '13px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: isDesktop ? '2fr 1fr' : '1fr',
      gap: isDesktop ? '20px' : '16px',
      marginTop: isDesktop ? '20px' : '16px'
    },
    gridRight: {
      display: 'flex',
      flexDirection: 'column',
      gap: isDesktop ? '20px' : '16px'
    },
    card: {
      background: 'white',
      padding: isDesktop ? '24px' : '16px',
      borderRadius: '16px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
      border: '1px solid #f0f0f5',
      marginBottom: isDesktop ? '20px' : '16px'
    },
    cardSmall: {
      background: 'white',
      padding: isDesktop ? '16px' : '14px',
      borderRadius: '16px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
      border: '1px solid #f0f0f5'
    },
    cardTitle: {
      fontSize: isDesktop ? '17px' : '16px',
      fontWeight: '600',
      color: '#1a1a2e',
      marginBottom: isDesktop ? '15px' : '12px',
      borderBottom: '2px solid #f0f0f5',
      paddingBottom: isDesktop ? '10px' : '8px'
    },
    cardTitleSmall: {
      fontSize: isDesktop ? '15px' : '14px',
      fontWeight: '600',
      color: '#1a1a2e',
      marginBottom: isDesktop ? '10px' : '8px',
      borderBottom: '2px solid #f0f0f5',
      paddingBottom: isDesktop ? '8px' : '6px'
    },
    tournamentItem: {
      padding: isDesktop ? '16px 0' : '12px 0',
      borderBottom: '1px solid #f0f0f5'
    },
    tournamentItemLast: {
      padding: isDesktop ? '16px 0 0 0' : '12px 0 0 0'
    },
    tournamentName: {
      fontSize: isDesktop ? '20px' : '18px',
      fontWeight: '700',
      color: '#1a1a2e',
      marginBottom: 4
    },
    tournamentDate: {
      fontSize: isDesktop ? '14px' : '13px',
      color: '#7f8c8d',
      marginBottom: 4
    },
    tournamentDesc: {
      fontSize: isDesktop ? '14px' : '13px',
      color: '#4a4a6a',
      marginBottom: 6
    },
    tournamentFee: {
      fontSize: isDesktop ? '14px' : '13px',
      color: '#2e7d32',
      fontWeight: '600',
      marginBottom: 6
    },
    emptyState: {
      color: '#95a5a6',
      fontSize: isDesktop ? '14px' : '13px',
      textAlign: 'center',
      padding: isDesktop ? '20px 0' : '16px 0'
    },
    calendarItem: {
      padding: isDesktop ? '8px 0' : '6px 0',
      borderBottom: '1px solid #f5f5fa',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: isDesktop ? '14px' : '13px'
    },
    calendarDate: {
      fontSize: isDesktop ? '13px' : '12px',
      color: '#7f8c8d',
      background: '#f0f0f5',
      padding: isDesktop ? '2px 12px' : '2px 10px',
      borderRadius: '12px',
      flexShrink: 0,
      marginLeft: isDesktop ? '12px' : '10px'
    },
    calendarName: {
      color: '#1a1a2e',
      flex: 1
    },
    badge: {
      display: 'inline-block',
      padding: isDesktop ? '2px 12px' : '2px 10px',
      borderRadius: '12px',
      fontSize: isDesktop ? '12px' : '11px',
      fontWeight: '500',
      marginTop: 4
    },
    badgeUpcoming: {
      background: '#e8f5e9',
      color: '#2e7d32'
    },
    badgePast: {
      background: '#f5f5f5',
      color: '#888'
    },
    button: {
      padding: isDesktop ? '8px 20px' : '6px 16px',
      background: '#1a1a2e',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      marginTop: isDesktop ? '8px' : '6px'
    },
    buttonDanger: {
      padding: isDesktop ? '8px 20px' : '6px 16px',
      background: '#e94560',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      marginTop: isDesktop ? '8px' : '6px'
    },
    buttonDisabled: {
      padding: isDesktop ? '8px 20px' : '6px 16px',
      background: '#ccc',
      color: '#888',
      border: 'none',
      borderRadius: '8px',
      fontSize: isDesktop ? '14px' : '13px',
      fontWeight: '500',
      marginTop: isDesktop ? '8px' : '6px',
      cursor: 'not-allowed'
    },
    buttonBracket: {
      padding: isDesktop ? '6px 16px' : '4px 12px',
      background: 'transparent',
      color: '#3498db',
      border: '1px solid #3498db',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '13px' : '12px',
      fontWeight: '500',
      marginTop: isDesktop ? '8px' : '6px',
      marginRight: isDesktop ? '8px' : '6px'
    },
    buttonBracketPast: {
      padding: isDesktop ? '6px 16px' : '4px 12px',
      background: 'transparent',
      color: '#e94560',
      border: '1px solid #e94560',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: isDesktop ? '13px' : '12px',
      fontWeight: '500',
      marginTop: isDesktop ? '8px' : '6px'
    },
    participantsList: {
      marginTop: isDesktop ? '12px' : '10px',
      maxHeight: 150,
      overflowY: 'auto'
    },
    participantItem: {
      padding: isDesktop ? '4px 0' : '4px 0',
      borderBottom: '1px solid #f5f5fa',
      display: 'flex',
      alignItems: 'center',
      gap: isDesktop ? '8px' : '6px',
      fontSize: isDesktop ? '14px' : '13px'
    },
    participantAvatar: {
      width: isDesktop ? '24px' : '20px',
      height: isDesktop ? '24px' : '20px',
      borderRadius: '50%',
      background: '#f0f0f5',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: isDesktop ? '11px' : '10px',
      color: '#888',
      overflow: 'hidden',
      flexShrink: 0
    },
    participantAvatarImg: {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    },
    participantName: {
      color: '#1a1a2e'
    },
    participantCount: {
      fontSize: isDesktop ? '13px' : '12px',
      color: '#7f8c8d',
      marginTop: 4
    },
    message: {
      padding: isDesktop ? '8px 12px' : '6px 10px',
      borderRadius: '8px',
      fontSize: isDesktop ? '13px' : '12px',
      marginTop: isDesktop ? '8px' : '6px'
    },
    messageSuccess: {
      background: '#e8f5e9',
      color: '#2e7d32'
    },
    messageError: {
      background: '#fee',
      color: '#e94560'
    },
    photoLink: {
      color: '#3498db',
      fontSize: isDesktop ? '14px' : '13px',
      textDecoration: 'none',
      display: 'inline-block',
      marginTop: 4
    },
    actions: {
      display: 'flex',
      gap: isDesktop ? '10px' : '6px',
      alignItems: 'center',
      flexWrap: 'wrap',
      marginTop: isDesktop ? '8px' : '6px'
    },
    select: {
      padding: isDesktop ? '8px 12px' : '6px 10px',
      borderRadius: '8px',
      border: '1px solid #ddd',
      fontSize: isDesktop ? '14px' : '13px',
      background: 'white',
      maxWidth: isDesktop ? '200px' : '160px'
    },
    bracketContainer: {
      marginTop: isDesktop ? '12px' : '10px',
      padding: isDesktop ? '12px' : '10px',
      background: '#f8f9fc',
      borderRadius: '12px',
      border: '1px solid #e8e8ed',
      overflowX: 'auto'
    },
    pastBracketContainer: {
      marginTop: isDesktop ? '12px' : '10px',
      padding: isDesktop ? '16px' : '12px',
      background: '#f8f9fc',
      borderRadius: '12px',
      border: '2px solid #e94560',
      overflowX: 'auto'
    },
    pastWinner: {
      marginTop: isDesktop ? '12px' : '10px',
      padding: isDesktop ? '12px 16px' : '10px 14px',
      background: '#fff3cd',
      borderRadius: '8px',
      border: '1px solid #ffc107',
      textAlign: 'center',
      fontSize: isDesktop ? '16px' : '14px',
      fontWeight: 'bold',
      color: '#856404'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.welcome}>
        Привет, {currentUser || 'гость'}!
      </div>
      <p style={styles.subtitle}>
        Добро пожаловать в Теннисный клуб "Марсель"
      </p>

      <div style={styles.grid}>
        <div>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Ближайшие турниры</h3>
            {upcomingTournaments.length === 0 ? (
              <div style={styles.emptyState}>Нет запланированных турниров</div>
            ) : (
              upcomingTournaments.map((tournament, index) => {
                const registrationsList = registrations[tournament.id] || [];
                const isRegisteredUser = isRegistered[tournament.id] || false;
                const isLoading = loading[tournament.id] || false;
                const msg = message[tournament.id] || '';
                const showBracketForTournament = showBracket[tournament.id] || false;

                return (
                  <div 
                    key={tournament.id} 
                    style={index === upcomingTournaments.length - 1 ? styles.tournamentItemLast : styles.tournamentItem}
                  >
                    <div style={styles.tournamentName}>
                      {tournament.name}
                      {tournament.is_double === 1 && (
                        <span style={{ fontSize: isDesktop ? '14px' : '13px', color: '#e94560', marginLeft: 8 }}>Парный</span>
                      )}
                    </div>
                    <div style={styles.tournamentDate}>Дата: {tournament.date}</div>
                    {tournament.description && (
                      <div style={styles.tournamentDesc}>{tournament.description}</div>
                    )}
                    {tournament.entry_fee > 0 && (
                      <div style={styles.tournamentFee}>💰 Взнос: {tournament.entry_fee} руб</div>
                    )}
                    <span style={{ ...styles.badge, ...styles.badgeUpcoming }}>Скоро</span>
                    {tournament.photo_link && (
                      <div>
                        <a href={tournament.photo_link} target="_blank" rel="noopener noreferrer" style={styles.photoLink}>
                          Смотреть фотоотчёт
                        </a>
                      </div>
                    )}

                    <div style={{ marginTop: isDesktop ? '8px' : '6px' }}>
                      <button 
                        style={styles.buttonBracket}
                        onClick={() => toggleBracket(tournament.id)}
                      >
                        {showBracketForTournament ? 'Скрыть сетку' : 'Показать сетку'}
                      </button>
                    </div>

                    {showBracketForTournament && (
                      <div style={styles.bracketContainer}>
                        <Bracket 
                          tournamentId={tournament.id} 
                          isAdmin={false}
                          onUpdate={() => {}}
                          refreshTrigger={bracketRefresh}
                        />
                      </div>
                    )}

                    <div style={styles.actions}>
                      {currentUserId ? (
                        isRegisteredUser ? (
                          <button style={styles.buttonDanger} onClick={() => handleUnregister(tournament.id)} disabled={isLoading}>
                            {isLoading ? 'Обработка...' : 'Отменить регистрацию'}
                          </button>
                        ) : (
                          <>
                            {tournament.is_double === 1 ? (
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <select 
                                  style={styles.select}
                                  onChange={(e) => {
                                    const partnerId = e.target.value ? parseInt(e.target.value) : null;
                                    handleRegister(tournament.id, partnerId);
                                    e.target.value = '';
                                  }}
                                  defaultValue=""
                                >
                                  <option value="">Выберите партнёра</option>
                                  {players
                                    .filter(p => p.id !== currentUserId)
                                    .map(p => (
                                      <option key={p.id} value={p.id}>{p.name}</option>
                                    ))
                                  }
                                  <option value="0">Нет пары (ищу партнёра)</option>
                                </select>
                                <button style={styles.button} onClick={() => handleRegister(tournament.id, null)} disabled={isLoading}>
                                  {isLoading ? 'Обработка...' : 'Без партнёра'}
                                </button>
                              </div>
                            ) : (
                              <button style={styles.button} onClick={() => handleRegister(tournament.id)} disabled={isLoading}>
                                {isLoading ? 'Обработка...' : 'Зарегистрироваться'}
                              </button>
                            )}
                          </>
                        )
                      ) : (
                        <button style={styles.buttonDisabled}>
                          Войдите, чтобы зарегистрироваться
                        </button>
                      )}
                    </div>

                    {msg && (
                      <div style={{ ...styles.message, ...(msg.includes('успешно') || msg.includes('отменили') ? styles.messageSuccess : styles.messageError) }}>
                        {msg}
                      </div>
                    )}

                    <div style={styles.participantsList}>
                      <div style={styles.participantCount}>
                        Участников: {registrationsList.length}
                      </div>
                      {registrationsList.length === 0 ? (
                        <div style={{ color: '#95a5a6', fontSize: isDesktop ? '13px' : '12px', padding: '4px 0' }}>
                          Пока никто не зарегистрировался
                        </div>
                      ) : (
                        registrationsList.map(p => (
                          <div key={p.id} style={styles.participantItem}>
                            <div style={styles.participantAvatar}>
                              {p.player_photo ? (
                                <img src={p.player_photo} alt={p.player_name} style={styles.participantAvatarImg} />
                              ) : (
                                '👤'
                              )}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={styles.participantName}>
                                {p.player_name}
                                {p.partner_name && <span style={{ color: '#888', fontSize: isDesktop ? '12px' : '11px', marginLeft: 4 }}>+ {p.partner_name}</span>}
                                {!p.partner_name && tournament.is_double === 1 && (
                                  <span style={{ color: '#f39c12', fontSize: isDesktop ? '12px' : '11px', marginLeft: 4 }}>🔍 ищу пару</span>
                                )}
                                {p.paid === 1 && (
                                  <span style={{ color: '#2e7d32', fontSize: isDesktop ? '12px' : '11px', marginLeft: 4 }}>✅</span>
                                )}
                              </span>
                              <div style={{ fontSize: isDesktop ? '11px' : '10px', color: '#999', marginTop: 1 }}>
                                {p.player_location && <span>{p.player_location}</span>}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {currentUserId && (
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>📊 Мои матчи</h3>
              <MatchHistory userId={currentUserId} />
            </div>
          )}
        </div>

        <div style={styles.gridRight}>
          <div style={styles.cardSmall}>
            <h3 style={styles.cardTitleSmall}>Прошедший турнир</h3>
            {pastTournament ? (
              <div>
                <div style={{ fontWeight: '500', fontSize: isDesktop ? '15px' : '14px', color: '#1a1a2e' }}>
                  {pastTournament.name}
                </div>
                <div style={{ fontSize: isDesktop ? '13px' : '12px', color: '#7f8c8d' }}>
                  {pastTournament.date}
                </div>
                {pastTournament.entry_fee > 0 && (
                  <div style={{ fontSize: isDesktop ? '12px' : '11px', color: '#2e7d32' }}>
                    Взнос: {pastTournament.entry_fee} руб
                  </div>
                )}
                {pastTournament.photo_link && (
                  <a href={pastTournament.photo_link} target="_blank" rel="noopener noreferrer" style={styles.photoLink}>
                    Фотоотчёт
                  </a>
                )}
                
                <div style={{ marginTop: isDesktop ? '8px' : '6px' }}>
                  <button 
                    style={styles.buttonBracketPast}
                    onClick={togglePastBracket}
                  >
                    {showPastBracket ? 'Скрыть результаты' : 'Показать результаты'}
                  </button>
                </div>

                {showPastBracket && (
                  <div style={styles.pastBracketContainer}>
                    <Bracket 
                      tournamentId={pastTournament.id} 
                      isAdmin={false}
                      onUpdate={() => {}}
                      refreshTrigger={bracketRefresh}
                    />
                    
                    <div style={styles.pastWinner}>
                      🏆 Победитель турнира: 
                      {pastTournament.matches && pastTournament.matches.length > 0 ? (
                        <span style={{ marginLeft: 6 }}>
                          {pastTournament.matches
                            .filter(m => m.status === 'completed')
                            .sort((a, b) => b.id - a.id)[0]?.winner_name || 'Не определён'}
                        </span>
                      ) : (
                        'Не определён'
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={styles.emptyState}>Нет завершённых турниров</div>
            )}
          </div>

          <div style={styles.cardSmall}>
            <h3 style={styles.cardTitleSmall}>Календарь событий</h3>
            {calendarTournaments.length === 0 ? (
              <div style={styles.emptyState}>Нет турниров в этом месяце</div>
            ) : (
              calendarTournaments.map(t => (
                <div key={t.id} style={styles.calendarItem}>
                  <span style={styles.calendarName}>{t.name}</span>
                  <span style={styles.calendarDate}>{t.date}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
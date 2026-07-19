import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useDisplayMode } from './DisplayModeContext';

const API = 'http://localhost:5001/api';

function Bracket({ tournamentId, isAdmin, onUpdate, refreshTrigger }) {
  const { mode } = useDisplayMode();
  const isDesktop = mode === 'desktop';

  const [bracket, setBracket] = useState(null);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [tournamentId, refreshTrigger]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bracketRes, playersRes] = await Promise.all([
        axios.get(`${API}/tournaments/${tournamentId}/bracket`),
        axios.get(`${API}/tournaments/${tournamentId}/registered-players`)
      ]);
      setBracket(bracketRes.data);
      setPlayers(playersRes.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки сетки');
    }
    setLoading(false);
  };

  const handlePlayerChange = (matchId, slot, playerId) => {
    setEditData(prev => ({
      ...prev,
      [matchId]: {
        ...prev[matchId],
        [slot]: playerId === '' ? null : parseInt(playerId)
      }
    }));
  };

  const handleSaveChanges = async () => {
    if (!bracket) return;
    setSaving(true);
    
    const newBracket = JSON.parse(JSON.stringify(bracket));
    
    newBracket.rounds.forEach(round => {
      round.forEach(match => {
        if (editData[match.id]) {
          const changes = editData[match.id];
          if (changes.player1 !== undefined) {
            const player = players.find(p => p.player_id === changes.player1);
            if (player) {
              match.player1 = { 
                id: player.player_id, 
                name: player.name,
                level: player.level,
                location: null
              };
            } else {
              match.player1 = null;
            }
          }
          if (changes.player2 !== undefined) {
            const player = players.find(p => p.player_id === changes.player2);
            if (player) {
              match.player2 = { 
                id: player.player_id, 
                name: player.name,
                level: player.level,
                location: null
              };
            } else {
              match.player2 = null;
            }
          }
        }
      });
    });
    
    try {
      await axios.put(`${API}/tournaments/${tournamentId}/bracket`, {
        bracket_data: newBracket
      });
      setEditData({});
      setEditing(false);
      if (onUpdate) onUpdate();
      loadData();
    } catch (err) {
      alert('Ошибка сохранения сетки');
    }
    setSaving(false);
  };

  const getPlayerOptions = (currentPlayerId) => {
    const options = [
      { value: '', label: '— (пусто)' }
    ];
    players.forEach(p => {
      options.push({ value: p.player_id, label: p.name });
    });
    return options;
  };

  if (loading) return <div style={{ textAlign: 'center', padding: isDesktop ? '20px' : '16px', color: '#888', fontSize: isDesktop ? '14px' : '13px' }}>Загрузка сетки...</div>;
  if (error) return <div style={{ textAlign: 'center', padding: isDesktop ? '20px' : '16px', color: '#e94560', fontSize: isDesktop ? '14px' : '13px' }}>{error}</div>;
  if (!bracket || !bracket.rounds || bracket.rounds.length === 0) {
    return <div style={{ textAlign: 'center', padding: isDesktop ? '20px' : '16px', color: '#888', fontSize: isDesktop ? '14px' : '13px' }}>
      {bracket?.message || 'Недостаточно участников для построения сетки'}
    </div>;
  }

  const styles = {
    container: {
      overflowX: 'auto',
      padding: isDesktop ? '10px 0' : '6px 0'
    },
    bracket: {
      display: 'flex',
      gap: isDesktop ? '30px' : '16px',
      justifyContent: 'center',
      minWidth: 'fit-content'
    },
    round: {
      display: 'flex',
      flexDirection: 'column',
      gap: isDesktop ? '16px' : '10px',
      minWidth: isDesktop ? '170px' : '110px'
    },
    roundTitle: {
      fontSize: isDesktop ? '13px' : '11px',
      fontWeight: '600',
      color: '#4a4a6a',
      textAlign: 'center',
      marginBottom: isDesktop ? '6px' : '4px'
    },
    match: {
      background: 'white',
      border: '1px solid #e0e0e6',
      borderRadius: '6px',
      padding: isDesktop ? '8px 10px' : '6px 8px',
      minWidth: isDesktop ? '160px' : '100px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
    },
    matchAdmin: {
      background: '#f8faff',
      border: '2px solid #3498db',
      borderRadius: '6px',
      padding: isDesktop ? '8px 10px' : '6px 8px',
      minWidth: isDesktop ? '160px' : '100px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
    },
    player: {
      padding: isDesktop ? '3px 0' : '2px 0',
      fontSize: isDesktop ? '13px' : '11px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    playerName: {
      color: '#1a1a2e'
    },
    playerWinner: {
      color: '#1a1a2e',
      fontWeight: 'bold'
    },
    score: {
      color: '#7f8c8d',
      fontSize: isDesktop ? '12px' : '10px',
      marginLeft: isDesktop ? '6px' : '4px'
    },
    vs: {
      color: '#b0b0b8',
      fontSize: isDesktop ? '11px' : '9px',
      textAlign: 'center',
      padding: isDesktop ? '1px 0' : '1px 0'
    },
    empty: {
      color: '#b0b0b8',
      fontStyle: 'italic'
    },
    winnerBadge: {
      background: '#e8f5e9',
      color: '#2e7d32',
      fontSize: isDesktop ? '10px' : '9px',
      padding: isDesktop ? '2px 8px' : '2px 6px',
      borderRadius: '10px',
      marginLeft: isDesktop ? '6px' : '4px'
    },
    editButton: {
      padding: isDesktop ? '6px 16px' : '4px 12px',
      background: '#3498db',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '12px' : '11px',
      marginBottom: isDesktop ? '10px' : '8px'
    },
    saveButton: {
      padding: isDesktop ? '6px 16px' : '4px 12px',
      background: '#2e7d32',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '12px' : '11px',
      marginRight: isDesktop ? '8px' : '6px'
    },
    cancelButton: {
      padding: isDesktop ? '6px 16px' : '4px 12px',
      background: '#e94560',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: isDesktop ? '12px' : '11px'
    },
    select: {
      padding: isDesktop ? '4px 6px' : '2px 4px',
      borderRadius: '4px',
      border: '1px solid #ddd',
      fontSize: isDesktop ? '12px' : '10px',
      maxWidth: isDesktop ? '140px' : '90px',
      background: 'white'
    },
    actions: {
      marginTop: isDesktop ? '12px' : '8px',
      display: 'flex',
      gap: isDesktop ? '8px' : '6px',
      justifyContent: 'center',
      flexWrap: 'wrap'
    }
  };

  return (
    <div style={styles.container}>
      {isAdmin && (
        <div style={{ marginBottom: isDesktop ? '12px' : '8px', display: 'flex', gap: isDesktop ? '10px' : '6px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
          {!editing ? (
            <button style={styles.editButton} onClick={() => setEditing(true)}>
              ✏️ Редактировать сетку
            </button>
          ) : (
            <>
              <button style={styles.saveButton} onClick={handleSaveChanges} disabled={saving}>
                {saving ? 'Сохранение...' : '💾 Сохранить'}
              </button>
              <button style={styles.cancelButton} onClick={() => {
                setEditing(false);
                setEditData({});
              }}>
                Отмена
              </button>
              <span style={{ fontSize: isDesktop ? '12px' : '10px', color: '#888' }}>
                Выберите игроков из списка
              </span>
            </>
          )}
        </div>
      )}

      <div style={styles.bracket}>
        {bracket.rounds.map((round, roundIdx) => {
          let roundTitle = '';
          
          if (roundIdx === bracket.rounds.length - 2) {
            roundTitle = bracket.hasThirdPlace ? '🏆 Финал' : 'Финал';
          } else if (roundIdx === bracket.rounds.length - 1 && bracket.hasThirdPlace) {
            roundTitle = '🥉 Матч за 3-е место';
          } else {
            const matchesInRound = round.length;
            if (matchesInRound === 1) roundTitle = '1/2 финала';
            else if (matchesInRound === 2) roundTitle = '1/2 финала';
            else if (matchesInRound === 4) roundTitle = '1/4 финала';
            else if (matchesInRound === 8) roundTitle = '1/8 финала';
            else roundTitle = `${roundIdx + 1}-й раунд`;
          }
          
          return (
            <div key={roundIdx} style={styles.round}>
              <div style={styles.roundTitle}>{roundTitle}</div>
              {round.map((match, matchIdx) => {
                const isEditing = editing && match.player1 && match.player1.id && !match.player1.placeholder;
                const matchStyle = isEditing ? styles.matchAdmin : styles.match;
                const isFinal = match.isFinal || false;
                const isThirdPlace = match.isThirdPlace || false;
                
                return (
                  <div key={matchIdx} style={{
                    ...matchStyle,
                    borderColor: isFinal ? '#ffc107' : (isThirdPlace ? '#e94560' : '#e0e0e6'),
                    borderWidth: isFinal ? '2px' : '1px'
                  }}>
                    <div style={styles.player}>
                      <div>
                        {isEditing ? (
                          <select 
                            style={styles.select}
                            value={editData[match.id]?.player1 !== undefined ? editData[match.id].player1 : (match.player1?.id || '')}
                            onChange={(e) => handlePlayerChange(match.id, 'player1', e.target.value)}
                          >
                            {getPlayerOptions(match.player1?.id).map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span style={match.player1?.winner ? styles.playerWinner : styles.playerName}>
                            {match.player1?.name || <span style={styles.empty}>—</span>}
                          </span>
                        )}
                        {!isEditing && match.player1?.location && match.player1.location !== 'Не указано' && (
                          <span style={{ fontSize: isDesktop ? '10px' : '9px', color: '#bbb', marginLeft: 4 }}>
                            {match.player1.location}
                          </span>
                        )}
                      </div>
                      {match.score1 !== null && match.score1 !== undefined && (
                        <span style={styles.score}>{match.score1}</span>
                      )}
                    </div>
                    
                    <div style={styles.vs}>vs</div>
                    
                    <div style={styles.player}>
                      <div>
                        {isEditing ? (
                          <select 
                            style={styles.select}
                            value={editData[match.id]?.player2 !== undefined ? editData[match.id].player2 : (match.player2?.id || '')}
                            onChange={(e) => handlePlayerChange(match.id, 'player2', e.target.value)}
                          >
                            {getPlayerOptions(match.player2?.id).map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span style={match.player2?.winner ? styles.playerWinner : styles.playerName}>
                            {match.player2?.name || <span style={styles.empty}>—</span>}
                          </span>
                        )}
                        {!isEditing && match.player2?.location && match.player2.location !== 'Не указано' && (
                          <span style={{ fontSize: isDesktop ? '10px' : '9px', color: '#bbb', marginLeft: 4 }}>
                            {match.player2.location}
                          </span>
                        )}
                      </div>
                      {match.score2 !== null && match.score2 !== undefined && (
                        <span style={styles.score}>{match.score2}</span>
                      )}
                    </div>

                    {match.winner && (
                      <div style={{ marginTop: '4px', textAlign: 'center' }}>
                        <span style={styles.winnerBadge}>
                          {isFinal ? '🏆 ' : isThirdPlace ? '🥉 ' : ''}
                          {match.winner.name}
                        </span>
                      </div>
                    )}
                    {isFinal && !match.winner && (
                      <div style={{ marginTop: '4px', textAlign: 'center', fontSize: isDesktop ? '11px' : '10px', color: '#ffc107' }}>
                        ⏳ Финал
                      </div>
                    )}
                    {isThirdPlace && !match.winner && (
                      <div style={{ marginTop: '4px', textAlign: 'center', fontSize: isDesktop ? '11px' : '10px', color: '#e94560' }}>
                        ⏳ Матч за 3-е место
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Bracket;
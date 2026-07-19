import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useDisplayMode } from './DisplayModeContext';

const API = 'http://localhost:5001/api';

function MatchHistory({ userId }) {
  const { mode } = useDisplayMode();
  const isDesktop = mode === 'desktop';

  const [matches, setMatches] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [matchesRes, statsRes] = await Promise.all([
        axios.get(`${API}/players/${userId}/matches`),
        axios.get(`${API}/players/${userId}/stats`)
      ]);
      setMatches(matchesRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Ошибка загрузки истории матчей:', err);
    }
    setLoading(false);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: isDesktop ? '20px' : '16px', color: '#888', fontSize: isDesktop ? '14px' : '13px' }}>Загрузка...</div>;
  }

  const displayedMatches = showAll ? matches : matches.slice(0, 5);

  const styles = {
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: isDesktop ? 'repeat(4, 1fr)' : 'repeat(2, 1fr)',
      gap: isDesktop ? '12px' : '8px',
      marginBottom: isDesktop ? '16px' : '12px'
    },
    statItem: {
      background: '#f8f9fc',
      padding: isDesktop ? '12px' : '8px',
      borderRadius: '8px',
      textAlign: 'center'
    },
    statNumber: {
      fontSize: isDesktop ? '22px' : '18px',
      fontWeight: '700',
      color: '#1a1a2e'
    },
    statLabel: {
      fontSize: isDesktop ? '12px' : '10px',
      color: '#7f8c8d',
      marginTop: '2px'
    },
    matchItem: {
      display: 'flex',
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: isDesktop ? 'center' : 'flex-start',
      justifyContent: isDesktop ? 'space-between' : 'flex-start',
      padding: isDesktop ? '10px 0' : '8px 0',
      borderBottom: '1px solid #f0f0f5',
      gap: isDesktop ? '0' : '4px'
    },
    matchInfo: {
      display: 'flex',
      alignItems: 'center',
      gap: isDesktop ? '12px' : '8px',
      flexWrap: 'wrap'
    },
    matchResult: {
      display: 'flex',
      alignItems: 'center',
      gap: isDesktop ? '8px' : '6px'
    },
    winBadge: {
      background: '#e8f5e9',
      color: '#2e7d32',
      padding: isDesktop ? '2px 10px' : '2px 8px',
      borderRadius: '12px',
      fontSize: isDesktop ? '12px' : '11px',
      fontWeight: '500'
    },
    lossBadge: {
      background: '#fee',
      color: '#e94560',
      padding: isDesktop ? '2px 10px' : '2px 8px',
      borderRadius: '12px',
      fontSize: isDesktop ? '12px' : '11px',
      fontWeight: '500'
    },
    matchScore: {
      fontWeight: '600',
      color: '#1a1a2e',
      fontSize: isDesktop ? '14px' : '13px'
    },
    matchTournament: {
      fontSize: isDesktop ? '12px' : '11px',
      color: '#7f8c8d'
    },
    emptyState: {
      textAlign: 'center',
      padding: isDesktop ? '30px 20px' : '20px 16px',
      color: '#95a5a6'
    },
    showMoreBtn: {
      background: 'none',
      border: 'none',
      color: '#3498db',
      cursor: 'pointer',
      fontSize: isDesktop ? '14px' : '13px',
      padding: isDesktop ? '8px 0' : '6px 0',
      width: '100%',
      textDecoration: 'underline'
    }
  };

  if (!stats || stats.total_matches === 0) {
    return (
      <div style={styles.emptyState}>
        <p style={{ fontSize: isDesktop ? '16px' : '14px', marginBottom: '4px' }}>🎾</p>
        <p>У вас пока нет сыгранных матчей</p>
        <p style={{ fontSize: isDesktop ? '13px' : '12px', color: '#b0b0b8', marginTop: '4px' }}>
          Примите участие в турнире, чтобы заполнить историю
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={styles.statsGrid}>
        <div style={styles.statItem}>
          <div style={styles.statNumber}>{stats.total_matches}</div>
          <div style={styles.statLabel}>Всего матчей</div>
        </div>
        <div style={styles.statItem}>
          <div style={styles.statNumber}>{stats.wins}</div>
          <div style={styles.statLabel}>🏆 Победы</div>
        </div>
        <div style={styles.statItem}>
          <div style={styles.statNumber}>{stats.losses}</div>
          <div style={styles.statLabel}>Поражения</div>
        </div>
        <div style={styles.statItem}>
          <div style={styles.statNumber}>{stats.win_rate}%</div>
          <div style={styles.statLabel}>Винрейт</div>
        </div>
      </div>

      {displayedMatches.map(match => (
        <div key={match.id} style={styles.matchItem}>
          <div style={styles.matchInfo}>
            <span style={styles.matchResult}>
              <span style={match.result === 'win' ? styles.winBadge : styles.lossBadge}>
                {match.result === 'win' ? '✅' : '❌'}
              </span>
              <span style={styles.matchScore}>
                {match.myScore} : {match.opponentScore}
              </span>
            </span>
            <span style={{ fontWeight: '500', fontSize: isDesktop ? '14px' : '13px' }}>
              <strong>{match.opponent}</strong>
            </span>
          </div>
          <div style={{ textAlign: isDesktop ? 'right' : 'left' }}>
            <div style={styles.matchTournament}>{match.tournament_name}</div>
            <div style={{ fontSize: isDesktop ? '11px' : '10px', color: '#bbb' }}>
              {match.tournament_date ? new Date(match.tournament_date).toLocaleDateString('ru-RU') : ''}
            </div>
          </div>
        </div>
      ))}

      {matches.length > 5 && (
        <button style={styles.showMoreBtn} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Скрыть' : `Показать все (${matches.length})`}
        </button>
      )}
    </div>
  );
}

export default MatchHistory;
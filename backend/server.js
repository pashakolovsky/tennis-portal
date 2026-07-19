const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ========== ФУНКЦИИ ДЛЯ СЕТКИ ==========

// Функция построения дерева сетки
function buildBracketTree(slots, rounds) {
  const matches = [];
  let currentRound = 1;
  let matchCounter = 0;
  
  // Первый раунд
  let currentMatches = slots.map((slot, index) => {
    matchCounter++;
    return {
      id: `m_${matchCounter}`,
      round: currentRound,
      player1: slot.player ? { 
        id: slot.player.player_id, 
        name: slot.player.name,
        level: slot.player.level,
        location: slot.player.location
      } : null,
      player2: null,
      score1: null,
      score2: null,
      winner: null,
      status: 'pending'
    };
  });
  
  // Соединяем пары
  for (let i = 0; i < currentMatches.length; i += 2) {
    if (i + 1 < currentMatches.length) {
      currentMatches[i].player2 = currentMatches[i + 1].player1;
      currentMatches[i + 1].player1 = null;
    }
  }
  
  currentMatches = currentMatches.filter(m => m.player1 || m.player2);
  matches.push(currentMatches);
  
  // Строим следующие раунды
  let roundNum = currentRound;
  while (currentMatches.length > 2) {
    const nextMatches = [];
    for (let i = 0; i < currentMatches.length; i += 2) {
      matchCounter++;
      const nextMatch = {
        id: `m_${matchCounter}`,
        round: roundNum + 1,
        player1: currentMatches[i] ? { 
          id: `winner_${currentMatches[i].id}`, 
          name: `Победитель матча ${i+1}`,
          placeholder: true 
        } : null,
        player2: (i + 1 < currentMatches.length && currentMatches[i+1]) ? { 
          id: `winner_${currentMatches[i+1].id}`, 
          name: `Победитель матча ${i+2}`,
          placeholder: true 
        } : null,
        score1: null,
        score2: null,
        winner: null,
        status: 'pending'
      };
      nextMatches.push(nextMatch);
    }
    roundNum++;
    currentMatches = nextMatches;
    matches.push(currentMatches);
  }
  
  // ПОЛУФИНАЛЫ (2 матча) — это currentMatches
  const semifinalMatches = currentMatches;
  
  // ФИНАЛ
  matchCounter++;
  const finalMatch = {
    id: `m_${matchCounter}`,
    round: roundNum + 1,
    player1: semifinalMatches[0] ? { 
      id: `winner_${semifinalMatches[0].id}`, 
      name: `Ожидание победителя`,
      placeholder: true 
    } : null,
    player2: semifinalMatches[1] ? { 
      id: `winner_${semifinalMatches[1].id}`, 
      name: `Ожидание победителя`,
      placeholder: true 
    } : null,
    score1: null,
    score2: null,
    winner: null,
    status: 'pending',
    isFinal: true
  };
  matches.push([finalMatch]);
  
  // МАТЧ ЗА 3-Е МЕСТО
  matchCounter++;
  const thirdPlaceMatch = {
    id: `m_${matchCounter}`,
    round: roundNum + 1,
    player1: semifinalMatches[0] ? { 
      id: `loser_${semifinalMatches[0].id}`, 
      name: `Ожидание проигравшего`,
      placeholder: true 
    } : null,
    player2: semifinalMatches[1] ? { 
      id: `loser_${semifinalMatches[1].id}`, 
      name: `Ожидание проигравшего`,
      placeholder: true 
    } : null,
    score1: null,
    score2: null,
    winner: null,
    status: 'pending',
    isThirdPlace: true
  };
  matches.push([thirdPlaceMatch]);
  
  return {
    rounds: matches,
    totalRounds: roundNum + 1,
    currentRound: 1,
    hasThirdPlace: true
  };
}

// Функция генерации сетки
function generateBracket(tournamentId, callback) {
  db.all(
    `SELECT 
      tr.player_id,
      p.name,
      p.level,
      p.location
     FROM tournament_registrations tr
     JOIN players p ON tr.player_id = p.id
     WHERE tr.tournament_id = ?
     ORDER BY 
       CASE 
         WHEN p.level = '5.5-7.0' THEN 1
         WHEN p.level = '5.0' THEN 2
         WHEN p.level = '4.5' THEN 3
         WHEN p.level = '4.0' THEN 4
         WHEN p.level = '3.5' THEN 5
         WHEN p.level = '3.0' THEN 6
         WHEN p.level = '2.5' THEN 7
         WHEN p.level = '2.0' THEN 8
         WHEN p.level = '1.0-1.5' THEN 9
         ELSE 10
       END`,
    [tournamentId],
    (err, players) => {
      if (err) return callback(err);
      
      const count = players.length;
      if (count < 2) {
        return callback(null, { rounds: [], message: 'Недостаточно участников' });
      }
      
      let rounds = Math.ceil(Math.log2(count));
      let totalSlots = Math.pow(2, rounds);
      
      const sorted = [...players];
      const slots = [];
      for (let i = 0; i < totalSlots; i++) {
        slots.push({ player: null, player_id: null });
      }
      
      const half = totalSlots / 2;
      for (let i = 0; i < sorted.length; i++) {
        if (i % 2 === 0) {
          slots[Math.floor(i / 2)].player = sorted[i];
          slots[Math.floor(i / 2)].player_id = sorted[i].player_id;
        } else {
          slots[totalSlots - 1 - Math.floor(i / 2)].player = sorted[i];
          slots[totalSlots - 1 - Math.floor(i / 2)].player_id = sorted[i].player_id;
        }
      }
      
      const bracket = buildBracketTree(slots, rounds);
      
      const bracketJson = JSON.stringify(bracket);
      db.run(
        'UPDATE tournaments SET bracket_data = ? WHERE id = ?',
        [bracketJson, tournamentId],
        (err) => {
          if (err) return callback(err);
          callback(null, bracket);
        }
      );
    }
  );
}

// ========== API: ИГРОКИ ==========

// Получить всех игроков
app.get('/api/players', (req, res) => {
  db.all('SELECT id, name, login, phone, location, photo, level, role, is_super_admin, created_at FROM players ORDER BY name', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Получить игрока по ID
app.get('/api/players/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT id, name, login, phone, location, photo, level, role, is_super_admin, created_at FROM players WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(row);
  });
});

// Получить игрока по логину
app.get('/api/players/login/:login', (req, res) => {
  const { login } = req.params;
  db.get('SELECT * FROM players WHERE login = ?', [login], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json(row);
  });
});

// Проверить, существует ли логин
app.get('/api/players/check-login/:login', (req, res) => {
  const { login } = req.params;
  db.get('SELECT id FROM players WHERE login = ?', [login], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ exists: !!row });
  });
});

// Регистрация нового игрока
app.post('/api/players/register', (req, res) => {
  const { name, login, password, phone, location } = req.body;
  if (!name || !login || !password) {
    return res.status(400).json({ error: 'Имя, логин и пароль обязательны' });
  }
  
  db.get('SELECT id FROM players WHERE login = ?', [login], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) return res.status(400).json({ error: 'Логин уже занят' });
    
    db.get('SELECT COUNT(*) as count FROM players', (err, countRow) => {
      if (err) return res.status(500).json({ error: err.message });
      
      let role = 'user';
      let isSuperAdmin = 0;
      
      if (login.toLowerCase() === 'kolovskiy') {
        role = 'admin';
        isSuperAdmin = 1;
      } else if (countRow.count === 0) {
        role = 'admin';
        isSuperAdmin = 1;
      }
      
      db.run(
        'INSERT INTO players (name, login, password, phone, location, role, is_super_admin) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, login, password, phone || null, location || null, role, isSuperAdmin],
        function(err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ 
            id: this.lastID, 
            name, 
            login, 
            phone,
            location,
            role,
            is_super_admin: isSuperAdmin,
            message: 'Регистрация успешна' 
          });
        }
      );
    });
  });
});

// Вход
app.post('/api/players/login', (req, res) => {
  const { login, password } = req.body;
  if (!login || !password) {
    return res.status(400).json({ error: 'Логин и пароль обязательны' });
  }
  
  db.get('SELECT * FROM players WHERE login = ?', [login], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(401).json({ error: 'Неверный логин или пароль' });
    
    if (row.password !== password) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    
    if (login.toLowerCase() === 'kolovskiy' && row.is_super_admin !== 1) {
      db.run('UPDATE players SET role = "admin", is_super_admin = 1 WHERE id = ?', [row.id]);
      row.role = 'admin';
      row.is_super_admin = 1;
    }
    
    const { password: _, ...user } = row;
    res.json({ ...user, message: 'Вход выполнен успешно' });
  });
});

// Назначить/снять админа (только для супер-админа)
app.put('/api/players/:id/role', (req, res) => {
  const { id } = req.params;
  const { role, adminId } = req.body;
  
  console.log('=== НАЗНАЧЕНИЕ АДМИНА ===');
  console.log('Цель ID:', id, 'Новая роль:', role, 'Админ ID:', adminId);
  
  db.get('SELECT is_super_admin FROM players WHERE id = ?', [adminId], (err, admin) => {
    if (err) {
      console.error('Ошибка проверки админа:', err);
      return res.status(500).json({ error: err.message });
    }
    if (!admin || admin.is_super_admin !== 1) {
      console.log('Ошибка: пользователь не супер-админ');
      return res.status(403).json({ error: 'Только супер-админ может назначать админов' });
    }
    
    db.get('SELECT is_super_admin FROM players WHERE id = ?', [id], (err, target) => {
      if (err) return res.status(500).json({ error: err.message });
      if (target && target.is_super_admin === 1) {
        return res.status(403).json({ error: 'Нельзя изменить роль супер-админа' });
      }
      
      db.run('UPDATE players SET role = ? WHERE id = ?', [role, id], function(err) {
        if (err) {
          console.error('Ошибка обновления роли:', err);
          return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Пользователь не найден' });
        }
        console.log('Роль успешно изменена на:', role);
        res.json({ success: true, role });
      });
    });
  });
});

// Проверить, является ли пользователь админом
app.get('/api/players/is-admin/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT role, is_super_admin FROM players WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ isAdmin: row.role === 'admin', isSuperAdmin: row.is_super_admin === 1 });
  });
});

// ========== API: ПРОФИЛЬ ==========

// Получить профиль пользователя по ID
app.get('/api/players/profile/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT id, name, login, phone, location, photo, level, role, created_at FROM players WHERE id = ?', [id], (err, player) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!player) return res.status(404).json({ error: 'Пользователь не найден' });
    
    db.get(
      `SELECT 
        COUNT(CASE WHEN m.winner_id = ? THEN 1 END) as wins,
        COUNT(m.id) as total_matches,
        ROUND(100.0 * COUNT(CASE WHEN m.winner_id = ? THEN 1 END) / NULLIF(COUNT(m.id), 0), 1) as win_rate
      FROM matches m
      WHERE (m.player1_id = ? OR m.player2_id = ?) AND m.status = 'completed'`,
      [id, id, id, id],
      (err, stats) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({
          ...player,
          stats: stats || { wins: 0, total_matches: 0, win_rate: 0 }
        });
      }
    );
  });
});

// Обновить телефон
app.put('/api/players/phone/:id', (req, res) => {
  const { id } = req.params;
  const { phone } = req.body;
  
  db.run('UPDATE players SET phone = ? WHERE id = ?', [phone || null, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ success: true, phone });
  });
});

// Обновить фото
app.put('/api/players/photo/:id', (req, res) => {
  const { id } = req.params;
  const { photo } = req.body;
  
  db.run('UPDATE players SET photo = ? WHERE id = ?', [photo || null, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ success: true, photo });
  });
});

// Обновить место жительства
app.put('/api/players/location/:id', (req, res) => {
  const { id } = req.params;
  const { location } = req.body;
  
  db.run('UPDATE players SET location = ? WHERE id = ?', [location || null, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ success: true, location });
  });
});

// Обновить уровень
app.put('/api/players/level/:id', (req, res) => {
  const { id } = req.params;
  const { level } = req.body;
  
  db.run('UPDATE players SET level = ? WHERE id = ?', [level || null, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({ success: true, level });
  });
});

// Сменить пароль
app.put('/api/players/password/:id', (req, res) => {
  const { id } = req.params;
  const { oldPassword, newPassword } = req.body;
  
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'Старый и новый пароль обязательны' });
  }
  
  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'Новый пароль должен быть не менее 4 символов' });
  }
  
  db.get('SELECT password FROM players WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Пользователь не найден' });
    
    if (row.password !== oldPassword) {
      return res.status(401).json({ error: 'Неверный старый пароль' });
    }
    
    db.run('UPDATE players SET password = ? WHERE id = ?', [newPassword, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: 'Пароль успешно изменён' });
    });
  });
});

// ========== АДМИН-ФУНКЦИИ ==========

// Добавить игрока (админ)
app.post('/api/players', (req, res) => {
  const { name, photo, phone, location, level, role } = req.body;
  if (!name) return res.status(400).json({ error: 'Имя обязательно' });
  
  db.run(
    'INSERT INTO players (name, photo, phone, location, level, role) VALUES (?, ?, ?, ?, ?, ?)',
    [name, photo || null, phone || null, location || null, level || null, role || 'user'],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, photo, phone, location, level, role });
    }
  );
});

// Удалить игрока (админ)
app.delete('/api/players/:id', (req, res) => {
  db.run('DELETE FROM players WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: true });
  });
});

// ========== API: ТУРНИРЫ ==========

// Получить все турниры
app.get('/api/tournaments', (req, res) => {
  db.all('SELECT * FROM tournaments ORDER BY date DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Создать турнир (админ)
app.post('/api/tournaments', (req, res) => {
  const { name, date, description, photo_link, is_double, entry_fee } = req.body;
  if (!name || !date) return res.status(400).json({ error: 'Название и дата обязательны' });
  
  db.run(
    'INSERT INTO tournaments (name, date, description, photo_link, is_double, entry_fee) VALUES (?, ?, ?, ?, ?, ?)',
    [name, date, description || null, photo_link || null, is_double || 0, entry_fee || 0],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, date, description, photo_link, is_double: is_double || 0, entry_fee: entry_fee || 0 });
    }
  );
});

// Обновить турнир (админ)
app.put('/api/tournaments/:id', (req, res) => {
  const { id } = req.params;
  const { name, date, description, photo_link, is_double, entry_fee } = req.body;
  
  if (!name || !date) {
    return res.status(400).json({ error: 'Название и дата обязательны' });
  }
  
  db.run(
    `UPDATE tournaments 
     SET name = ?, date = ?, description = ?, photo_link = ?, is_double = ?, entry_fee = ?
     WHERE id = ?`,
    [name, date, description || null, photo_link || null, is_double || 0, entry_fee || 0, id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Турнир не найден' });
      res.json({ 
        success: true, 
        message: 'Турнир обновлён',
        tournament: { id, name, date, description, photo_link, is_double, entry_fee }
      });
    }
  );
});

// Удалить турнир (админ)
app.delete('/api/tournaments/:id', (req, res) => {
  const { id } = req.params;
  
  db.serialize(() => {
    db.run('DELETE FROM tournament_registrations WHERE tournament_id = ?', [id]);
    db.run('DELETE FROM matches WHERE tournament_id = ?', [id]);
    db.run('DELETE FROM tournaments WHERE id = ?', [id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Турнир не найден' });
      res.json({ success: true, message: 'Турнир удалён' });
    });
  });
});

// Получить турнир с матчами
app.get('/api/tournaments/:id', (req, res) => {
  db.get('SELECT * FROM tournaments WHERE id = ?', [req.params.id], (err, tournament) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!tournament) return res.status(404).json({ error: 'Турнир не найден' });
    
    db.all(
      `SELECT m.*, 
        p1.name as player1_name, p2.name as player2_name,
        w.name as winner_name
      FROM matches m
      LEFT JOIN players p1 ON m.player1_id = p1.id
      LEFT JOIN players p2 ON m.player2_id = p2.id
      LEFT JOIN players w ON m.winner_id = w.id
      WHERE m.tournament_id = ?
      ORDER BY m.created_at`,
      [req.params.id],
      (err, matches) => {
        if (err) return res.status(500).json({ error: err.message });
        tournament.matches = matches || [];
        res.json(tournament);
      }
    );
  });
});

// ========== API: МАТЧИ ==========

// Добавить матч (админ)
app.post('/api/matches', (req, res) => {
  const { tournament_id, player1_id, player2_id } = req.body;
  if (!tournament_id || !player1_id || !player2_id) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }
  
  db.run(
    'INSERT INTO matches (tournament_id, player1_id, player2_id) VALUES (?, ?, ?)',
    [tournament_id, player1_id, player2_id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, tournament_id, player1_id, player2_id });
    }
  );
});

// Обновить результат матча (админ)
app.put('/api/matches/:id', (req, res) => {
  const { id } = req.params;
  const { score1, score2, winner_id } = req.body;
  
  db.run(
    `UPDATE matches 
     SET score1 = ?, score2 = ?, winner_id = ?, status = 'completed'
     WHERE id = ?`,
    [score1, score2, winner_id, id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: true });
    }
  );
});

// ========== API: РЕГИСТРАЦИЯ НА ТУРНИРЫ ==========

// Получить всех участников турнира (с партнёрами, уровнем и местом жительства)
app.get('/api/tournaments/:id/registrations', (req, res) => {
  const { id } = req.params;
  
  db.all(
    `SELECT 
      tr.id,
      tr.player_id,
      tr.partner_id,
      tr.paid,
      tr.registered_at,
      p.name as player_name,
      p.level as player_level,
      p.location as player_location,
      p.photo as player_photo,
      p2.name as partner_name,
      p2.level as partner_level,
      p2.location as partner_location
     FROM tournament_registrations tr
     LEFT JOIN players p ON tr.player_id = p.id
     LEFT JOIN players p2 ON tr.partner_id = p2.id
     WHERE tr.tournament_id = ?`,
    [id],
    (err, rows) => {
      if (err) {
        console.error('Ошибка SQL:', err);
        return res.status(500).json({ error: err.message });
      }
      
      const result = rows.map(row => ({
        id: row.id,
        player_id: row.player_id,
        player_name: row.player_name || 'Игрок',
        player_level: row.player_level || null,
        player_location: row.player_location || null,
        player_photo: row.player_photo || null,
        partner_id: row.partner_id,
        partner_name: row.partner_name || null,
        partner_level: row.partner_level || null,
        partner_location: row.partner_location || null,
        paid: row.paid || 0,
        registered_at: row.registered_at
      }));
      
      res.json(result);
    }
  );
});

// Зарегистрироваться на турнир
app.post('/api/tournaments/:id/register', (req, res) => {
  const { id } = req.params;
  const { player_id, partner_id, paid } = req.body;
  
  if (!player_id) {
    return res.status(400).json({ error: 'ID игрока обязателен' });
  }
  
  db.run(
    'INSERT INTO tournament_registrations (tournament_id, player_id, partner_id, paid) VALUES (?, ?, ?, ?)',
    [id, player_id, partner_id || null, paid || 0],
    function(err) {
      if (err) {
        console.error('ОШИБКА SQL:', err.message);
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Вы уже зарегистрированы на этот турнир' });
        }
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true, message: 'Вы успешно зарегистрировались!' });
    }
  );
});

// Отменить регистрацию
app.delete('/api/tournaments/:id/register', (req, res) => {
  const { id } = req.params;
  const { player_id } = req.body;
  
  db.run(
    'DELETE FROM tournament_registrations WHERE tournament_id = ? AND player_id = ?',
    [id, player_id],
    function(err) {
      if (err) {
        console.error('Ошибка SQL:', err);
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Регистрация не найдена' });
      }
      res.json({ success: true, message: 'Вы отменили регистрацию' });
    }
  );
});

// Проверить, зарегистрирован ли пользователь
app.get('/api/tournaments/:id/registered/:player_id', (req, res) => {
  const { id, player_id } = req.params;
  
  db.get(
    'SELECT id FROM tournament_registrations WHERE tournament_id = ? AND player_id = ?',
    [id, player_id],
    (err, row) => {
      if (err) {
        console.error('Ошибка SQL:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ registered: !!row });
    }
  );
});

// ========== API: ТУРНИРНАЯ СЕТКА ==========

// Получить сетку турнира
app.get('/api/tournaments/:id/bracket', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT bracket_data FROM tournaments WHERE id = ?', [id], (err, tournament) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!tournament) return res.status(404).json({ error: 'Турнир не найден' });
    
    if (tournament.bracket_data) {
      try {
        const bracket = JSON.parse(tournament.bracket_data);
        return res.json(bracket);
      } catch (e) {
        return res.status(500).json({ error: 'Ошибка парсинга сетки' });
      }
    }
    
    generateBracket(id, (err, bracket) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(bracket);
    });
  });
});

// Получить всех зарегистрированных игроков для турнира (для выбора в сетке)
app.get('/api/tournaments/:id/registered-players', (req, res) => {
  const { id } = req.params;
  
  db.all(
    `SELECT 
      tr.player_id,
      p.name,
      p.level
     FROM tournament_registrations tr
     JOIN players p ON tr.player_id = p.id
     WHERE tr.tournament_id = ?
     ORDER BY p.name`,
    [id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Обновить сетку (для ручного редактирования админом)
app.put('/api/tournaments/:id/bracket', (req, res) => {
  const { id } = req.params;
  const { bracket_data } = req.body;
  
  if (!bracket_data) {
    return res.status(400).json({ error: 'Данные сетки обязательны' });
  }
  
  db.run(
    'UPDATE tournaments SET bracket_data = ? WHERE id = ?',
    [JSON.stringify(bracket_data), id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Турнир не найден' });
      res.json({ success: true, message: 'Сетка обновлена' });
    }
  );
});

// ========== API: ИСТОРИЯ МАТЧЕЙ ИГРОКА ==========

// Получить историю матчей игрока
app.get('/api/players/:id/matches', (req, res) => {
  const { id } = req.params;
  
  db.all(
    `SELECT 
      m.id,
      m.tournament_id,
      m.score1,
      m.score2,
      m.winner_id,
      m.status,
      m.created_at,
      t.name as tournament_name,
      t.date as tournament_date,
      p1.name as player1_name,
      p2.name as player2_name,
      w.name as winner_name
     FROM matches m
     LEFT JOIN tournaments t ON m.tournament_id = t.id
     LEFT JOIN players p1 ON m.player1_id = p1.id
     LEFT JOIN players p2 ON m.player2_id = p2.id
     LEFT JOIN players w ON m.winner_id = w.id
     WHERE (m.player1_id = ? OR m.player2_id = ?) AND m.status = 'completed'
     ORDER BY m.created_at DESC`,
    [id, id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const result = rows.map(row => {
        const isWinner = row.winner_id === parseInt(id);
        const opponent = row.player1_id === parseInt(id) ? row.player2_name : row.player1_name;
        const myScore = row.player1_id === parseInt(id) ? row.score1 : row.score2;
        const opponentScore = row.player1_id === parseInt(id) ? row.score2 : row.score1;
        
        return {
          id: row.id,
          tournament_id: row.tournament_id,
          tournament_name: row.tournament_name || 'Неизвестный турнир',
          tournament_date: row.tournament_date || row.created_at,
          opponent: opponent || 'Неизвестный',
          myScore: myScore,
          opponentScore: opponentScore,
          result: isWinner ? 'win' : 'loss',
          winner_name: row.winner_name,
          created_at: row.created_at
        };
      });
      
      res.json(result);
    }
  );
});

// Получить статистику игрока
app.get('/api/players/:id/stats', (req, res) => {
  const { id } = req.params;
  
  db.get(
    `SELECT 
      COUNT(m.id) as total_matches,
      COUNT(CASE WHEN m.winner_id = ? THEN 1 END) as wins,
      COUNT(CASE WHEN m.winner_id != ? AND m.winner_id IS NOT NULL THEN 1 END) as losses,
      ROUND(100.0 * COUNT(CASE WHEN m.winner_id = ? THEN 1 END) / NULLIF(COUNT(m.id), 0), 1) as win_rate
     FROM matches m
     WHERE (m.player1_id = ? OR m.player2_id = ?) AND m.status = 'completed'`,
    [id, id, id, id, id],
    (err, stats) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        total_matches: stats?.total_matches || 0,
        wins: stats?.wins || 0,
        losses: stats?.losses || 0,
        win_rate: stats?.win_rate || 0
      });
    }
  );
});

// ========== РЕЙТИНГ (комбинированный) ==========

// Получить рейтинг игроков (комбинированный)
app.get('/api/ranking', (req, res) => {
  db.all(
    `SELECT 
      p.id, 
      p.name, 
      p.location,
      COUNT(CASE WHEN m.winner_id = p.id THEN 1 END) as wins,
      COUNT(m.id) as total_matches,
      ROUND(100.0 * COUNT(CASE WHEN m.winner_id = p.id THEN 1 END) / NULLIF(COUNT(m.id), 0), 1) as win_rate,
      (
        SELECT COUNT(DISTINCT t.id)
        FROM tournaments t
        JOIN matches m2 ON m2.tournament_id = t.id
        WHERE m2.winner_id = p.id AND m2.status = 'completed'
      ) as tournament_wins
    FROM players p
    LEFT JOIN matches m ON p.id IN (m.player1_id, m.player2_id) AND m.status = 'completed'
    GROUP BY p.id
    ORDER BY 
      (COUNT(CASE WHEN m.winner_id = p.id THEN 1 END) * 2 + COUNT(m.id) * 1 + 
       (SELECT COUNT(DISTINCT t.id)
        FROM tournaments t
        JOIN matches m2 ON m2.tournament_id = t.id
        WHERE m2.winner_id = p.id AND m2.status = 'completed') * 3) DESC`,
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const result = rows.map(row => ({
        id: row.id,
        name: row.name,
        location: row.location || 'Не указано',
        wins: row.wins || 0,
        total_matches: row.total_matches || 0,
        win_rate: row.win_rate || 0,
        tournament_wins: row.tournament_wins || 0,
        rating: (row.wins || 0) * 2 + (row.total_matches || 0) * 1 + (row.tournament_wins || 0) * 3
      }));
      
      res.json(result);
    }
  );
});

app.listen(PORT, () => {
  console.log(`✅ Сервер запущен на http://localhost:${PORT}`);
});
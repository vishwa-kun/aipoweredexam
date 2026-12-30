const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { signToken } = require('../utils/jwt');

async function register(req, res, next) {
  const client = await pool.connect();
  try {
    const {
      full_name,
      email,
      password,
      role = 'Associate',
      phone = '',
      department = 'Engineering',
      experience_level = 'Junior (1-2 yrs)',
      selected_account_id = null,
    } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const allowedRoles = ['Admin', 'Associate', 'Trainer'];
    const safeRole = allowedRoles.includes(role) ? role : 'Associate';

    const { rows: existing } = await client.query('SELECT id FROM users WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows: userRows } = await client.query(
      'INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [full_name.trim(), email.trim().toLowerCase(), passwordHash, safeRole]
    );

    const userId = userRows[0].id;
    let associateId = null;

    if (safeRole === 'Associate') {
      const { rows: profileRows } = await client.query(
        `INSERT INTO associate_profiles (user_id, phone, department, experience_level, selected_account_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [userId, phone, department, experience_level, selected_account_id || null]
      );
      associateId = profileRows[0].id;
    }

    await client.query('COMMIT');

    const token = signToken({ id: userId, role: safeRole });
    res.status(201).json({
      token,
      user: {
        id: userId,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        role: safeRole,
        associateId,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const { rows: users } = await pool.query('SELECT * FROM users WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    let associateId = null;
    if (user.role === 'Associate') {
      const { rows: profiles } = await pool.query(
        'SELECT id FROM associate_profiles WHERE user_id = $1',
        [user.id]
      );
      if (profiles.length > 0) {
        associateId = profiles[0].id;
      }
    }

    const token = signToken({ id: user.id, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        associateId,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    let associateId = null;
    if (req.user.role === 'Associate') {
      const { rows: profiles } = await pool.query(
        'SELECT id FROM associate_profiles WHERE user_id = $1',
        [req.user.id]
      );
      if (profiles.length > 0) associateId = profiles[0].id;
    }

    res.json({
      user: {
        ...req.user,
        associateId,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getMe };

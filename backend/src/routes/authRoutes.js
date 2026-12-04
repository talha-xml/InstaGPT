const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const router = express.Router();

const { registerUser, loginUser } = require('../services/authService');
const authMiddleware = require('../middleware/authMiddleware');
const { findUserById } = require('../repositories/userRepository');

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Name, email and password are required.'
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        status: 'error',
        message: 'Name cannot exceed 100 characters.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid email.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must contain at least 8 characters.'
      });
    }

    const result = await registerUser(name, email, password);

    return res.status(201).json({
      status: 'success',
      message: 'Registration successful.',
      ...result
    });
  } catch (error) {
    if (error.code === '23505' || error.message === 'Email is already registered.') {
      return res.status(409).json({
        status: 'error',
        message: 'Email is already registered.'
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Unable to complete registration.'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required.'
      });
    }

    const result = await loginUser(email, password);

    return res.json({
      status: 'success',
      message: 'Login successful.',
      ...result
    });
  } catch (error) {
    if (error.message === 'Invalid email or password.') {
      return res.status(401).json({
        status: 'error',
        message: error.message
      });
    }

    console.error('Login error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Unable to complete login.'
    });
  }
});

// Get authenticated user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found.'
      });
    }

    return res.json({
      status: 'success',
      user
    });
  } catch (error) {
    console.error('Get user error:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Unable to retrieve user.'
    });
  }
});

// Delete InstaGPT account (cascades InstaGPT data & connections only)
router.delete('/account', authMiddleware, async (req, res) => {
  try {
    const { password } = req.body || {};

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Password is required to delete your account.'
      });
    }

    const userResult = await pool.query(
      'SELECT id, password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found.'
      });
    }

    const isMatch = await bcrypt.compare(password, userResult.rows[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Incorrect password.'
      });
    }

    await pool.query('DELETE FROM users WHERE id = $1', [req.user.id]);

    return res.json({
      status: 'success',
      message: 'Your InstaGPT account and all associated connections have been deleted.'
    });
  } catch (error) {
    console.error('Delete account error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Unable to delete account.'
    });
  }
});

module.exports = router;

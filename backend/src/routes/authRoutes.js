const express = require('express');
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

module.exports = router;

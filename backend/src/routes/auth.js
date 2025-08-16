const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Demo user data - stored in memory for demo mode
const DEMO_USER = {
  id: 'demo-user-001',
  email: 'admin@africanpayroll.com',
  password: 'admin123',
  firstName: 'Admin',
  lastName: 'User',
  role: 'admin',
  company: 'African Payroll Demo'
};

// In-memory user storage for demo mode
let demoUsers = [];

// Initialize demo user (create if doesn't exist)
const initializeDemoUser = async () => {
  try {
    // Hash password for demo user
    const hashedPassword = await bcrypt.hash(DEMO_USER.password, 12);
    const demoUser = {
      ...DEMO_USER,
      password: hashedPassword
    };
    
    // Always create/update demo user
    demoUsers = [demoUser];
    console.log('✅ Demo user created successfully (in-memory mode)');
    console.log('📧 Email:', demoUser.email);
    console.log('🔑 Password:', DEMO_USER.password);
  } catch (error) {
    console.error('❌ Error creating demo user:', error.message);
  }
};

// Call this when the server starts
initializeDemoUser();

// User Registration
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, role, company } = req.body;

    // Check if user already exists
    const existingUser = demoUsers.find(user => user.email === email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create new user
    const newUser = {
      id: `user-${Date.now()}`,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: role || 'user',
      company: company || 'Unknown Company'
    };

    demoUsers.push(newUser);

    // Generate JWT token
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email, role: newUser.role },
      process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: newUser.role,
        company: newUser.company
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// User Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = demoUsers.find(user => user.email === email);
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        company: user.company
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get current user profile
router.get('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-key-change-in-production');
    const user = demoUsers.find(u => u.id === decoded.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return user without password
    const { password, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Demo user info endpoint
router.get('/demo', (req, res) => {
  res.json({
    message: 'Demo credentials available',
    credentials: {
      email: DEMO_USER.email,
      password: DEMO_USER.password,
      note: 'Use these credentials to login to the system'
    },
    mode: 'In-memory demo mode (no database required)'
  });
});

// List all users (for demo purposes)
router.get('/users', (req, res) => {
  const usersWithoutPasswords = demoUsers.map(user => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  });
  
  res.json({
    message: 'Users list (demo mode)',
    users: usersWithoutPasswords,
    count: usersWithoutPasswords.length
  });
});

module.exports = router; 
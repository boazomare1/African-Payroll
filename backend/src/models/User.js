const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Information
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    trim: true
  },
  
  // Authentication
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  passwordChangedAt: {
    type: Date
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  // Role and Permissions
  role: {
    type: String,
    enum: ['super-admin', 'admin', 'hr-manager', 'payroll-officer', 'accountant', 'employee', 'viewer'],
    default: 'employee'
  },
  permissions: [{
    module: {
      type: String,
      enum: ['employees', 'payroll', 'compliance', 'payments', 'reports', 'settings', 'integrations']
    },
    actions: [{
      type: String,
      enum: ['create', 'read', 'update', 'delete', 'approve', 'process', 'export']
    }]
  }],
  
  // Department and Access
  department: {
    type: String
  },
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  canAccessAllDepartments: {
    type: Boolean,
    default: false
  },
  allowedDepartments: [{
    type: String
  }],
  
  // Security Settings
  isActive: {
    type: Boolean,
    default: true
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockoutUntil: {
    type: Date
  },
  lastLogin: {
    type: Date
  },
  lastLoginIp: {
    type: String
  },
  
  // Two-Factor Authentication
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String
  },
  backupCodes: [{
    code: String,
    used: {
      type: Boolean,
      default: false
    }
  }],
  
  // Session Management
  activeSessions: [{
    sessionId: String,
    deviceInfo: String,
    ipAddress: String,
    lastActivity: {
      type: Date,
      default: Date.now
    },
    expiresAt: Date
  }],
  
  // Preferences
  preferences: {
    language: {
      type: String,
      default: 'en'
    },
    timezone: {
      type: String,
      default: 'Africa/Nairobi'
    },
    currency: {
      type: String,
      default: 'KES'
    },
    dateFormat: {
      type: String,
      default: 'DD/MM/YYYY'
    },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false }
    }
  },
  
  // Profile
  profilePicture: {
    type: String
  },
  bio: {
    type: String,
    maxlength: 500
  },
  
  // Audit Fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for display name
userSchema.virtual('displayName').get(function() {
  return this.fullName || this.username;
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    this.passwordChangedAt = Date.now() - 1000; // Ensure token is created after password change
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to check if password was changed after token was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Method to check permission
userSchema.methods.hasPermission = function(module, action) {
  if (this.role === 'super-admin') return true;
  
  const permission = this.permissions.find(p => p.module === module);
  if (!permission) return false;
  
  return permission.actions.includes(action);
};

// Method to check if user can access department
userSchema.methods.canAccessDepartment = function(department) {
  if (this.role === 'super-admin' || this.canAccessAllDepartments) return true;
  
  return this.allowedDepartments.includes(department) || this.department === department;
};

// Method to increment failed login attempts
userSchema.methods.incrementFailedLoginAttempts = function() {
  this.failedLoginAttempts += 1;
  
  if (this.failedLoginAttempts >= 5) {
    this.isLocked = true;
    this.lockoutUntil = new Date(Date.now() + 30 * 60 * 1000); // Lock for 30 minutes
  }
  
  return this.failedLoginAttempts;
};

// Method to reset failed login attempts
userSchema.methods.resetFailedLoginAttempts = function() {
  this.failedLoginAttempts = 0;
  this.isLocked = false;
  this.lockoutUntil = undefined;
};

// Method to check if account is locked
userSchema.methods.isAccountLocked = function() {
  if (!this.isLocked) return false;
  
  if (this.lockoutUntil && new Date() > this.lockoutUntil) {
    this.resetFailedLoginAttempts();
    return false;
  }
  
  return true;
};

// Static method to get users by role
userSchema.statics.getUsersByRole = function(role) {
  return this.find({ role, isActive: true });
};

// Static method to get active users
userSchema.statics.getActiveUsers = function() {
  return this.find({ isActive: true, isLocked: false });
};

// Index for better query performance
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ department: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ isLocked: 1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', userSchema); 
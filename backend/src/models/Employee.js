const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const employeeSchema = new mongoose.Schema({
  // Basic Information
  employeeId: {
    type: String,
    required: true,
    unique: true,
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
  middleName: {
    type: String,
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  nationalId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  passportNumber: {
    type: String,
    trim: true
  },
  
  // Contact Information
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    trim: true
  },
  alternativePhone: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    county: String,
    postalCode: String,
    country: {
      type: String,
      default: 'Kenya'
    }
  },
  
  // Employment Details
  employmentType: {
    type: String,
    enum: ['permanent', 'contract', 'casual', 'intern', 'gig'],
    required: true
  },
  employmentStatus: {
    type: String,
    enum: ['active', 'inactive', 'terminated', 'resigned', 'retired'],
    default: 'active'
  },
  hireDate: {
    type: Date,
    required: true
  },
  terminationDate: {
    type: Date
  },
  probationEndDate: {
    type: Date
  },
  department: {
    type: String,
    required: true
  },
  position: {
    type: String,
    required: true
  },
  supervisor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  workLocation: {
    type: String,
    required: true
  },
  
  // Payroll Information
  basicSalary: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'KES'
  },
  payFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'bi-weekly', 'monthly'],
    default: 'monthly'
  },
  bankAccount: {
    bankName: {
      type: String,
      required: true
    },
    accountNumber: {
      type: String,
      required: true
    },
    accountName: {
      type: String,
      required: true
    },
    branchCode: String
  },
  mobileMoney: {
    provider: {
      type: String,
      enum: ['mpesa', 'airtel-money', 't-kash', 'none'],
      default: 'none'
    },
    phoneNumber: String,
    accountName: String
  },
  
  // Tax and Compliance
  kraPin: {
    type: String,
    required: true,
    trim: true
  },
  nssfNumber: {
    type: String,
    trim: true
  },
  nhifNumber: {
    type: String,
    trim: true
  },
  shifNumber: {
    type: String,
    trim: true
  },
  helbNumber: {
    type: String,
    trim: true
  },
  taxRelief: {
    type: Number,
    default: 0
  },
  personalRelief: {
    type: Number,
    default: 2400
  },
  
  // Benefits and Allowances
  allowances: [{
    name: String,
    amount: Number,
    taxable: {
      type: Boolean,
      default: false
    },
    frequency: {
      type: String,
      enum: ['monthly', 'annually', 'one-time'],
      default: 'monthly'
    }
  }],
  
  // Deductions
  deductions: [{
    name: String,
    amount: Number,
    percentage: Number,
    frequency: {
      type: String,
      enum: ['monthly', 'annually', 'one-time'],
      default: 'monthly'
    }
  }],
  
  // Leave Management
  leaveBalance: {
    annual: { type: Number, default: 21 },
    sick: { type: Number, default: 7 },
    maternity: { type: Number, default: 90 },
    paternity: { type: Number, default: 14 },
    compassionate: { type: Number, default: 3 }
  },
  
  // System Fields
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  profilePicture: {
    type: String
  },
  
  // Audit Fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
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
employeeSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age
employeeSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Hash password before saving
employeeSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
employeeSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Index for better query performance
employeeSchema.index({ employeeId: 1 });
employeeSchema.index({ nationalId: 1 });
employeeSchema.index({ email: 1 });
employeeSchema.index({ department: 1 });
employeeSchema.index({ employmentStatus: 1 });

module.exports = mongoose.model('Employee', employeeSchema); 
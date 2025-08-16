const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  // Payroll Period
  payrollPeriod: {
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12
    },
    year: {
      type: Number,
      required: true
    },
    periodType: {
      type: String,
      enum: ['daily', 'weekly', 'bi-weekly', 'monthly'],
      default: 'monthly'
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  
  // Employee Reference
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  
  // Earnings
  basicSalary: {
    type: Number,
    required: true,
    min: 0
  },
  allowances: [{
    name: String,
    amount: Number,
    taxable: Boolean,
    description: String
  }],
  overtime: {
    hours: Number,
    rate: Number,
    amount: Number
  },
  bonuses: [{
    name: String,
    amount: Number,
    taxable: Boolean,
    description: String
  }],
  commissions: [{
    name: String,
    amount: Number,
    taxable: Boolean,
    description: String
  }],
  
  // Deductions
  paye: {
    type: Number,
    default: 0
  },
  nssf: {
    type: Number,
    default: 0
  },
  nhif: {
    type: Number,
    default: 0
  },
  shif: {
    type: Number,
    default: 0
  },
  helb: {
    type: Number,
    default: 0
  },
  otherDeductions: [{
    name: String,
    amount: Number,
    description: String
  }],
  
  // Leave and Absence
  daysWorked: {
    type: Number,
    required: true
  },
  daysAbsent: {
    type: Number,
    default: 0
  },
  leaveDays: {
    type: Number,
    default: 0
  },
  unpaidLeave: {
    type: Number,
    default: 0
  },
  
  // Calculations
  grossPay: {
    type: Number,
    required: true,
    min: 0
  },
  totalDeductions: {
    type: Number,
    required: true,
    min: 0
  },
  netPay: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Tax Calculations
  taxableIncome: {
    type: Number,
    required: true
  },
  taxRelief: {
    type: Number,
    default: 0
  },
  personalRelief: {
    type: Number,
    default: 2400
  },
  taxBands: [{
    band: String,
    rate: Number,
    amount: Number,
    taxableAmount: Number
  }],
  
  // Compliance
  kraCompliant: {
    type: Boolean,
    default: false
  },
  nssfCompliant: {
    type: Boolean,
    default: false
  },
  nhifCompliant: {
    type: Boolean,
    default: false
  },
  shifCompliant: {
    type: Boolean,
    default: false
  },
  
  // Payment Status
  paymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'paid', 'failed'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['bank', 'mpesa', 'airtel-money', 't-kash', 'cash'],
    required: true
  },
  paymentDate: {
    type: Date
  },
  transactionId: {
    type: String
  },
  
  // Payslip
  payslipGenerated: {
    type: Boolean,
    default: false
  },
  payslipUrl: {
    type: String
  },
  payslipSent: {
    type: Boolean,
    default: false
  },
  payslipSentDate: {
    type: Date
  },
  
  // Approval and Processing
  status: {
    type: String,
    enum: ['draft', 'pending-approval', 'approved', 'processed', 'cancelled'],
    default: 'draft'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: {
    type: Date
  },
  
  // Notes and Comments
  notes: {
    type: String
  },
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    comment: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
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

// Virtual for total earnings
payrollSchema.virtual('totalEarnings').get(function() {
  const allowances = this.allowances.reduce((sum, allowance) => sum + allowance.amount, 0);
  const overtime = this.overtime?.amount || 0;
  const bonuses = this.bonuses.reduce((sum, bonus) => sum + bonus.amount, 0);
  const commissions = this.commissions.reduce((sum, commission) => sum + commission.amount, 0);
  
  return this.basicSalary + allowances + overtime + bonuses + commissions;
});

// Virtual for total taxable income
payrollSchema.virtual('totalTaxableIncome').get(function() {
  const taxableAllowances = this.allowances
    .filter(allowance => allowance.taxable)
    .reduce((sum, allowance) => sum + allowance.amount, 0);
  const taxableBonuses = this.bonuses
    .filter(bonus => bonus.taxable)
    .reduce((sum, bonus) => sum + bonus.amount, 0);
  const taxableCommissions = this.commissions
    .filter(commission => commission.taxable)
    .reduce((sum, commission) => sum + commission.amount, 0);
  
  return this.basicSalary + taxableAllowances + (this.overtime?.amount || 0) + taxableBonuses + taxableCommissions;
});

// Index for better query performance
payrollSchema.index({ 'payrollPeriod.month': 1, 'payrollPeriod.year': 1 });
payrollSchema.index({ employee: 1, 'payrollPeriod.month': 1, 'payrollPeriod.year': 1 });
payrollSchema.index({ status: 1 });
payrollSchema.index({ paymentStatus: 1 });
payrollSchema.index({ createdAt: -1 });

// Compound index for unique payroll per employee per period
payrollSchema.index(
  { employee: 1, 'payrollPeriod.month': 1, 'payrollPeriod.year': 1, 'payrollPeriod.periodType': 1 },
  { unique: true }
);

module.exports = mongoose.model('Payroll', payrollSchema); 
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  // Payment Reference
  paymentId: {
    type: String,
    required: true,
    unique: true
  },
  
  // Payroll Reference
  payroll: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payroll',
    required: true
  },
  
  // Employee Reference
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  
  // Payment Details
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'KES'
  },
  paymentMethod: {
    type: String,
    enum: ['bank', 'mpesa', 'airtel-money', 't-kash', 'cash'],
    required: true
  },
  
  // Bank Transfer Details
  bankDetails: {
    bankName: String,
    accountNumber: String,
    accountName: String,
    branchCode: String,
    swiftCode: String,
    routingNumber: String
  },
  
  // Mobile Money Details
  mobileMoneyDetails: {
    provider: {
      type: String,
      enum: ['mpesa', 'airtel-money', 't-kash']
    },
    phoneNumber: String,
    accountName: String,
    transactionType: {
      type: String,
      enum: ['paybill', 'buygoods', 'sendmoney']
    },
    paybillNumber: String,
    accountNumber: String
  },
  
  // Payment Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  
  // Processing Details
  processingDate: {
    type: Date
  },
  completionDate: {
    type: Date
  },
  failureReason: {
    type: String
  },
  
  // Transaction Details
  transactionId: {
    type: String
  },
  externalReference: {
    type: String
  },
  gatewayResponse: {
    type: String
  },
  
  // Fees and Charges
  processingFee: {
    type: Number,
    default: 0
  },
  gatewayFee: {
    type: Number,
    default: 0
  },
  netAmount: {
    type: Number,
    required: true
  },
  
  // Batch Processing
  batchId: {
    type: String
  },
  batchNumber: {
    type: Number
  },
  isBulkPayment: {
    type: Boolean,
    default: false
  },
  
  // Retry Logic
  retryCount: {
    type: Number,
    default: 0
  },
  maxRetries: {
    type: Number,
    default: 3
  },
  nextRetryDate: {
    type: Date
  },
  
  // Notifications
  notificationSent: {
    type: Boolean,
    default: false
  },
  notificationMethod: {
    type: String,
    enum: ['sms', 'email', 'push', 'whatsapp']
  },
  notificationSentDate: {
    type: Date
  },
  
  // Compliance
  complianceChecks: {
    amlCheck: {
      type: Boolean,
      default: false
    },
    kycVerified: {
      type: Boolean,
      default: false
    },
    regulatoryApproved: {
      type: Boolean,
      default: false
    }
  },
  
  // Audit Fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Timestamps
  scheduledDate: {
    type: Date
  },
  actualPaymentDate: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for payment status description
paymentSchema.virtual('statusDescription').get(function() {
  const statusMap = {
    pending: 'Payment is pending processing',
    processing: 'Payment is being processed',
    completed: 'Payment completed successfully',
    failed: 'Payment failed',
    cancelled: 'Payment was cancelled'
  };
  return statusMap[this.status] || 'Unknown status';
});

// Virtual for payment method description
paymentSchema.virtual('paymentMethodDescription').get(function() {
  const methodMap = {
    bank: 'Bank Transfer',
    mpesa: 'M-Pesa',
    'airtel-money': 'Airtel Money',
    't-kash': 'T-Kash',
    cash: 'Cash Payment'
  };
  return methodMap[this.paymentMethod] || 'Unknown method';
});

// Method to calculate net amount
paymentSchema.methods.calculateNetAmount = function() {
  this.netAmount = this.amount - this.processingFee - this.gatewayFee;
  return this.netAmount;
};

// Method to check if payment can be retried
paymentSchema.methods.canRetry = function() {
  return this.status === 'failed' && 
         this.retryCount < this.maxRetries && 
         (!this.nextRetryDate || new Date() >= this.nextRetryDate);
};

// Method to increment retry count
paymentSchema.methods.incrementRetry = function() {
  this.retryCount += 1;
  if (this.retryCount < this.maxRetries) {
    // Set next retry date to 1 hour from now
    this.nextRetryDate = new Date(Date.now() + 60 * 60 * 1000);
  }
  return this.retryCount;
};

// Static method to generate payment ID
paymentSchema.statics.generatePaymentId = function() {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 5).toUpperCase();
  return `PAY-${timestamp}-${random}`;
};

// Index for better query performance
paymentSchema.index({ paymentId: 1 });
paymentSchema.index({ employee: 1 });
paymentSchema.index({ payroll: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ paymentMethod: 1 });
paymentSchema.index({ batchId: 1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ scheduledDate: 1 });

module.exports = mongoose.model('Payment', paymentSchema); 
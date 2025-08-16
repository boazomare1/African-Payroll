const mongoose = require('mongoose');

const taxComplianceSchema = new mongoose.Schema({
  // Tax Year
  taxYear: {
    type: Number,
    required: true,
    unique: true
  },
  
  // PAYE Tax Bands (Kenyan Tax Rates)
  payeBands: [{
    band: {
      type: String,
      required: true
    },
    minAmount: {
      type: Number,
      required: true
    },
    maxAmount: {
      type: Number
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    description: String
  }],
  
  // Personal Relief
  personalRelief: {
    type: Number,
    default: 2400,
    min: 0
  },
  
  // NSSF Rates
  nssf: {
    employeeRate: {
      type: Number,
      default: 6,
      min: 0,
      max: 100
    },
    employerRate: {
      type: Number,
      default: 6,
      min: 0,
      max: 100
    },
    maxContribution: {
      type: Number,
      default: 1080
    },
    minContribution: {
      type: Number,
      default: 200
    }
  },
  
  // NHIF Rates
  nhif: {
    rates: [{
      minSalary: {
        type: Number,
        required: true
      },
      maxSalary: {
        type: Number
      },
      amount: {
        type: Number,
        required: true
      }
    }],
    employerRate: {
      type: Number,
      default: 1,
      min: 0,
      max: 100
    }
  },
  
  // SHIF Rates (Social Health Insurance Fund)
  shif: {
    employeeRate: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 100
    },
    employerRate: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 100
    },
    maxContribution: {
      type: Number,
      default: 5000
    }
  },
  
  // HELB (Higher Education Loans Board)
  helb: {
    rates: [{
      minSalary: {
        type: Number,
        required: true
      },
      maxSalary: {
        type: Number
      },
      rate: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      }
    }],
    maxDeduction: {
      type: Number,
      default: 5000
    }
  },
  
  // Housing Levy (if applicable)
  housingLevy: {
    employeeRate: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 100
    },
    employerRate: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 100
    },
    maxContribution: {
      type: Number,
      default: 2500
    }
  },
  
  // Tax Relief Categories
  taxReliefs: [{
    name: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    description: String,
    conditions: String,
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Compliance Deadlines
  deadlines: {
    payeSubmission: {
      type: String,
      default: '20th of following month'
    },
    nssfSubmission: {
      type: String,
      default: '15th of following month'
    },
    nhifSubmission: {
      type: String,
      default: '15th of following month'
    },
    shifSubmission: {
      type: String,
      default: '15th of following month'
    }
  },
  
  // KRA Integration Settings
  kraIntegration: {
    apiUrl: {
      type: String,
      default: 'https://api.kra.go.ke'
    },
    apiVersion: {
      type: String,
      default: 'v1'
    },
    submissionEndpoint: String,
    validationEndpoint: String
  },
  
  // Status and Validation
  isActive: {
    type: Boolean,
    default: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  source: {
    type: String,
    enum: ['manual', 'kra-api', 'government-gazette'],
    default: 'manual'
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

// Method to calculate PAYE
taxComplianceSchema.methods.calculatePAYE = function(taxableIncome) {
  if (!this.payeBands || this.payeBands.length === 0) {
    throw new Error('PAYE bands not configured for this tax year');
  }
  
  let totalTax = 0;
  let remainingIncome = taxableIncome;
  
  for (const band of this.payeBands) {
    if (remainingIncome <= 0) break;
    
    const bandMin = band.minAmount;
    const bandMax = band.maxAmount || Infinity;
    const bandRate = band.rate / 100;
    
    if (remainingIncome > bandMin) {
      const taxableInBand = Math.min(remainingIncome - bandMin, bandMax - bandMin);
      totalTax += taxableInBand * bandRate;
      remainingIncome -= taxableInBand;
    }
  }
  
  return Math.round(totalTax);
};

// Method to calculate NSSF
taxComplianceSchema.methods.calculateNSSF = function(basicSalary) {
  const contribution = (basicSalary * this.nssf.employeeRate) / 100;
  return Math.min(Math.max(contribution, this.nssf.minContribution), this.nssf.maxContribution);
};

// Method to calculate NHIF
taxComplianceSchema.methods.calculateNHIF = function(basicSalary) {
  if (!this.nhif.rates || this.nhif.rates.length === 0) {
    return 0;
  }
  
  for (const rate of this.nhif.rates) {
    if (basicSalary >= rate.minSalary && (!rate.maxSalary || basicSalary <= rate.maxSalary)) {
      return rate.amount;
    }
  }
  
  return 0;
};

// Method to calculate SHIF
taxComplianceSchema.methods.calculateSHIF = function(basicSalary) {
  const contribution = (basicSalary * this.shif.employeeRate) / 100;
  return Math.min(contribution, this.shif.maxContribution);
};

// Method to calculate HELB
taxComplianceSchema.methods.calculateHELB = function(basicSalary) {
  if (!this.helb.rates || this.helb.rates.length === 0) {
    return 0;
  }
  
  for (const rate of this.helb.rates) {
    if (basicSalary >= rate.minSalary && (!rate.maxSalary || basicSalary <= rate.maxSalary)) {
      const deduction = (basicSalary * rate.rate) / 100;
      return Math.min(deduction, this.helb.maxDeduction);
    }
  }
  
  return 0;
};

// Method to calculate Housing Levy
taxComplianceSchema.methods.calculateHousingLevy = function(basicSalary) {
  const contribution = (basicSalary * this.housingLevy.employeeRate) / 100;
  return Math.min(contribution, this.housingLevy.maxContribution);
};

// Static method to get active tax configuration
taxComplianceSchema.statics.getActiveConfiguration = function() {
  return this.findOne({ isActive: true }).sort({ taxYear: -1 });
};

// Index for better query performance
taxComplianceSchema.index({ taxYear: 1 });
taxComplianceSchema.index({ isActive: 1 });
taxComplianceSchema.index({ createdAt: -1 });

module.exports = mongoose.model('TaxCompliance', taxComplianceSchema); 
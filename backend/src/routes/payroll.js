const express = require('express');
const router = express.Router();

// In-memory payroll storage for demo mode
let payrolls = [];
let payrollPeriods = [];

// Kenyan Tax Rates (2024)
const TAX_RATES = {
  PAYE: [
    { min: 0, max: 24000, rate: 0.10 },
    { min: 24001, max: 32333, rate: 0.25 },
    { min: 32334, max: 500000, rate: 0.30 },
    { min: 500001, max: 800000, rate: 0.325 },
    { min: 800001, max: Infinity, rate: 0.35 }
  ],
  NSSF: { rate: 0.06, maxContribution: 2160 }, // 6% of basic salary, max KES 2,160
  NHIF: { rate: 0.0175, maxContribution: 1700 }, // 1.75% of basic salary, max KES 1,700
  SHIF: { rate: 0.03, maxContribution: 1080 }, // 3% of basic salary, max KES 1,080
  HOUSING_LEVY: { rate: 0.015 }, // 1.5% of basic salary
  HELB: { rate: 0.01 } // 1% of basic salary (if applicable)
};

// Helper function to calculate PAYE tax
const calculatePAYE = (taxableIncome) => {
  let totalTax = 0;
  let remainingIncome = taxableIncome;
  
  for (let i = 0; i < TAX_RATES.PAYE.length; i++) {
    const bracket = TAX_RATES.PAYE[i];
    if (remainingIncome > 0) {
      const bracketAmount = Math.min(remainingIncome, bracket.max - bracket.min);
      totalTax += bracketAmount * bracket.rate;
      remainingIncome -= bracketAmount;
    }
  }
  
  return Math.round(totalTax);
};

// Helper function to calculate other deductions
const calculateDeductions = (basicSalary) => {
  const nssf = Math.min(basicSalary * TAX_RATES.NSSF.rate, TAX_RATES.NSSF.maxContribution);
  const nhif = Math.min(basicSalary * TAX_RATES.NHIF.rate, TAX_RATES.NHIF.maxContribution);
  const shif = Math.min(basicSalary * TAX_RATES.SHIF.rate, TAX_RATES.SHIF.maxContribution);
  const housingLevy = basicSalary * TAX_RATES.HOUSING_LEVY.rate;
  const helb = basicSalary * TAX_RATES.HELB.rate;
  
  return {
    nssf: Math.round(nssf),
    nhif: Math.round(nhif),
    shif: Math.round(shif),
    housingLevy: Math.round(housingLevy),
    helb: Math.round(helb),
    totalDeductions: Math.round(nssf + nhif + shif + housingLevy + helb)
  };
};

// Helper function to generate payroll ID
const generatePayrollId = () => `PAY-${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, '0')}-${Date.now()}`;

// GET /api/payroll - Get all payrolls with filtering
router.get('/', (req, res) => {
  try {
    const { period, status, page = 1, limit = 10 } = req.query;
    
    let filteredPayrolls = [...payrolls];
    
    // Filter by period
    if (period) {
      filteredPayrolls = filteredPayrolls.filter(p => p.period === period);
    }
    
    // Filter by status
    if (status) {
      filteredPayrolls = filteredPayrolls.filter(p => p.status === status);
    }
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedPayrolls = filteredPayrolls.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: {
        payrolls: paginatedPayrolls,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredPayrolls.length / limit),
          totalPayrolls: filteredPayrolls.length,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payrolls',
      message: error.message
    });
  }
});

// GET /api/payroll/periods - Get available payroll periods
router.get('/periods', (req, res) => {
  try {
    res.json({
      success: true,
      data: payrollPeriods
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payroll periods',
      message: error.message
    });
  }
});

// POST /api/payroll/generate - Generate payroll for a period
router.post('/generate', (req, res) => {
  try {
    const { period, month, year, employees } = req.body;
    
    if (!period || !month || !year || !employees || !Array.isArray(employees)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        required: ['period', 'month', 'year', 'employees']
      });
    }
    
    // Check if payroll already exists for this period
    const existingPayroll = payrolls.find(p => p.period === period);
    if (existingPayroll) {
      return res.status(400).json({
        success: false,
        error: 'Payroll for this period already exists'
      });
    }
    
    const payrollId = generatePayrollId();
    const payrollDate = new Date(year, month - 1, 1);
    
    // Generate payroll entries for each employee
    const payrollEntries = employees.map(emp => {
      const basicSalary = emp.basicSalary || emp.salary;
      const allowances = emp.allowances || 0;
      const grossSalary = basicSalary + allowances;
      
      // Calculate taxable income (basic salary only)
      const taxableIncome = basicSalary;
      const paye = calculatePAYE(taxableIncome);
      const deductions = calculateDeductions(basicSalary);
      
      const netSalary = grossSalary - paye - deductions.totalDeductions;
      
      return {
        employeeId: emp.id,
        employeeName: `${emp.firstName} ${emp.lastName}`,
        basicSalary,
        allowances,
        grossSalary,
        deductions: {
          paye,
          ...deductions
        },
        netSalary,
        bankAccount: emp.bankAccount
      };
    });
    
    // Calculate totals
    const totals = payrollEntries.reduce((acc, entry) => {
      acc.totalBasicSalary += entry.basicSalary;
      acc.totalAllowances += entry.allowances;
      acc.totalGrossSalary += entry.grossSalary;
      acc.totalPAYE += entry.deductions.paye;
      acc.totalNSSF += entry.deductions.nssf;
      acc.totalNHIF += entry.deductions.nhif;
      acc.totalSHIF += entry.deductions.shif;
      acc.totalHousingLevy += entry.deductions.housingLevy;
      acc.totalHELB += entry.deductions.helb;
      acc.totalDeductions += entry.deductions.totalDeductions;
      acc.totalNetSalary += entry.netSalary;
      return acc;
    }, {
      totalBasicSalary: 0,
      totalAllowances: 0,
      totalGrossSalary: 0,
      totalPAYE: 0,
      totalNSSF: 0,
      totalNHIF: 0,
      totalSHIF: 0,
      totalHousingLevy: 0,
      totalHELB: 0,
      totalDeductions: 0,
      totalNetSalary: 0
    });
    
    const newPayroll = {
      id: payrollId,
      period,
      month,
      year,
      payrollDate: payrollDate.toISOString(),
      entries: payrollEntries,
      totals,
      status: 'generated',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    payrolls.push(newPayroll);
    
    // Add to periods if not exists
    if (!payrollPeriods.find(p => p.period === period)) {
      payrollPeriods.push({
        period,
        month,
        year,
        status: 'generated',
        employeeCount: employees.length,
        totalNetSalary: totals.totalNetSalary
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Payroll generated successfully',
      data: newPayroll
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate payroll',
      message: error.message
    });
  }
});

// GET /api/payroll/:id - Get payroll by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const payroll = payrolls.find(p => p.id === id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.json({
      success: true,
      data: payroll
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payroll',
      message: error.message
    });
  }
});

// PATCH /api/payroll/:id/status - Update payroll status
router.patch('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status || !['generated', 'approved', 'processed', 'paid'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be: generated, approved, processed, or paid'
      });
    }
    
    const payroll = payrolls.find(p => p.id === id);
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    payroll.status = status;
    payroll.updatedAt = new Date().toISOString();
    
    // Update period status
    const period = payrollPeriods.find(p => p.period === payroll.period);
    if (period) {
      period.status = status;
    }
    
    res.json({
      success: true,
      message: 'Payroll status updated successfully',
      data: payroll
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update payroll status',
      message: error.message
    });
  }
});

// GET /api/payroll/:id/payslip/:employeeId - Generate payslip for employee
router.get('/:id/payslip/:employeeId', (req, res) => {
  try {
    const { id, employeeId } = req.params;
    const payroll = payrolls.find(p => p.id === id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    const payslip = payroll.entries.find(entry => entry.employeeId === employeeId);
    if (!payslip) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found in this payroll'
      });
    }
    
    const payslipData = {
      payrollId: payroll.id,
      period: payroll.period,
      month: payroll.month,
      year: payroll.year,
      payrollDate: payroll.payrollDate,
      ...payslip
    };
    
    res.json({
      success: true,
      data: payslipData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate payslip',
      message: error.message
    });
  }
});

// GET /api/payroll/tax-summary - Get tax summary for a period
router.get('/tax-summary', (req, res) => {
  try {
    const { period } = req.query;
    
    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Period is required'
      });
    }
    
    const payroll = payrolls.find(p => p.period === period);
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found for this period'
      });
    }
    
    const taxSummary = {
      period: payroll.period,
      month: payroll.month,
      year: payroll.year,
      employeeCount: payroll.entries.length,
      totals: payroll.totals,
      taxBreakdown: {
        paye: {
          amount: payroll.totals.totalPAYE,
          description: 'Pay As You Earn Tax'
        },
        nssf: {
          amount: payroll.totals.totalNSSF,
          description: 'National Social Security Fund'
        },
        nhif: {
          amount: payroll.totals.totalNHIF,
          description: 'National Hospital Insurance Fund'
        },
        shif: {
          amount: payroll.totals.totalSHIF,
          description: 'Social Health Insurance Fund'
        },
        housingLevy: {
          amount: payroll.totals.totalHousingLevy,
          description: 'Housing Levy'
        },
        helb: {
          amount: payroll.totals.totalHELB,
          description: 'Higher Education Loans Board'
        }
      }
    };
    
    res.json({
      success: true,
      data: taxSummary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tax summary',
      message: error.message
    });
  }
});

module.exports = router;

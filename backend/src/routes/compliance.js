const express = require('express');
const router = express.Router();

// In-memory compliance storage for demo mode
let complianceRecords = [];
let complianceDeadlines = [];
let taxRates = [];

// Initialize default tax rates and compliance data
const initializeComplianceData = () => {
  // Tax rates for 2024
  taxRates = [
    {
      id: 'paye-2024',
      taxType: 'PAYE',
      description: 'Pay As You Earn Tax',
      year: 2024,
      rates: [
        { min: 0, max: 24000, rate: 0.10, description: 'First KES 24,000' },
        { min: 24001, max: 32333, rate: 0.25, description: 'Next KES 8,333' },
        { min: 32334, max: 500000, rate: 0.30, description: 'Next KES 467,667' },
        { min: 500001, max: 800000, rate: 0.325, description: 'Next KES 300,000' },
        { min: 800001, max: Infinity, rate: 0.35, description: 'Above KES 800,000' }
      ],
      filingFrequency: 'monthly',
      dueDate: '20th of following month',
      latePenalty: 0.05, // 5% per month
      interestRate: 0.01 // 1% per month
    },
    {
      id: 'nssf-2024',
      taxType: 'NSSF',
      description: 'National Social Security Fund',
      year: 2024,
      employeeRate: 0.06, // 6%
      employerRate: 0.06, // 6%
      maxContribution: 2160, // KES 2,160
      filingFrequency: 'monthly',
      dueDate: '15th of following month',
      latePenalty: 0.05,
      interestRate: 0.01
    },
    {
      id: 'nhif-2024',
      taxType: 'NHIF',
      description: 'National Hospital Insurance Fund',
      year: 2024,
      employeeRate: 0.0175, // 1.75%
      maxContribution: 1700, // KES 1,700
      filingFrequency: 'monthly',
      dueDate: '15th of following month',
      latePenalty: 0.05,
      interestRate: 0.01
    },
    {
      id: 'shif-2024',
      taxType: 'SHIF',
      description: 'Social Health Insurance Fund',
      year: 2024,
      employeeRate: 0.03, // 3%
      maxContribution: 1080, // KES 1,080
      filingFrequency: 'monthly',
      dueDate: '15th of following month',
      latePenalty: 0.05,
      interestRate: 0.01
    },
    {
      id: 'housing-levy-2024',
      taxType: 'HOUSING_LEVY',
      description: 'Housing Levy',
      year: 2024,
      employeeRate: 0.015, // 1.5%
      employerRate: 0.015, // 1.5%
      filingFrequency: 'monthly',
      dueDate: '20th of following month',
      latePenalty: 0.05,
      interestRate: 0.01
    }
  ];

  // Compliance deadlines for 2024
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  for (let month = 1; month <= 12; month++) {
    if (month >= currentMonth) {
      complianceDeadlines.push({
        id: `deadline-${currentYear}-${month}`,
        year: currentYear,
        month: month,
        monthName: new Date(currentYear, month - 1, 1).toLocaleString('default', { month: 'long' }),
        deadlines: [
          {
            taxType: 'PAYE',
            dueDate: new Date(currentYear, month, 19).toISOString().split('T')[0], // 20th of following month
            description: 'PAYE Filing Due',
            status: month < currentMonth ? 'overdue' : month === currentMonth ? 'due' : 'upcoming'
          },
          {
            taxType: 'NSSF',
            dueDate: new Date(currentYear, month, 14).toISOString().split('T')[0], // 15th of following month
            description: 'NSSF Filing Due',
            status: month < currentMonth ? 'overdue' : month === currentMonth ? 'due' : 'upcoming'
          },
          {
            taxType: 'NHIF',
            dueDate: new Date(currentYear, month, 14).toISOString().split('T')[0], // 15th of following month
            description: 'NHIF Filing Due',
            status: month < currentMonth ? 'overdue' : month === currentMonth ? 'due' : 'upcoming'
          },
          {
            taxType: 'SHIF',
            dueDate: new Date(currentYear, month, 14).toISOString().split('T')[0], // 15th of following month
            description: 'SHIF Filing Due',
            status: month < currentMonth ? 'overdue' : month === currentMonth ? 'due' : 'upcoming'
          },
          {
            taxType: 'HOUSING_LEVY',
            dueDate: new Date(currentYear, month, 19).toISOString().split('T')[0], // 20th of following month
            description: 'Housing Levy Filing Due',
            status: month < currentMonth ? 'overdue' : month === currentMonth ? 'due' : 'upcoming'
          }
        ]
      });
    }
  }
};

// Initialize compliance data
initializeComplianceData();

// GET /api/compliance - Get compliance overview
router.get('/', (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    // Get current month deadlines
    const currentDeadlines = complianceDeadlines.find(d => d.month === currentMonth && d.year === currentYear);
    
    // Calculate compliance statistics
    const totalDeadlines = complianceDeadlines.reduce((acc, month) => acc + month.deadlines.length, 0);
    const overdueDeadlines = complianceDeadlines.reduce((acc, month) => 
      acc + month.deadlines.filter(d => d.status === 'overdue').length, 0);
    const dueDeadlines = complianceDeadlines.reduce((acc, month) => 
      acc + month.deadlines.filter(d => d.status === 'due').length, 0);
    
    const complianceRate = totalDeadlines > 0 ? ((totalDeadlines - overdueDeadlines) / totalDeadlines * 100).toFixed(1) : 100;
    
    res.json({
      success: true,
      data: {
        overview: {
          currentMonth: currentMonth,
          currentYear: currentYear,
          totalDeadlines,
          overdueDeadlines,
          dueDeadlines,
          complianceRate: parseFloat(complianceRate)
        },
        currentDeadlines: currentDeadlines ? currentDeadlines.deadlines : [],
        recentComplianceRecords: complianceRecords.slice(-5) // Last 5 records
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch compliance overview',
      message: error.message
    });
  }
});

// GET /api/compliance/tax-rates - Get current tax rates
router.get('/tax-rates', (req, res) => {
  try {
    const { year, taxType } = req.query;
    
    let filteredRates = [...taxRates];
    
    if (year) {
      filteredRates = filteredRates.filter(rate => rate.year === parseInt(year));
    }
    
    if (taxType) {
      filteredRates = filteredRates.filter(rate => rate.taxType === taxType.toUpperCase());
    }
    
    res.json({
      success: true,
      data: filteredRates
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tax rates',
      message: error.message
    });
  }
});

// GET /api/compliance/deadlines - Get compliance deadlines
router.get('/deadlines', (req, res) => {
  try {
    const { year, month, status } = req.query;
    
    let filteredDeadlines = [...complianceDeadlines];
    
    if (year) {
      filteredDeadlines = filteredDeadlines.filter(d => d.year === parseInt(year));
    }
    
    if (month) {
      filteredDeadlines = filteredDeadlines.filter(d => d.month === parseInt(month));
    }
    
    if (status) {
      filteredDeadlines = filteredDeadlines.map(d => ({
        ...d,
        deadlines: d.deadlines.filter(deadline => deadline.status === status)
      })).filter(d => d.deadlines.length > 0);
    }
    
    res.json({
      success: true,
      data: filteredDeadlines
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch compliance deadlines',
      message: error.message
    });
  }
});

// POST /api/compliance/record - Record compliance filing
router.post('/record', (req, res) => {
  try {
    const {
      taxType,
      period,
      month,
      year,
      filingDate,
      dueDate,
      amount,
      status,
      notes,
      attachments
    } = req.body;
    
    if (!taxType || !period || !month || !year || !filingDate || !dueDate || !amount || !status) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        required: ['taxType', 'period', 'month', 'year', 'filingDate', 'dueDate', 'amount', 'status']
      });
    }
    
    // Validate status
    if (!['filed', 'pending', 'overdue', 'exempt'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be: filed, pending, overdue, or exempt'
      });
    }
    
    // Check if filing is late
    const filingDateObj = new Date(filingDate);
    const dueDateObj = new Date(dueDate);
    const isLate = filingDateObj > dueDateObj;
    
    // Calculate penalties if late
    let penalties = 0;
    let interest = 0;
    
    if (isLate && status === 'filed') {
      const daysLate = Math.ceil((filingDateObj - dueDateObj) / (1000 * 60 * 60 * 24));
      const monthsLate = Math.ceil(daysLate / 30);
      
      // Find tax rate for penalties
      const taxRate = taxRates.find(rate => rate.taxType === taxType && rate.year === parseInt(year));
      if (taxRate) {
        penalties = amount * taxRate.latePenalty * monthsLate;
        interest = amount * taxRate.interestRate * monthsLate;
      }
    }
    
    const complianceRecord = {
      id: `comp-${Date.now()}`,
      taxType,
      period,
      month,
      year,
      filingDate,
      dueDate,
      amount: parseFloat(amount),
      status,
      isLate,
      penalties: Math.round(penalties),
      interest: Math.round(interest),
      totalAmount: Math.round(parseFloat(amount) + penalties + interest),
      notes: notes || '',
      attachments: attachments || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    complianceRecords.push(complianceRecord);
    
    // Update deadline status
    const deadline = complianceDeadlines.find(d => d.month === parseInt(month) && d.year === parseInt(year));
    if (deadline) {
      const deadlineItem = deadline.deadlines.find(d => d.taxType === taxType);
      if (deadlineItem) {
        deadlineItem.status = status === 'filed' ? 'completed' : status;
        deadlineItem.filingDate = filingDate;
        deadlineItem.recordId = complianceRecord.id;
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Compliance record created successfully',
      data: complianceRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to create compliance record',
      message: error.message
    });
  }
});

// GET /api/compliance/records - Get compliance records
router.get('/records', (req, res) => {
  try {
    const { taxType, year, month, status, page = 1, limit = 10 } = req.query;
    
    let filteredRecords = [...complianceRecords];
    
    if (taxType) {
      filteredRecords = filteredRecords.filter(record => record.taxType === taxType);
    }
    
    if (year) {
      filteredRecords = filteredRecords.filter(record => record.year === parseInt(year));
    }
    
    if (month) {
      filteredRecords = filteredRecords.filter(record => record.month === parseInt(month));
    }
    
    if (status) {
      filteredRecords = filteredRecords.filter(record => record.status === status);
    }
    
    // Sort by creation date (newest first)
    filteredRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedRecords = filteredRecords.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: {
        records: paginatedRecords,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredRecords.length / limit),
          totalRecords: filteredRecords.length,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch compliance records',
      message: error.message
    });
  }
});

// GET /api/compliance/records/:id - Get compliance record by ID
router.get('/records/:id', (req, res) => {
  try {
    const { id } = req.params;
    const record = complianceRecords.find(r => r.id === id);
    
    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Compliance record not found'
      });
    }
    
    res.json({
      success: true,
      data: record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch compliance record',
      message: error.message
    });
  }
});

// PUT /api/compliance/records/:id - Update compliance record
router.put('/records/:id', (req, res) => {
  try {
    const { id } = req.params;
    const recordIndex = complianceRecords.findIndex(r => r.id === id);
    
    if (recordIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Compliance record not found'
      });
    }
    
    const updatedRecord = {
      ...complianceRecords[recordIndex],
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    
    complianceRecords[recordIndex] = updatedRecord;
    
    res.json({
      success: true,
      message: 'Compliance record updated successfully',
      data: updatedRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update compliance record',
      message: error.message
    });
  }
});

// GET /api/compliance/summary - Get compliance summary
router.get('/summary', (req, res) => {
  try {
    const { year, month } = req.query;
    
    let filteredRecords = [...complianceRecords];
    
    if (year) {
      filteredRecords = filteredRecords.filter(record => record.year === parseInt(year));
    }
    
    if (month) {
      filteredRecords = filteredRecords.filter(record => record.month === parseInt(month));
    }
    
    // Calculate summary statistics
    const summary = {
      totalFilings: filteredRecords.length,
      totalAmount: filteredRecords.reduce((sum, record) => sum + record.amount, 0),
      totalPenalties: filteredRecords.reduce((sum, record) => sum + record.penalties, 0),
      totalInterest: filteredRecords.reduce((sum, record) => sum + record.interest, 0),
      totalAmountWithPenalties: filteredRecords.reduce((sum, record) => sum + record.totalAmount, 0),
      statusBreakdown: {
        filed: filteredRecords.filter(r => r.status === 'filed').length,
        pending: filteredRecords.filter(r => r.status === 'pending').length,
        overdue: filteredRecords.filter(r => r.status === 'overdue').length,
        exempt: filteredRecords.filter(r => r.status === 'exempt').length
      },
      taxTypeBreakdown: {},
      complianceRate: 0
    };
    
    // Calculate tax type breakdown
    filteredRecords.forEach(record => {
      if (!summary.taxTypeBreakdown[record.taxType]) {
        summary.taxTypeBreakdown[record.taxType] = {
          count: 0,
          totalAmount: 0,
          totalPenalties: 0
        };
      }
      
      summary.taxTypeBreakdown[record.taxType].count++;
      summary.taxTypeBreakdown[record.taxType].totalAmount += record.amount;
      summary.taxTypeBreakdown[record.taxType].totalPenalties += record.penalties;
    });
    
    // Calculate compliance rate
    const totalExpected = filteredRecords.length;
    const totalCompleted = summary.statusBreakdown.filed + summary.statusBreakdown.exempt;
    summary.complianceRate = totalExpected > 0 ? (totalCompleted / totalExpected * 100).toFixed(1) : 100;
    
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch compliance summary',
      message: error.message
    });
  }
});

module.exports = router;

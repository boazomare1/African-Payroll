const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const TaxCompliance = require('../models/TaxCompliance');
const Payment = require('../models/Payment');
const moment = require('moment');

class PayrollService {
  /**
   * Process payroll for a specific period
   */
  async processPayroll(periodData, options = {}) {
    try {
      const { month, year, periodType = 'monthly' } = periodData;
      
      // Get active tax configuration
      const taxConfig = await TaxCompliance.getActiveConfiguration();
      if (!taxConfig) {
        throw new Error('No active tax configuration found');
      }
      
      // Get all active employees
      const employees = await Employee.find({ 
        employmentStatus: 'active',
        isActive: true 
      });
      
      const payrollResults = [];
      
      for (const employee of employees) {
        try {
          const payroll = await this.processEmployeePayroll(
            employee, 
            periodData, 
            taxConfig, 
            options
          );
          payrollResults.push(payroll);
        } catch (error) {
          console.error(`Error processing payroll for employee ${employee.employeeId}:`, error);
          // Continue with other employees
        }
      }
      
      return {
        success: true,
        message: `Payroll processed for ${payrollResults.length} employees`,
        data: payrollResults,
        summary: await this.generatePayrollSummary(payrollResults, periodData)
      };
      
    } catch (error) {
      throw new Error(`Payroll processing failed: ${error.message}`);
    }
  }
  
  /**
   * Process payroll for a single employee
   */
  async processEmployeePayroll(employee, periodData, taxConfig, options = {}) {
    const { month, year, periodType = 'monthly' } = periodData;
    
    // Check if payroll already exists for this period
    const existingPayroll = await Payroll.findOne({
      employee: employee._id,
      'payrollPeriod.month': month,
      'payrollPeriod.year': year,
      'payrollPeriod.periodType': periodType
    });
    
    if (existingPayroll && !options.forceRecalculate) {
      return existingPayroll;
    }
    
    // Calculate working days
    const workingDays = await this.calculateWorkingDays(employee, periodData);
    
    // Calculate basic salary for the period
    const basicSalary = this.calculatePeriodSalary(employee.basicSalary, periodType, workingDays);
    
    // Calculate allowances
    const allowances = this.calculateAllowances(employee.allowances, periodType, workingDays);
    
    // Calculate overtime
    const overtime = await this.calculateOvertime(employee, periodData);
    
    // Calculate bonuses and commissions
    const bonuses = this.calculateBonuses(employee, periodData);
    const commissions = await this.calculateCommissions(employee, periodData);
    
    // Calculate gross pay
    const grossPay = basicSalary + allowances.total + overtime.amount + bonuses.total + commissions.total;
    
    // Calculate taxable income
    const taxableIncome = this.calculateTaxableIncome(
      basicSalary, 
      allowances.taxable, 
      overtime.amount, 
      bonuses.taxable, 
      commissions.taxable
    );
    
    // Calculate tax deductions
    const taxDeductions = await this.calculateTaxDeductions(taxableIncome, employee, taxConfig);
    
    // Calculate other deductions
    const otherDeductions = this.calculateOtherDeductions(employee.deductions, periodType, workingDays);
    
    // Calculate total deductions
    const totalDeductions = taxDeductions.total + otherDeductions.total;
    
    // Calculate net pay
    const netPay = grossPay - totalDeductions;
    
    // Create or update payroll record
    const payrollData = {
      payrollPeriod: {
        month,
        year,
        periodType,
        startDate: this.getPeriodStartDate(periodData),
        endDate: this.getPeriodEndDate(periodData)
      },
      employee: employee._id,
      basicSalary,
      allowances: allowances.items,
      overtime,
      bonuses: bonuses.items,
      commissions: commissions.items,
      paye: taxDeductions.paye,
      nssf: taxDeductions.nssf,
      nhif: taxDeductions.nhif,
      shif: taxDeductions.shif,
      helb: taxDeductions.helb,
      otherDeductions: otherDeductions.items,
      daysWorked: workingDays.worked,
      daysAbsent: workingDays.absent,
      leaveDays: workingDays.leave,
      unpaidLeave: workingDays.unpaidLeave,
      grossPay,
      totalDeductions,
      netPay,
      taxableIncome,
      taxRelief: employee.taxRelief || 0,
      personalRelief: employee.personalRelief || 2400,
      taxBands: taxDeductions.bands,
      kraCompliant: taxDeductions.kraCompliant,
      nssfCompliant: taxDeductions.nssfCompliant,
      nhifCompliant: taxDeductions.nhifCompliant,
      shifCompliant: taxDeductions.shifCompliant,
      paymentMethod: employee.mobileMoney.provider !== 'none' ? employee.mobileMoney.provider : 'bank',
      status: 'draft',
      createdBy: options.userId || employee._id
    };
    
    if (existingPayroll) {
      Object.assign(existingPayroll, payrollData);
      existingPayroll.updatedBy = options.userId;
      await existingPayroll.save();
      return existingPayroll;
    } else {
      const payroll = new Payroll(payrollData);
      await payroll.save();
      return payroll;
    }
  }
  
  /**
   * Calculate working days for the period
   */
  async calculateWorkingDays(employee, periodData) {
    const { month, year, periodType = 'monthly' } = periodData;
    
    // This would typically integrate with attendance system
    // For now, using basic calculation
    const startDate = this.getPeriodStartDate(periodData);
    const endDate = this.getPeriodEndDate(periodData);
    
    let totalDays = 0;
    let workingDays = 0;
    let currentDate = moment(startDate);
    
    while (currentDate.isSameOrBefore(endDate)) {
      totalDays++;
      
      // Skip weekends (Saturday = 6, Sunday = 0)
      if (currentDate.day() !== 0 && currentDate.day() !== 6) {
        workingDays++;
      }
      
      currentDate.add(1, 'day');
    }
    
    // For now, assuming employee worked all working days
    // In real implementation, this would check attendance records
    const worked = workingDays;
    const absent = 0;
    const leave = 0;
    const unpaidLeave = 0;
    
    return { total: totalDays, worked, absent, leave, unpaidLeave };
  }
  
  /**
   * Calculate period salary based on frequency
   */
  calculatePeriodSalary(annualSalary, periodType, workingDays) {
    const { worked } = workingDays;
    
    switch (periodType) {
      case 'daily':
        return (annualSalary / 365) * worked;
      case 'weekly':
        return (annualSalary / 52) * (worked / 5);
      case 'bi-weekly':
        return (annualSalary / 26) * (worked / 10);
      case 'monthly':
        return (annualSalary / 12) * (worked / 22);
      default:
        return annualSalary / 12;
    }
  }
  
  /**
   * Calculate allowances for the period
   */
  calculateAllowances(allowances, periodType, workingDays) {
    const { worked } = workingDays;
    let total = 0;
    let taxable = 0;
    const items = [];
    
    for (const allowance of allowances) {
      let amount = 0;
      
      switch (allowance.frequency) {
        case 'monthly':
          amount = allowance.amount;
          break;
        case 'annually':
          amount = allowance.amount / 12;
          break;
        case 'one-time':
          amount = allowance.amount;
          break;
      }
      
      // Adjust for working days if needed
      if (periodType === 'daily' || periodType === 'weekly') {
        amount = (amount / 22) * worked;
      }
      
      total += amount;
      if (allowance.taxable) {
        taxable += amount;
      }
      
      items.push({
        name: allowance.name,
        amount: Math.round(amount),
        taxable: allowance.taxable,
        description: allowance.description
      });
    }
    
    return { total: Math.round(total), taxable: Math.round(taxable), items };
  }
  
  /**
   * Calculate overtime for the period
   */
  async calculateOvertime(employee, periodData) {
    // This would integrate with attendance/time tracking system
    // For now, returning default values
    return {
      hours: 0,
      rate: employee.basicSalary / (22 * 8), // Hourly rate based on basic salary
      amount: 0
    };
  }
  
  /**
   * Calculate bonuses for the period
   */
  calculateBonuses(employee, periodData) {
    // This would check for bonus criteria and calculate accordingly
    // For now, returning empty array
    return {
      total: 0,
      taxable: 0,
      items: []
    };
  }
  
  /**
   * Calculate commissions for the period
   */
  async calculateCommissions(employee, periodData) {
    // This would integrate with sales/performance system
    // For now, returning empty array
    return {
      total: 0,
      taxable: 0,
      items: []
    };
  }
  
  /**
   * Calculate taxable income
   */
  calculateTaxableIncome(basicSalary, taxableAllowances, overtime, taxableBonuses, taxableCommissions) {
    return basicSalary + taxableAllowances + overtime + taxableBonuses + taxableCommissions;
  }
  
  /**
   * Calculate all tax deductions
   */
  async calculateTaxDeductions(taxableIncome, employee, taxConfig) {
    // Calculate PAYE
    const paye = taxConfig.calculatePAYE(taxableIncome);
    
    // Calculate NSSF
    const nssf = taxConfig.calculateNSSF(employee.basicSalary);
    
    // Calculate NHIF
    const nhif = taxConfig.calculateNHIF(employee.basicSalary);
    
    // Calculate SHIF
    const shif = taxConfig.calculateSHIF(employee.basicSalary);
    
    // Calculate HELB
    const helb = taxConfig.calculateHELB(employee.basicSalary);
    
    // Calculate Housing Levy
    const housingLevy = taxConfig.calculateHousingLevy(employee.basicSalary);
    
    // Calculate tax bands for reporting
    const bands = this.calculateTaxBands(taxableIncome, taxConfig);
    
    const total = paye + nssf + nhif + shif + helb + housingLevy;
    
    return {
      paye: Math.round(paye),
      nssf: Math.round(nssf),
      nhif: Math.round(nhif),
      shif: Math.round(shif),
      helb: Math.round(helb),
      housingLevy: Math.round(housingLevy),
      total: Math.round(total),
      bands,
      kraCompliant: true,
      nssfCompliant: true,
      nhifCompliant: true,
      shifCompliant: true
    };
  }
  
  /**
   * Calculate tax bands for reporting
   */
  calculateTaxBands(taxableIncome, taxConfig) {
    const bands = [];
    
    for (const band of taxConfig.payeBands) {
      if (taxableIncome > band.minAmount) {
        const maxAmount = band.maxAmount || Infinity;
        const taxableInBand = Math.min(taxableIncome - band.minAmount, maxAmount - band.minAmount);
        const taxAmount = (taxableInBand * band.rate) / 100;
        
        bands.push({
          band: band.band,
          rate: band.rate,
          amount: Math.round(taxAmount),
          taxableAmount: Math.round(taxableInBand)
        });
      }
    }
    
    return bands;
  }
  
  /**
   * Calculate other deductions
   */
  calculateOtherDeductions(deductions, periodType, workingDays) {
    let total = 0;
    const items = [];
    
    for (const deduction of deductions) {
      let amount = 0;
      
      if (deduction.percentage) {
        // Percentage-based deduction
        amount = (deduction.amount * deduction.percentage) / 100;
      } else {
        // Fixed amount deduction
        amount = deduction.amount;
      }
      
      // Adjust for frequency
      switch (deduction.frequency) {
        case 'monthly':
          break; // Already monthly
        case 'annually':
          amount = amount / 12;
          break;
        case 'one-time':
          amount = amount;
          break;
      }
      
      total += amount;
      items.push({
        name: deduction.name,
        amount: Math.round(amount),
        description: deduction.description
      });
    }
    
    return { total: Math.round(total), items };
  }
  
  /**
   * Get period start date
   */
  getPeriodStartDate(periodData) {
    const { month, year, periodType = 'monthly' } = periodData;
    
    switch (periodType) {
      case 'daily':
        return moment().startOf('day').toDate();
      case 'weekly':
        return moment().startOf('week').toDate();
      case 'bi-weekly':
        return moment().startOf('week').toDate();
      case 'monthly':
        return moment(`${year}-${month.toString().padStart(2, '0')}-01`).toDate();
      default:
        return moment(`${year}-${month.toString().padStart(2, '0')}-01`).toDate();
    }
  }
  
  /**
   * Get period end date
   */
  getPeriodEndDate(periodData) {
    const { month, year, periodType = 'monthly' } = periodData;
    
    switch (periodType) {
      case 'daily':
        return moment().endOf('day').toDate();
      case 'weekly':
        return moment().endOf('week').toDate();
      case 'bi-weekly':
        return moment().add(1, 'week').endOf('week').toDate();
      case 'monthly':
        return moment(`${year}-${month.toString().padStart(2, '0')}-01`).endOf('month').toDate();
      default:
        return moment(`${year}-${month.toString().padStart(2, '0')}-01`).endOf('month').toDate();
    }
  }
  
  /**
   * Generate payroll summary
   */
  async generatePayrollSummary(payrolls, periodData) {
    const summary = {
      period: periodData,
      totalEmployees: payrolls.length,
      totalGrossPay: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      totalPAYE: 0,
      totalNSSF: 0,
      totalNHIF: 0,
      totalSHIF: 0,
      totalHELB: 0,
      byDepartment: {},
      compliance: {
        kra: 0,
        nssf: 0,
        nhif: 0,
        shif: 0
      }
    };
    
    for (const payroll of payrolls) {
      summary.totalGrossPay += payroll.grossPay;
      summary.totalDeductions += payroll.totalDeductions;
      summary.totalNetPay += payroll.netPay;
      summary.totalPAYE += payroll.paye;
      summary.totalNSSF += payroll.nssf;
      summary.totalNHIF += payroll.nhif;
      summary.totalSHIF += payroll.shif;
      summary.totalHELB += payroll.helb;
      
      // Count by department
      const employee = await Employee.findById(payroll.employee);
      if (employee) {
        const dept = employee.department;
        if (!summary.byDepartment[dept]) {
          summary.byDepartment[dept] = {
            count: 0,
            grossPay: 0,
            netPay: 0
          };
        }
        summary.byDepartment[dept].count++;
        summary.byDepartment[dept].grossPay += payroll.grossPay;
        summary.byDepartment[dept].netPay += payroll.netPay;
      }
      
      // Count compliance
      if (payroll.kraCompliant) summary.compliance.kra++;
      if (payroll.nssfCompliant) summary.compliance.nssf++;
      if (payroll.nhifCompliant) summary.compliance.nhif++;
      if (payroll.shifCompliant) summary.compliance.shif++;
    }
    
    // Round all amounts
    summary.totalGrossPay = Math.round(summary.totalGrossPay);
    summary.totalDeductions = Math.round(summary.totalDeductions);
    summary.totalNetPay = Math.round(summary.totalNetPay);
    summary.totalPAYE = Math.round(summary.totalPAYE);
    summary.totalNSSF = Math.round(summary.totalNSSF);
    summary.totalNHIF = Math.round(summary.totalNHIF);
    summary.totalSHIF = Math.round(summary.totalSHIF);
    summary.totalHELB = Math.round(summary.totalHELB);
    
    return summary;
  }
  
  /**
   * Approve payroll for processing
   */
  async approvePayroll(payrollId, userId) {
    const payroll = await Payroll.findById(payrollId);
    if (!payroll) {
      throw new Error('Payroll not found');
    }
    
    payroll.status = 'approved';
    payroll.approvedBy = userId;
    payroll.approvedAt = new Date();
    payroll.updatedBy = userId;
    
    await payroll.save();
    return payroll;
  }
  
  /**
   * Process approved payroll
   */
  async processApprovedPayroll(payrollId, userId) {
    const payroll = await Payroll.findById(payrollId);
    if (!payroll) {
      throw new Error('Payroll not found');
    }
    
    if (payroll.status !== 'approved') {
      throw new Error('Payroll must be approved before processing');
    }
    
    // Create payment record
    const payment = new Payment({
      paymentId: Payment.generatePaymentId(),
      payroll: payroll._id,
      employee: payroll.employee,
      amount: payroll.netPay,
      currency: 'KES',
      paymentMethod: payroll.paymentMethod,
      status: 'pending',
      createdBy: userId
    });
    
    await payment.save();
    
    // Update payroll status
    payroll.status = 'processed';
    payroll.processedBy = userId;
    payroll.processedAt = new Date();
    payroll.updatedBy = userId;
    
    await payroll.save();
    
    return { payroll, payment };
  }
}

module.exports = new PayrollService(); 
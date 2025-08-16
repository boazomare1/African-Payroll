# 🗄️ Entity Relationship Diagram (ERD)

## Database Schema Overview

The African Payroll Management System uses a MongoDB NoSQL database with the following core entities and relationships.

## 📊 Core Entities

### 1. Users
**Purpose**: System authentication and role-based access control

**Fields**:
- `_id` (ObjectId) - Primary key
- `username` (String) - Unique username
- `email` (String) - Unique email address
- `firstName` (String) - User's first name
- `lastName` (String) - User's last name
- `password` (String) - Hashed password
- `role` (Enum) - User role (super-admin, admin, hr-manager, payroll-officer, accountant, employee, viewer)
- `permissions` (Array) - Module-based permissions
- `department` (String) - User's department
- `employeeId` (ObjectId) - Reference to Employee (if applicable)
- `isActive` (Boolean) - Account status
- `twoFactorEnabled` (Boolean) - 2FA status
- `preferences` (Object) - User preferences
- `createdAt` (Date) - Account creation date
- `updatedAt` (Date) - Last update date

**Indexes**:
- `username` (unique)
- `email` (unique)
- `role`
- `department`
- `isActive`

### 2. Employees
**Purpose**: Comprehensive employee information and payroll data

**Fields**:
- `_id` (ObjectId) - Primary key
- `employeeId` (String) - Unique employee identifier
- `firstName` (String) - Employee's first name
- `lastName` (String) - Employee's last name
- `nationalId` (String) - National ID number
- `kraPin` (String) - KRA PIN number
- `email` (String) - Employee email
- `phoneNumber` (String) - Contact number
- `employmentType` (Enum) - permanent, contract, casual, intern, gig
- `employmentStatus` (Enum) - active, inactive, terminated, resigned, retired
- `department` (String) - Employee department
- `position` (String) - Job position
- `basicSalary` (Number) - Annual basic salary
- `payFrequency` (Enum) - daily, weekly, bi-weekly, monthly
- `bankAccount` (Object) - Bank details
- `mobileMoney` (Object) - Mobile money details
- `allowances` (Array) - Salary allowances
- `deductions` (Array) - Salary deductions
- `leaveBalance` (Object) - Leave entitlements
- `supervisor` (ObjectId) - Reference to supervisor
- `createdBy` (ObjectId) - Reference to User who created
- `createdAt` (Date) - Record creation date
- `updatedAt` (Date) - Last update date

**Indexes**:
- `employeeId` (unique)
- `nationalId` (unique)
- `email` (unique)
- `department`
- `employmentStatus`
- `supervisor`

**Virtual Fields**:
- `fullName` - Computed from firstName + lastName
- `age` - Computed from dateOfBirth

### 3. Payroll
**Purpose**: Monthly payroll calculations and processing

**Fields**:
- `_id` (ObjectId) - Primary key
- `payrollPeriod` (Object) - Period information
  - `month` (Number) - Month (1-12)
  - `year` (Number) - Year
  - `periodType` (Enum) - daily, weekly, bi-weekly, monthly
  - `startDate` (Date) - Period start
  - `endDate` (Date) - Period end
- `employee` (ObjectId) - Reference to Employee
- `basicSalary` (Number) - Period basic salary
- `allowances` (Array) - Period allowances
- `overtime` (Object) - Overtime calculations
- `bonuses` (Array) - Period bonuses
- `commissions` (Array) - Period commissions
- `paye` (Number) - PAYE tax amount
- `nssf` (Number) - NSSF contribution
- `nhif` (Number) - NHIF contribution
- `shif` (Number) - SHIF contribution
- `helb` (Number) - HELB deduction
- `grossPay` (Number) - Total gross pay
- `totalDeductions` (Number) - Total deductions
- `netPay` (Number) - Net pay after deductions
- `taxableIncome` (Number) - Taxable income amount
- `taxBands` (Array) - Tax band breakdown
- `status` (Enum) - draft, pending-approval, approved, processed, cancelled
- `paymentMethod` (Enum) - bank, mpesa, airtel-money, t-kash, cash
- `payslipGenerated` (Boolean) - Payslip status
- `approvedBy` (ObjectId) - Reference to User who approved
- `processedBy` (ObjectId) - Reference to User who processed
- `createdBy` (ObjectId) - Reference to User who created
- `createdAt` (Date) - Record creation date
- `updatedAt` (Date) - Last update date

**Indexes**:
- `payrollPeriod.month` + `payrollPeriod.year`
- `employee` + `payrollPeriod.month` + `payrollPeriod.year` + `payrollPeriod.periodType` (unique compound)
- `status`
- `paymentStatus`
- `createdAt`

**Virtual Fields**:
- `totalEarnings` - Computed from basicSalary + allowances + overtime + bonuses + commissions
- `totalTaxableIncome` - Computed from taxable components

### 4. TaxCompliance
**Purpose**: Kenyan tax rules, rates, and compliance configuration

**Fields**:
- `_id` (ObjectId) - Primary key
- `taxYear` (Number) - Tax year (unique)
- `payeBands` (Array) - PAYE tax bands
  - `band` (String) - Band name
  - `minAmount` (Number) - Minimum amount
  - `maxAmount` (Number) - Maximum amount
  - `rate` (Number) - Tax rate percentage
- `personalRelief` (Number) - Personal relief amount
- `nssf` (Object) - NSSF rates and limits
- `nhif` (Object) - NHIF rates and bands
- `shif` (Object) - SHIF rates and limits
- `helb` (Object) - HELB rates and limits
- `housingLevy` (Object) - Housing levy rates
- `taxReliefs` (Array) - Available tax reliefs
- `deadlines` (Object) - Compliance deadlines
- `kraIntegration` (Object) - KRA API settings
- `isActive` (Boolean) - Active configuration
- `source` (Enum) - manual, kra-api, government-gazette
- `createdBy` (ObjectId) - Reference to User who created
- `createdAt` (Date) - Record creation date
- `updatedAt` (Date) - Last update date

**Indexes**:
- `taxYear` (unique)
- `isActive`
- `createdAt`

**Methods**:
- `calculatePAYE(taxableIncome)` - Calculate PAYE tax
- `calculateNSSF(basicSalary)` - Calculate NSSF contribution
- `calculateNHIF(basicSalary)` - Calculate NHIF contribution
- `calculateSHIF(basicSalary)` - Calculate SHIF contribution
- `calculateHELB(basicSalary)` - Calculate HELB deduction

### 5. Payments
**Purpose**: Salary disbursement tracking and payment processing

**Fields**:
- `_id` (ObjectId) - Primary key
- `paymentId` (String) - Unique payment identifier
- `payroll` (ObjectId) - Reference to Payroll
- `employee` (ObjectId) - Reference to Employee
- `amount` (Number) - Payment amount
- `currency` (String) - Payment currency
- `paymentMethod` (Enum) - bank, mpesa, airtel-money, t-kash, cash
- `bankDetails` (Object) - Bank transfer details
- `mobileMoneyDetails` (Object) - Mobile money details
- `status` (Enum) - pending, processing, completed, failed, cancelled
- `transactionId` (String) - External transaction ID
- `processingFee` (Number) - Processing fee
- `gatewayFee` (Number) - Gateway fee
- `netAmount` (Number) - Net amount after fees
- `batchId` (String) - Batch processing ID
- `retryCount` (Number) - Retry attempts
- `notificationSent` (Boolean) - Notification status
- `complianceChecks` (Object) - Compliance verification
- `createdBy` (ObjectId) - Reference to User who created
- `processedBy` (ObjectId) - Reference to User who processed
- `createdAt` (Date) - Record creation date
- `updatedAt` (Date) - Last update date

**Indexes**:
- `paymentId` (unique)
- `employee`
- `payroll`
- `status`
- `paymentMethod`
- `batchId`
- `createdAt`

**Virtual Fields**:
- `statusDescription` - Human-readable status
- `paymentMethodDescription` - Human-readable method

**Methods**:
- `calculateNetAmount()` - Calculate net amount
- `canRetry()` - Check if payment can be retried
- `incrementRetry()` - Increment retry count

## 🔗 Entity Relationships

### One-to-Many Relationships

```
Users (1) ──► (Many) Employees
Users (1) ──► (Many) Payroll
Users (1) ──► (Many) Payments
Users (1) ──► (Many) TaxCompliance

Employees (1) ──► (Many) Payroll
Employees (1) ──► (Many) Payments
Employees (1) ──► (Many) Employees (supervisor relationship)

Payroll (1) ──► (Many) Payments
```

### Many-to-Many Relationships

```
Employees ←──► Departments (through department field)
Users ←──► Permissions (through permissions array)
```

### Self-Referential Relationships

```
Employees (1) ──► (Many) Employees (supervisor hierarchy)
```

## 📋 Database Constraints

### Unique Constraints
- `Users.username` - Username must be unique
- `Users.email` - Email must be unique
- `Employees.employeeId` - Employee ID must be unique
- `Employees.nationalId` - National ID must be unique
- `Employees.email` - Employee email must be unique
- `Payroll.employee + payrollPeriod` - One payroll per employee per period
- `TaxCompliance.taxYear` - One configuration per tax year
- `Payments.paymentId` - Payment ID must be unique

### Required Fields
- All primary identifiers
- Critical business fields (salary, tax information)
- Audit fields (createdBy, createdAt)

### Validation Rules
- Email format validation
- Phone number format validation
- Salary ranges (positive numbers)
- Tax rate ranges (0-100%)
- Date validations (hire date, termination date)

## 🗂️ Data Access Patterns

### Common Queries

1. **Employee Lookup**
   ```javascript
   // Find employee by ID with supervisor info
   Employee.findById(id).populate('supervisor')
   
   // Find employees by department
   Employee.find({ department, employmentStatus: 'active' })
   
   // Search employees by name or ID
   Employee.find({
     $or: [
       { firstName: { $regex: search, $options: 'i' } },
       { lastName: { $regex: search, $options: 'i' } },
       { employeeId: { $regex: search, $options: 'i' } }
     ]
   })
   ```

2. **Payroll Processing**
   ```javascript
   // Get payroll for specific period
   Payroll.find({
     'payrollPeriod.month': month,
     'payrollPeriod.year': year,
     'payrollPeriod.periodType': periodType
   })
   
   // Get employee payroll history
   Payroll.find({ employee: employeeId })
     .sort({ 'payrollPeriod.year': -1, 'payrollPeriod.month': -1 })
   ```

3. **Payment Tracking**
   ```javascript
   // Get pending payments
   Payment.find({ status: 'pending' })
   
   // Get payments by batch
   Payment.find({ batchId: batchId })
   
   // Get employee payment history
   Payment.find({ employee: employeeId })
     .sort({ createdAt: -1 })
   ```

4. **Compliance Reporting**
   ```javascript
   // Get active tax configuration
   TaxCompliance.findOne({ isActive: true })
   
   // Get compliance status for period
   Payroll.aggregate([
     { $match: { 'payrollPeriod.month': month, 'payrollPeriod.year': year } },
     { $group: {
       _id: null,
       kraCompliant: { $avg: { $cond: ['$kraCompliant', 1, 0] } },
       nssfCompliant: { $avg: { $cond: ['$nssfCompliant', 1, 0] } },
       nhifCompliant: { $avg: { $cond: ['$nhifCompliant', 1, 0] } }
     }}
   ])
   ```

## 🔄 Data Flow

### Payroll Processing Flow
1. **Employee Data** → **Payroll Calculation** → **Tax Compliance** → **Payment Processing**
2. **User Action** → **Audit Log** → **Status Update** → **Notification**

### Compliance Flow
1. **Tax Rules Update** → **Configuration Update** → **Payroll Recalculation** → **Report Generation**

### Payment Flow
1. **Payroll Approval** → **Payment Creation** → **Gateway Processing** → **Status Update** → **Notification**

## 📊 Performance Considerations

### Indexing Strategy
- **Compound indexes** for multi-field queries
- **Covered indexes** for frequently accessed fields
- **Text indexes** for search functionality
- **TTL indexes** for temporary data

### Query Optimization
- **Aggregation pipelines** for complex calculations
- **Projection** to limit returned fields
- **Pagination** for large result sets
- **Caching** for frequently accessed data

### Data Archiving
- **Archive old payroll records** after retention period
- **Archive completed payments** after reconciliation
- **Maintain audit trail** for compliance requirements

## 🔒 Security Considerations

### Data Encryption
- **Sensitive fields** encrypted at rest
- **API communication** over HTTPS
- **Database connections** encrypted

### Access Control
- **Field-level security** based on user role
- **Row-level security** based on department access
- **Audit logging** for all data modifications

### Compliance
- **GDPR compliance** for personal data
- **Local regulations** for financial data
- **Industry standards** for payroll data 
# 🚀 African Payroll System - API Documentation

## 📋 **Overview**
This document provides comprehensive API documentation for testing the African Payroll System backend APIs using Postman.

**Base URL**: `http://localhost:5000`
**Authentication**: JWT Bearer Token (for protected routes)

---

## 🔐 **Authentication APIs**

### **1. User Login**
- **Endpoint**: `POST /api/auth/login`
- **Description**: Authenticate user and get JWT token
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "email": "admin@africanpayroll.com",
  "password": "admin123"
}
```
- **Response**: JWT token for subsequent API calls

### **2. Get Demo Credentials**
- **Endpoint**: `GET /api/auth/demo`
- **Description**: Get demo user credentials
- **Response**: Demo user email and password

---

## 👥 **Employee Management APIs**

### **1. Get All Employees**
- **Endpoint**: `GET /api/employees`
- **Description**: Retrieve all employees with pagination and filtering
- **Query Parameters**:
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 10)
  - `search` (optional): Search by name, email, or employee ID
  - `department` (optional): Filter by department
  - `status` (optional): Filter by status (active, inactive, terminated)
  - `sortBy` (optional): Sort field (default: firstName)
  - `sortOrder` (optional): Sort order (asc, desc)

**Example Request**:
```
GET /api/employees?page=1&limit=5&department=Engineering&sortBy=salary&sortOrder=desc
```

**Response**:
```json
{
  "success": true,
  "data": {
    "employees": [...],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalEmployees": 2,
      "limit": 5
    },
    "filters": {
      "departments": ["Engineering", "Finance"],
      "statuses": ["active", "inactive", "terminated"]
    }
  }
}
```

### **2. Get Employee by ID**
- **Endpoint**: `GET /api/employees/:id`
- **Description**: Retrieve specific employee details
- **Path Parameter**: `id` - Employee ID

### **3. Create New Employee**
- **Endpoint**: `POST /api/employees`
- **Description**: Add new employee to the system
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "firstName": "Alice",
  "lastName": "Johnson",
  "email": "alice.johnson@company.com",
  "phone": "+254700123458",
  "dateOfBirth": "1992-08-15",
  "hireDate": "2024-01-01",
  "department": "Marketing",
  "position": "Marketing Manager",
  "salary": 180000,
  "basicSalary": 150000,
  "allowances": 30000,
  "bankAccount": {
    "bankName": "Co-op Bank",
    "accountNumber": "1122334455",
    "branchCode": "COOP001"
  },
  "taxInfo": {
    "pin": "C112233445D",
    "nssfNumber": "NSSF789012",
    "nhifNumber": "NHIF789012"
  }
}
```

### **4. Update Employee**
- **Endpoint**: `PUT /api/employees/:id`
- **Description**: Update existing employee information
- **Path Parameter**: `id` - Employee ID
- **Body**: Partial employee data to update

### **5. Delete Employee**
- **Endpoint**: `DELETE /api/employees/:id`
- **Description**: Remove employee from system
- **Path Parameter**: `id` - Employee ID

### **6. Update Employee Status**
- **Endpoint**: `PATCH /api/employees/:id/status`
- **Description**: Change employee status
- **Path Parameter**: `id` - Employee ID
- **Body**:
```json
{
  "status": "inactive"
}
```

### **7. Get Department Statistics**
- **Endpoint**: `GET /api/employees/departments/stats`
- **Description**: Get employee count and salary statistics by department

---

## 💰 **Payroll Processing APIs**

### **1. Get All Payrolls**
- **Endpoint**: `GET /api/payroll`
- **Description**: Retrieve all payroll records
- **Query Parameters**:
  - `period` (optional): Payroll period
  - `status` (optional): Payroll status (generated, approved, processed, paid)
  - `page` (optional): Page number
  - `limit` (optional): Items per page

### **2. Get Payroll Periods**
- **Endpoint**: `GET /api/payroll/periods`
- **Description**: Get available payroll periods

### **3. Generate Payroll**
- **Endpoint**: `POST /api/payroll/generate`
- **Description**: Generate new payroll for a period
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "period": "2024-08",
  "month": 8,
  "year": 2024,
  "employees": [
    {
      "id": "emp-001",
      "firstName": "John",
      "lastName": "Doe",
      "basicSalary": 120000,
      "allowances": 30000
    }
  ]
}
```

**Response**: Complete payroll with tax calculations, deductions, and net salaries

### **4. Get Payroll by ID**
- **Endpoint**: `GET /api/payroll/:id`
- **Description**: Retrieve specific payroll details
- **Path Parameter**: `id` - Payroll ID

### **5. Update Payroll Status**
- **Endpoint**: `PATCH /api/payroll/:id/status`
- **Description**: Change payroll status
- **Body**:
```json
{
  "status": "approved"
}
```

### **6. Generate Employee Payslip**
- **Endpoint**: `GET /api/payroll/:id/payslip/:employeeId`
- **Description**: Get payslip for specific employee
- **Path Parameters**: 
  - `id` - Payroll ID
  - `employeeId` - Employee ID

### **7. Get Tax Summary**
- **Endpoint**: `GET /api/payroll/tax-summary`
- **Description**: Get tax breakdown for a period
- **Query Parameter**: `period` - Payroll period

---

## 📊 **Compliance Management APIs**

### **1. Get Compliance Overview**
- **Endpoint**: `GET /api/compliance`
- **Description**: Get compliance dashboard with current deadlines and statistics

### **2. Get Tax Rates**
- **Endpoint**: `GET /api/compliance/tax-rates`
- **Description**: Retrieve current tax rates and rules
- **Query Parameters**:
  - `year` (optional): Tax year
  - `taxType` (optional): Type of tax (PAYE, NSSF, NHIF, etc.)

### **3. Get Compliance Deadlines**
- **Endpoint**: `GET /api/compliance/deadlines`
- **Description**: Get upcoming and overdue compliance deadlines
- **Query Parameters**:
  - `year` (optional): Year
  - `month` (optional): Month
  - `status` (optional): Deadline status

### **4. Record Compliance Filing**
- **Endpoint**: `POST /api/compliance/record`
- **Description**: Record tax filing compliance
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "taxType": "PAYE",
  "period": "2024-08",
  "month": 8,
  "year": 2024,
  "filingDate": "2024-09-20",
  "dueDate": "2024-09-20",
  "amount": 45000,
  "status": "filed",
  "notes": "PAYE filed on time"
}
```

### **5. Get Compliance Records**
- **Endpoint**: `GET /api/compliance/records`
- **Description**: Retrieve compliance filing records
- **Query Parameters**:
  - `taxType` (optional): Type of tax
  - `year` (optional): Year
  - `month` (optional): Month
  - `status` (optional): Filing status
  - `page` (optional): Page number
  - `limit` (optional): Items per page

### **6. Get Compliance Record by ID**
- **Endpoint**: `GET /api/compliance/records/:id`
- **Description**: Get specific compliance record
- **Path Parameter**: `id` - Record ID

### **7. Update Compliance Record**
- **Endpoint**: `PUT /api/compliance/records/:id`
- **Description**: Update compliance record
- **Path Parameter**: `id` - Record ID

### **8. Get Compliance Summary**
- **Endpoint**: `GET /api/compliance/summary`
- **Description**: Get compliance statistics and breakdown
- **Query Parameters**:
  - `year` (optional): Year
  - `month` (optional): Month

---

## 🧪 **Postman Testing Scenarios**

### **Scenario 1: Complete Employee Lifecycle**
1. Create new employee
2. Get employee details
3. Update employee information
4. Generate payroll for employee
5. Update payroll status
6. Generate payslip
7. Update employee status to inactive

### **Scenario 2: Payroll Processing Workflow**
1. Get all employees
2. Generate payroll for a period
3. Review payroll calculations
4. Approve payroll
5. Process payroll
6. Mark as paid
7. Generate tax summary

### **Scenario 3: Compliance Management**
1. Get compliance overview
2. Check tax rates
3. Review compliance deadlines
4. Record tax filing
5. Update compliance record
6. Get compliance summary

### **Scenario 4: Advanced Filtering and Search**
1. Search employees by name
2. Filter by department
3. Sort by salary
4. Paginate results
5. Filter payrolls by status
6. Filter compliance records by tax type

---

## 📝 **Sample Test Data**

### **Employee Creation Examples**
```json
{
  "firstName": "Sarah",
  "lastName": "Wilson",
  "email": "sarah.wilson@company.com",
  "department": "HR",
  "position": "HR Manager",
  "salary": 200000,
  "basicSalary": 170000,
  "allowances": 30000
}
```

### **Payroll Generation Example**
```json
{
  "period": "2024-08",
  "month": 8,
  "year": 2024,
  "employees": [
    {
      "id": "emp-001",
      "firstName": "John",
      "lastName": "Doe",
      "basicSalary": 120000,
      "allowances": 30000
    },
    {
      "id": "emp-002",
      "firstName": "Jane",
      "lastName": "Smith",
      "basicSalary": 100000,
      "allowances": 20000
    }
  ]
}
```

### **Compliance Filing Example**
```json
{
  "taxType": "NSSF",
  "period": "2024-08",
  "month": 8,
  "year": 2024,
  "filingDate": "2024-09-15",
  "dueDate": "2024-09-15",
  "amount": 12960,
  "status": "filed",
  "notes": "NSSF contributions filed on time"
}
```

---

## 🔧 **Testing Tips**

1. **Start with Authentication**: Always login first to get JWT token
2. **Use Realistic Data**: Use realistic Kenyan salary ranges and tax amounts
3. **Test Error Cases**: Try invalid data, missing fields, and edge cases
4. **Check Response Format**: Verify all responses follow the success/error pattern
5. **Test Pagination**: Use different page sizes and verify pagination works
6. **Validate Calculations**: Verify tax calculations match Kenyan tax rules
7. **Test Status Transitions**: Ensure status updates work correctly

---

## 📊 **Expected Response Format**

All successful API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful" // for POST/PUT operations
}
```

Error responses follow this format:
```json
{
  "success": false,
  "error": "Error description",
  "message": "Detailed error message"
}
```

---

## 🚀 **Ready to Test!**

Your African Payroll System backend is now fully equipped with comprehensive APIs for:
- ✅ Employee Management (CRUD operations)
- ✅ Payroll Processing (with Kenyan tax calculations)
- ✅ Compliance Management (tax filing and deadlines)
- ✅ Advanced filtering and search
- ✅ Pagination and sorting
- ✅ Error handling and validation

**Start testing with Postman and let me know how it goes!** 🎯 
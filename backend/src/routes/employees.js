const express = require('express');
const router = express.Router();

// In-memory employee storage for demo mode
let employees = [
  {
    id: 'emp-001',
    employeeId: 'EMP001',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@company.com',
    phone: '+254700123456',
    dateOfBirth: '1990-05-15',
    hireDate: '2023-01-15',
    department: 'Engineering',
    position: 'Senior Developer',
    salary: 150000,
    basicSalary: 120000,
    allowances: 30000,
    bankAccount: {
      bankName: 'Equity Bank',
      accountNumber: '1234567890',
      branchCode: 'EQ001'
    },
    taxInfo: {
      pin: 'A123456789B',
      nssfNumber: 'NSSF123456',
      nhifNumber: 'NHIF123456'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'emp-002',
    employeeId: 'EMP002',
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane.smith@company.com',
    phone: '+254700123457',
    dateOfBirth: '1988-12-20',
    hireDate: '2023-03-01',
    department: 'Finance',
    position: 'Accountant',
    salary: 120000,
    basicSalary: 100000,
    allowances: 20000,
    bankAccount: {
      bankName: 'KCB Bank',
      accountNumber: '0987654321',
      branchCode: 'KCB001'
    },
    taxInfo: {
      pin: 'B987654321A',
      nssfNumber: 'NSSF654321',
      nhifNumber: 'NHIF654321'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Helper function to generate unique ID
const generateId = () => `emp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Helper function to generate employee ID
const generateEmployeeId = () => {
  const count = employees.length + 1;
  return `EMP${count.toString().padStart(3, '0')}`;
};

// GET /api/employees - Get all employees with pagination and filtering
router.get('/', (req, res) => {
  try {
    const { page = 1, limit = 10, search, department, status, sortBy = 'firstName', sortOrder = 'asc' } = req.query;
    
    let filteredEmployees = [...employees];
    
    // Search functionality
    if (search) {
      const searchLower = search.toLowerCase();
      filteredEmployees = filteredEmployees.filter(emp => 
        emp.firstName.toLowerCase().includes(searchLower) ||
        emp.lastName.toLowerCase().includes(searchLower) ||
        emp.email.toLowerCase().includes(searchLower) ||
        emp.employeeId.toLowerCase().includes(searchLower)
      );
    }
    
    // Department filter
    if (department) {
      filteredEmployees = filteredEmployees.filter(emp => emp.department === department);
    }
    
    // Status filter
    if (status) {
      filteredEmployees = filteredEmployees.filter(emp => emp.status === status);
    }
    
    // Sorting
    filteredEmployees.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      
      if (sortOrder === 'desc') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);
    
    // Get unique departments for filter options
    const departments = [...new Set(employees.map(emp => emp.department))];
    
    res.json({
      success: true,
      data: {
        employees: paginatedEmployees,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredEmployees.length / limit),
          totalEmployees: filteredEmployees.length,
          limit: parseInt(limit)
        },
        filters: {
          departments,
          statuses: ['active', 'inactive', 'terminated']
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch employees',
      message: error.message
    });
  }
});

// GET /api/employees/:id - Get employee by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const employee = employees.find(emp => emp.id === id);
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    res.json({
      success: true,
      data: employee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch employee',
      message: error.message
    });
  }
});

// POST /api/employees - Create new employee
router.post('/', (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      hireDate,
      department,
      position,
      salary,
      basicSalary,
      allowances,
      bankAccount,
      taxInfo
    } = req.body;
    
    // Validation
    if (!firstName || !lastName || !email || !department || !position || !salary) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        required: ['firstName', 'lastName', 'email', 'department', 'position', 'salary']
      });
    }
    
    // Check if email already exists
    const existingEmployee = employees.find(emp => emp.email === email);
    if (existingEmployee) {
      return res.status(400).json({
        success: false,
        error: 'Employee with this email already exists'
      });
    }
    
    const newEmployee = {
      id: generateId(),
      employeeId: generateEmployeeId(),
      firstName,
      lastName,
      email,
      phone: phone || '',
      dateOfBirth: dateOfBirth || '',
      hireDate: hireDate || new Date().toISOString().split('T')[0],
      department,
      position,
      salary: parseFloat(salary),
      basicSalary: parseFloat(basicSalary || salary),
      allowances: parseFloat(allowances || 0),
      bankAccount: bankAccount || {},
      taxInfo: taxInfo || {},
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    employees.push(newEmployee);
    
    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: newEmployee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to create employee',
      message: error.message
    });
  }
});

// PUT /api/employees/:id - Update employee
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    const updatedEmployee = {
      ...employees[employeeIndex],
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    
    employees[employeeIndex] = updatedEmployee;
    
    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: updatedEmployee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update employee',
      message: error.message
    });
  }
});

// DELETE /api/employees/:id - Delete employee
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    const deletedEmployee = employees.splice(employeeIndex, 1)[0];
    
    res.json({
      success: true,
      message: 'Employee deleted successfully',
      data: deletedEmployee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete employee',
      message: error.message
    });
  }
});

// PATCH /api/employees/:id/status - Update employee status
router.patch('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status || !['active', 'inactive', 'terminated'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be: active, inactive, or terminated'
      });
    }
    
    const employee = employees.find(emp => emp.id === id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    employee.status = status;
    employee.updatedAt = new Date().toISOString();
    
    res.json({
      success: true,
      message: 'Employee status updated successfully',
      data: employee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update employee status',
      message: error.message
    });
  }
});

// GET /api/employees/departments/stats - Get department statistics
router.get('/departments/stats', (req, res) => {
  try {
    const departmentStats = {};
    
    employees.forEach(emp => {
      if (!departmentStats[emp.department]) {
        departmentStats[emp.department] = {
          count: 0,
          totalSalary: 0,
          avgSalary: 0
        };
      }
      
      departmentStats[emp.department].count++;
      departmentStats[emp.department].totalSalary += emp.salary;
    });
    
    // Calculate average salaries
    Object.keys(departmentStats).forEach(dept => {
      departmentStats[dept].avgSalary = Math.round(departmentStats[dept].totalSalary / departmentStats[dept].count);
    });
    
    res.json({
      success: true,
      data: departmentStats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department statistics',
      message: error.message
    });
  }
});

module.exports = router; 
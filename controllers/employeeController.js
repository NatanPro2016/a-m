const EmployeeModel = require("../models/employeeModel"); // CommonJS

// -----------------------------
// GET /api/employees?search=&page=&limit=
// -----------------------------
async function listEmployees(req, res) {
  try {
    const search = req.query.search || "";
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const employees = await EmployeeModel.getEmployees(search, limit, offset);
    const total = await EmployeeModel.countEmployees(search);

    res.json({
      data: employees,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("Error listing employees:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// GET /api/employees/:id
// -----------------------------
async function getEmployee(req, res) {
  try {
    const id = req.params.id;
    const employee = await EmployeeModel.getEmployeeById(id);
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    res.json(employee);
  } catch (err) {
    console.error("Error fetching employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/employees
// -----------------------------
async function createEmployee(req, res) {
  try {
    const userId = req.session.user.id; // logged-in user
    const data = req.body;
    const insertId = await EmployeeModel.createEmployee(data, userId);
    res.status(201).json({ message: "Employee created", id: insertId });
  } catch (err) {
    console.error("Error creating employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// PUT /api/employees/:id
// -----------------------------
async function updateEmployee(req, res) {
  try {
    const id = req.params.id;
    const data = req.body;
    const affectedRows = await EmployeeModel.editEmployee(id, data);
    res.json({ message: "Employee updated", affectedRows });
  } catch (err) {
    console.error("Error updating employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/annual-leave
// -----------------------------
async function addAnnualLeave(req, res) {
  try {
    const { employee_id, leaveDays } = req.body;
    const userId = req.session.user.id;
    await EmployeeModel.addAnnualLeave(employee_id, leaveDays, userId);
    res.json({ message: "Annual leave added" });
  } catch (err) {
    console.error("Error adding annual leave:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/termination
// -----------------------------
async function terminateEmployee(req, res) {
  try {
    const { employee_id, reason } = req.body;
    const userId = req.session.user.id;
    await EmployeeModel.terminateEmployee(employee_id, reason, userId);
    res.json({ message: "Employee terminated" });
  } catch (err) {
    console.error("Error terminating employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/promotion
// -----------------------------
async function promoteEmployee(req, res) {
  try {
    const { employee_id, new_position_id, new_salary_id } = req.body;
    const userId = req.session.user.id;
    await EmployeeModel.promoteEmployee(employee_id, new_position_id, new_salary_id, userId);
    res.json({ message: "Employee promoted" });
  } catch (err) {
    console.error("Error promoting employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/demotion
// -----------------------------
async function demoteEmployee(req, res) {
  try {
    const { employee_id, new_position_id } = req.body;
    const userId = req.session.user.id;
    await EmployeeModel.demoteEmployee(employee_id, new_position_id, userId);
    res.json({ message: "Employee demoted" });
  } catch (err) {
    console.error("Error demoting employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// POST /api/transfer
// -----------------------------
async function transferEmployee(req, res) {
  try {
    const { employee_id, new_department_id } = req.body;
    const userId = req.session.user.id;
    await EmployeeModel.transferEmployee(employee_id, new_department_id, userId);
    res.json({ message: "Employee transferred" });
  } catch (err) {
    console.error("Error transferring employee:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// GET /api/leaves-promotions/:id
// -----------------------------
async function getLeavesPromotions(req, res) {
  try {
    const employee_id = req.params.id;
    const data = await EmployeeModel.getLeavesPromotions(employee_id);
    res.json(data);
  } catch (err) {
    console.error("Error fetching leaves/promotions:", err);
    res.status(500).json({ message: err.message });
  }
}

// -----------------------------
// Export all functions
// -----------------------------
module.exports = {
  listEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  addAnnualLeave,
  terminateEmployee,
  promoteEmployee,
  demoteEmployee,
  transferEmployee,
  getLeavesPromotions,
};

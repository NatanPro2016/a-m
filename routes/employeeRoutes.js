const express = require("express");
const EmployeeController = require("../controllers/employeeController");
const { requireLogin, requirePermission } = require("../middleware/authMiddleware");

const router = express.Router();

// -----------------------------
// EMPLOYEE MODULE ROUTES
// -----------------------------

// List employees with pagination & search
router.get(
  "/",
  requireLogin,
  requirePermission("employee","view"),
  EmployeeController.listEmployees
);

// Get employee by ID
router.get(
  "/:id",
  requireLogin,
  requirePermission("employee:view"),
  EmployeeController.getEmployee
);

// Create new employee
router.post(
  "/",
  requireLogin,
  requirePermission("employee:create"),
  EmployeeController.createEmployee
);

// Update employee
router.put(
  "/:id",
  requireLogin,
  requirePermission("employee:edit"),
  EmployeeController.updateEmployee
);

// Add annual leave
router.post(
  "/annual-leave",
  requireLogin,
  requirePermission("employee:edit"),
  EmployeeController.addAnnualLeave
);

// Terminate employee
router.post(
  "/termination",
  requireLogin,
  requirePermission("employee:approve"),
  EmployeeController.terminateEmployee
);

// Promote employee
router.post(
  "/promotion",
  requireLogin,
  requirePermission("employee:approve"),
  EmployeeController.promoteEmployee
);

// Demote employee
router.post(
  "/demotion",
  requireLogin,
  requirePermission("employee:approve"),
  EmployeeController.demoteEmployee
);

// Transfer employee
router.post(
  "/transfer",
  requireLogin,
  requirePermission("employee:approve"),
  EmployeeController.transferEmployee
);

// Get leaves and promotions
router.get(
  "/leaves-promotions/:id",
  requireLogin,
  requirePermission("employee:view"),
  EmployeeController.getLeavesPromotions
);

module.exports = router;

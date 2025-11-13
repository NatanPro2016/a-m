const db = require("../config/dbconfig");

// -----------------------------
// 1️⃣ Get Employee List (with pagination & search)
// -----------------------------
async function getEmployees(search = "", limit = 20, offset = 0) {
    const [rows] = await db
        .promise()
        .query(
            `SELECT e.*, d.name as department, p.name as position, s.name as shift_name
       FROM employee e
       LEFT JOIN department d ON e.department_id = d.id
       LEFT JOIN \`position\` p ON e.position_id = p.id
       LEFT JOIN shift s ON e.shift_id = s.id
       WHERE e.name LIKE ? OR e.personal_email LIKE ?
       LIMIT ? OFFSET ?`,
            [`%${search}%`, `%${search}%`, limit, offset]
        );
    return rows;
}

// Count employees for pagination
async function countEmployees(search = "") {
    const [[{ total }]] = await db
        .promise()
        .query(
            `SELECT COUNT(*) as total FROM employee
       WHERE name LIKE ? OR personal_email LIKE ?`,
            [`%${search}%`, `%${search}%`]
        );
    return total;
}

// -----------------------------
// 2️⃣ Get Single Employee
// -----------------------------
async function getEmployeeById(id) {
    const [rows] = await db
        .promise()
        .query(
            `SELECT e.*, d.name as department, p.name as position, s.name as shift_name
       FROM employee e
       LEFT JOIN department d ON e.department_id = d.id
       LEFT JOIN \`position\` p ON e.position_id = p.id
       LEFT JOIN shift s ON e.shift_id = s.id
       WHERE e.id = ?`,
            [id]
        );
    return rows[0];
}

// -----------------------------
// 3️⃣ Create Employee
// -----------------------------
async function createEmployee(data, created_by_user_id) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();
        const [result] = await conn.query(
            `INSERT INTO employee (name, sex, phone, department_id, position_id, amount_leave_amount, registered_by_user_id, salary_id, shift_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.name,
                data.sex || null,
                data.phone || null,
                data.department_id,
                data.position_id,
                data.amount_leave_amount || 0,
                created_by_user_id,
                data.salary_id || null,
                data.shift_id || null,
            ]
        );
        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 4️⃣ Edit Employee
// -----------------------------
async function editEmployee(id, data) {
    const fields = Object.keys(data)
        .map((k) => `${k} = ?`)
        .join(", ");
    const values = Object.values(data);
    const [result] = await db
        .promise()
        .query(`UPDATE employee SET ${fields} WHERE id = ?`, [...values, id]);
    return result;
}

// -----------------------------
// 5️⃣ Annual Leave
// -----------------------------
async function addAnnualLeave(employee_id, leaveDays, requested_by_user_id) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();

        // Subtract leave
        await conn.query(
            `UPDATE employee SET amount_leave_amount = amount_leave_amount - ? WHERE id = ?`,
            [leaveDays, employee_id]
        );

        // Log in leaves table
        await conn.query(
            `INSERT INTO leaves (employee_id, leave_type, start_date, end_date, requested_by_user_id)
       VALUES (?, 'annual', ?, ?, ?)`,
            [
                employee_id,
                new Date(),
                new Date(Date.now() + leaveDays * 86400000),
                requested_by_user_id,
            ]
        );

        // Optional status change
        await conn.query(
            `INSERT INTO change_of_status (employee_id, change_type, date_effective, requested_by_user_id)
       VALUES (?, 'leave', NOW(), ?)`,
            [employee_id, requested_by_user_id]
        );

        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 6️⃣ Termination
// -----------------------------
async function terminateEmployee(employee_id, reason, requested_by_user_id) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();

        await conn.query(
            `UPDATE employee SET current_status = 0, terminated_by_user_id = ? WHERE id = ?`,
            [requested_by_user_id, employee_id]
        );

        await conn.query(
            `INSERT INTO termination (employee_id, reason, requested_by_user_id, date)
       VALUES (?, ?, ?, NOW())`,
            [employee_id, reason, requested_by_user_id]
        );

        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 7️⃣ Promotion
// -----------------------------
async function promoteEmployee(
    employee_id,
    new_position_id,
    new_salary_id,
    requested_by_user_id
) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();
        const [empRows] = await conn.query(
            `SELECT position_id, salary_id FROM employee WHERE id = ?`,
            [employee_id]
        );
        const old_position_id = empRows[0].position_id;
        const old_salary_id = empRows[0].salary_id;

        await conn.query(
            `UPDATE employee SET position_id = ?, salary_id = ? WHERE id = ?`,
            [new_position_id, new_salary_id, employee_id]
        );

        await conn.query(
            `INSERT INTO change_of_status (employee_id, change_type, old_position_id, new_position_id, old_salary, new_salary, requested_by_user_id)
       VALUES (?, 'promotion', ?, ?, ?, ?, ?)`,
            [employee_id, old_position_id, new_position_id, old_salary_id, new_salary_id, requested_by_user_id]
        );

        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 8️⃣ Demotion
// -----------------------------
async function demoteEmployee(employee_id, new_position_id, requested_by_user_id) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();

        const [empRows] = await conn.query(
            `SELECT position_id FROM employee WHERE id = ?`,
            [employee_id]
        );
        const old_position_id = empRows[0].position_id;

        await conn.query(
            `UPDATE employee SET position_id = ? WHERE id = ?`,
            [new_position_id, employee_id]
        );

        await conn.query(
            `INSERT INTO change_of_status (employee_id, change_type, old_position_id, new_position_id, requested_by_user_id)
       VALUES (?, 'demotion', ?, ?, ?)`,
            [employee_id, old_position_id, new_position_id, requested_by_user_id]
        );

        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 9️⃣ Transfer
// -----------------------------
async function transferEmployee(employee_id, new_department_id, requested_by_user_id) {
    const conn = await db.promise().getConnection();
    try {
        await conn.beginTransaction();

        const [empRows] = await conn.query(
            `SELECT department_id FROM employee WHERE id = ?`,
            [employee_id]
        );
        const old_department_id = empRows[0].department_id;

        await conn.query(
            `UPDATE employee SET department_id = ? WHERE id = ?`,
            [new_department_id, employee_id]
        );

        await conn.query(
            `INSERT INTO change_of_status (employee_id, change_type, old_department_id, new_department_id, requested_by_user_id)
       VALUES (?, 'transfer', ?, ?, ?)`,
            [employee_id, old_department_id, new_department_id, requested_by_user_id]
        );

        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

// -----------------------------
// 10️⃣ Get Leaves / Promotions
// -----------------------------
async function getLeavesPromotions(employee_id) {
    const [leaves] = await db
        .promise()
        .query(`SELECT * FROM leaves WHERE employee_id = ? ORDER BY start_date DESC`, [
            employee_id,
        ]);

    const [promotions] = await db
        .promise()
        .query(
            `SELECT * FROM change_of_status WHERE employee_id = ? AND change_type IN ('promotion','demotion') ORDER BY date_effective DESC`,
            [employee_id]
        );

    return { leaves, promotions };
}

module.exports = {
    getEmployees,
    countEmployees,
    getEmployeeById,
    createEmployee,
    editEmployee,
    addAnnualLeave,
    terminateEmployee,
    promoteEmployee,
    demoteEmployee,
    transferEmployee,
    getLeavesPromotions,
};

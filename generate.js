// generateDummyData.js
const { faker } = require('@faker-js/faker');
const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'hr_db',
    connectionLimit: 10
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

class DummyDataGenerator {
    constructor() {
        this.departments = [];
        this.positions = [];
        this.users = [];
        this.permissions = [];
        this.salaries = [];
        this.shifts = [];
        this.employees = [];
        this.machines = [];
    }

    async initialize() {
        console.log('Starting dummy data generation...');
        await this.createBaseData();
        await this.generateMassiveData();
        console.log('Dummy data generation completed!');
    }

    // Safe execute function that ignores duplicate errors
    async safeExecute(query, params, errorMessage = '') {
        try {
            const [result] = await pool.execute(query, params);
            return result;
        } catch (error) {
            if (error.errno === 1062) { // ER_DUP_ENTRY
                console.log(`✓ Duplicate entry ignored: ${errorMessage || error.sqlMessage}`);
                return null;
            } else {
                console.error(`✗ Error in ${errorMessage}:`, error.message);
                return null;
            }
        }
    }

    // Safe batch execute for bulk inserts
    async safeBatchExecute(query, values, errorMessage = '') {
        if (!values || values.length === 0) return;

        try {
            await pool.execute(query, [values]);
        } catch (error) {
            if (error.errno === 1062) {
                console.log(`✓ Some duplicate entries ignored in batch: ${errorMessage}`);
            } else {
                console.error(`✗ Batch error in ${errorMessage}:`, error.message);
            }
        }
    }

    // Create base data (departments, positions, permissions, etc.)
    async createBaseData() {
        // Departments
        const departmentNames = ['HR', 'Finance', 'IT', 'Operations', 'Sales', 'Marketing', 'Production', 'Quality Control', 'Logistics', 'Admin'];
        for (const name of departmentNames) {
            const result = await this.safeExecute(
                'INSERT IGNORE INTO department (name) VALUES (?)',
                [name],
                `Creating department: ${name}`
            );
            if (result && result.insertId) {
                this.departments.push(result.insertId);
            }
        }

        // Get existing departments if some weren't inserted
        if (this.departments.length === 0) {
            const [existingDepts] = await pool.execute('SELECT id FROM department');
            this.departments = existingDepts.map(row => row.id);
        }

        // Positions
        const positionNames = ['Manager', 'Supervisor', 'Senior Staff', 'Junior Staff', 'Assistant', 'Director', 'Coordinator', 'Specialist', 'Analyst', 'Technician'];
        for (const name of positionNames) {
            const result = await this.safeExecute(
                'INSERT IGNORE INTO `position` (name) VALUES (?)',
                [name],
                `Creating position: ${name}`
            );
            if (result && result.insertId) {
                this.positions.push(result.insertId);
            }
        }

        // Get existing positions
        if (this.positions.length === 0) {
            const [existingPositions] = await pool.execute('SELECT id FROM `position`');
            this.positions = existingPositions.map(row => row.id);
        }

        // Permissions
        const modules = ['employee', 'payroll', 'machines', 'attendance', 'leaves'];
        const actions = ['view', 'edit', 'create', 'delete', 'approve'];

        for (const module of modules) {
            for (const action of actions) {
                const result = await this.safeExecute(
                    'INSERT IGNORE INTO permissions (module, action) VALUES (?, ?)',
                    [module, action],
                    `Creating permission: ${module}:${action}`
                );
                if (result && result.insertId) {
                    this.permissions.push(result.insertId);
                }
            }
        }

        // Get existing permissions
        if (this.permissions.length === 0) {
            const [existingPerms] = await pool.execute('SELECT id FROM permissions');
            this.permissions = existingPerms.map(row => row.id);
        }

        // Common Values
        const commonValues = [
            ['company_name', 'Tech Corp'],
            ['default_currency', 'USD'],
            ['tax_rate', '0.15'],
            ['working_hours', '8'],
            ['overtime_rate', '1.5']
        ];

        for (const [name, value] of commonValues) {
            await this.safeExecute(
                'INSERT IGNORE INTO common_values (name, value) VALUES (?, ?)',
                [name, value],
                `Creating common value: ${name}`
            );
        }

        // Create admin user if not exists
        let adminId;
        const adminResult = await this.safeExecute(
            'INSERT IGNORE INTO users (name, username, passwordhash) VALUES (?, ?, ?)',
            ['Admin User', 'admin', '$2b$10$exampleHash'],
            'Creating admin user'
        );

        if (adminResult && adminResult.insertId) {
            adminId = adminResult.insertId;
        } else {
            // Get existing admin user
            const [existingAdmin] = await pool.execute('SELECT id FROM users WHERE username = ?', ['admin']);
            adminId = existingAdmin[0]?.id || 1;
        }

        this.users.push(adminId);

        // Assign all permissions to admin (ignore duplicates)
        for (const permissionId of this.permissions) {
            await this.safeExecute(
                'INSERT IGNORE INTO user_permission (user_id, permission_id) VALUES (?, ?)',
                [adminId, permissionId],
                `Assigning permission ${permissionId} to admin`
            );
        }

        // Create shifts
        const shiftTemplates = [
            { name: 'Morning Shift', one_in_time: '08:00:00', one_out_time: '17:00:00' },
            { name: 'Evening Shift', one_in_time: '14:00:00', one_out_time: '23:00:00' },
            { name: 'Night Shift', one_in_time: '22:00:00', one_out_time: '06:00:00' },
            { name: 'Flexible Shift', one_in_time: '09:00:00', one_out_time: '18:00:00' }
        ];

        for (const shift of shiftTemplates) {
            const result = await this.safeExecute(
                `INSERT IGNORE INTO shift (name, one_in_time, one_out_time, created_by_user_id, approved_by_user_id) 
                 VALUES (?, ?, ?, ?, ?)`,
                [shift.name, shift.one_in_time, shift.one_out_time, adminId, adminId],
                `Creating shift: ${shift.name}`
            );
            if (result && result.insertId) {
                this.shifts.push(result.insertId);
            }
        }

        // Get existing shifts
        if (this.shifts.length === 0) {
            const [existingShifts] = await pool.execute('SELECT id FROM shift');
            this.shifts = existingShifts.map(row => row.id);
        }

        // Create machines
        for (let i = 1; i <= 50; i++) {
            await this.safeExecute(
                'INSERT IGNORE INTO machines (ip, location, current_status, status) VALUES (?, ?, ?, ?)',
                [`192.168.1.${i}`, faker.location.streetAddress(), faker.datatype.boolean(), true],
                `Creating machine: 192.168.1.${i}`
            );
        }

        // Get existing machines
        const [existingMachines] = await pool.execute('SELECT id FROM machines LIMIT 50');
        this.machines = existingMachines.map(row => row.id);

        console.log('Base data created successfully');
    }

    // Generate massive data (100,000 records each)
    async generateMassiveData() {
        const batchSize = 1000;
        const totalRecords = 100000;

        console.log('Generating users...');
        await this.generateUsers(totalRecords, batchSize);

        console.log('Generating salaries...');
        await this.generateSalaries(totalRecords, batchSize);

        console.log('Generating employees...');
        await this.generateEmployees(totalRecords, batchSize);

        console.log('Generating leaves...');
        await this.generateLeaves(totalRecords, batchSize);

        console.log('Generating termination records...');
        await this.generateTerminations(totalRecords, batchSize);

        console.log('Generating change of status records...');
        await this.generateChangeOfStatus(totalRecords, batchSize);

        console.log('Generating OT records...');
        await this.generateOTRecords(totalRecords, batchSize);

        console.log('Generating payroll records...');
        await this.generatePayroll(totalRecords, batchSize);

        console.log('Generating sessions...');
        await this.generateSessions(totalRecords, batchSize);

        console.log('Generating activity logs...');
        await this.generateActivityLogs(totalRecords, batchSize);
    }

    async generateUsers(total, batchSize) {
        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                values.push([
                    faker.person.fullName(),
                    faker.internet.username() + faker.string.alphanumeric(5), // Make username more unique
                    JSON.stringify({ theme: 'light', language: 'en' }),
                    '$2b$10$dummyHashForTesting'
                ]);
            }

            await this.safeBatchExecute(
                'INSERT IGNORE INTO users (name, username, preferences, passwordhash) VALUES ?',
                values,
                `users batch ${i}`
            );

            console.log(`Processed ${i + currentBatch} users...`);
        }
    }

    async generateSalaries(total, batchSize) {
        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const gross = faker.number.float({ min: 2000, max: 10000, fractionDigits: 2 });
                values.push([
                    gross,
                    faker.number.float({ min: 100, max: 500, fractionDigits: 2 }),
                    faker.number.float({ min: 200, max: 1000, fractionDigits: 2 }),
                    faker.number.float({ min: 50, max: 200, fractionDigits: 2 }),
                    faker.helpers.arrayElement(['A', 'B', 'C', 'D', 'E'])
                ]);
            }

            await this.safeBatchExecute(
                'INSERT IGNORE INTO salary (gross_salary, transport_allowance, house_allowance, daily_rate, rank) VALUES ?',
                values,
                `salaries batch ${i}`
            );

            console.log(`Processed ${i + currentBatch} salaries...`);
        }
    }

    async generateEmployees(total, batchSize) {
        // Get all salary IDs
        const [salaryRows] = await pool.execute('SELECT id FROM salary LIMIT ?', [total]);
        const salaryIds = salaryRows.map(row => row.id);

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const salaryIndex = i + j;
                if (salaryIndex >= salaryIds.length) break;

                values.push([
                    faker.person.fullName() + faker.string.alphanumeric(5), // Make name more unique
                    faker.helpers.arrayElement(['M', 'F']),
                    faker.phone.number(),
                    faker.helpers.arrayElement(this.departments),
                    faker.helpers.arrayElement(this.positions),
                    faker.number.int({ min: 10, max: 30 }),
                    1,
                    1,
                    faker.date.past({ years: 2 }),
                    faker.helpers.arrayElement([1, null]),
                    faker.date.birthdate({ min: 18, max: 65, mode: 'age' }),
                    faker.location.city(),
                    faker.lorem.paragraph(),
                    faker.internet.email() + faker.string.alphanumeric(5), // Make email more unique
                    faker.location.streetAddress(),
                    faker.helpers.arrayElement(['Active', 'Inactive', 'Suspended']),
                    salaryIds[salaryIndex],
                    faker.helpers.arrayElement(this.shifts),
                    faker.finance.accountNumber(),
                    faker.datatype.boolean(),
                    faker.person.jobTitle(),
                    faker.finance.routingNumber(),
                    faker.finance.accountNumber()
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    `INSERT IGNORE INTO employee (name, sex, phone, department_id, position_id, amount_leave_amount, 
                     registered_by_user_id, confirmed_by_user_id, registered_at, terminated_by_user_id, 
                     birth_day, birth_place, personal_interview, personal_email, permanent_address, 
                     employment_status, salary_id, shift_id, account_number, current_status, job_title, 
                     tin_number, pension) VALUES ?`,
                    values,
                    `employees batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} employees...`);
            }
        }
    }

    // Similar updates for all other generate methods...
    // Replace all pool.execute() calls with this.safeBatchExecute()
    // Add IGNORE to INSERT statements

    async generateLeaves(total, batchSize) {
        // Get employee IDs
        const [employeeRows] = await pool.execute('SELECT id FROM employee LIMIT ?', [total]);
        const employeeIds = employeeRows.map(row => row.id);

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const empIndex = i + j;
                if (empIndex >= employeeIds.length) break;

                const startDate = faker.date.recent({ days: 365 });
                const endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + faker.number.int({ min: 1, max: 14 }));

                values.push([
                    employeeIds[empIndex],
                    faker.helpers.arrayElement(['Sick', 'Vacation', 'Maternity', 'Paternity', 'Emergency']),
                    startDate,
                    endDate,
                    faker.lorem.sentence(),
                    1,
                    1
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    'INSERT IGNORE INTO leaves (employee_id, leave_type, start_date, end_date, reason, requested_by_user_id, approved_by_user_id) VALUES ?',
                    values,
                    `leaves batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} leaves...`);
            }
        }
    }

    async generateTerminations(total, batchSize) {
        // Get some employee IDs for termination
        const [employeeRows] = await pool.execute('SELECT id FROM employee LIMIT ?', [Math.floor(total * 0.1)]);
        const employeeIds = employeeRows.map(row => row.id);

        for (let i = 0; i < employeeIds.length; i += batchSize) {
            const currentBatch = Math.min(batchSize, employeeIds.length - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const empIndex = i + j;
                values.push([
                    employeeIds[empIndex],
                    faker.lorem.sentence(),
                    faker.helpers.arrayElement(['Voluntary', 'Involuntary', 'Retirement', 'End of Contract']),
                    faker.date.recent({ days: 365 }),
                    1,
                    1
                ]);
            }

            await this.safeBatchExecute(
                'INSERT IGNORE INTO termination (employee_id, reason, type, date, requested_by_user_id, approved_by_user_id) VALUES ?',
                values,
                `terminations batch ${i}`
            );

            console.log(`Processed ${i + currentBatch} terminations...`);
        }
    }

    // ... Continue with the same pattern for all other methods

    async generateChangeOfStatus(total, batchSize) {
        const [employeeRows] = await pool.execute('SELECT id FROM employee LIMIT ?', [total]);
        const employeeIds = employeeRows.map(row => row.id);

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const empIndex = i + j;
                if (empIndex >= employeeIds.length) break;

                const oldSalary = faker.number.float({ min: 2000, max: 5000, fractionDigits: 2 });
                const newSalary = oldSalary + faker.number.float({ min: 100, max: 1000, fractionDigits: 2 });

                values.push([
                    employeeIds[empIndex],
                    faker.helpers.arrayElement(['Promotion', 'Demotion', 'Transfer', 'Salary Adjustment']),
                    faker.date.recent({ days: 180 }),
                    oldSalary,
                    newSalary,
                    faker.helpers.arrayElement(this.positions),
                    faker.helpers.arrayElement(this.positions),
                    faker.helpers.arrayElement(this.departments),
                    faker.helpers.arrayElement(this.departments),
                    faker.lorem.sentence(),
                    1,
                    1
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    `INSERT IGNORE INTO change_of_status (employee_id, change_type, date_effective, old_salary, new_salary,
                     old_position_id, new_position_id, old_department_id, new_department_id, reason, 
                     requested_by_user_id, approved_by_user_id) VALUES ?`,
                    values,
                    `change_of_status batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} change of status records...`);
            }
        }
    }

    async generateOTRecords(total, batchSize) {
        // First create OT records with IGNORE
        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                values.push([
                    faker.date.recent({ days: 30 }),
                    '08:00:00',
                    '17:00:00',
                    faker.string.uuid()
                ]);
            }

            await this.safeBatchExecute(
                'INSERT IGNORE INTO ot (date, in_time, out_time, request_id) VALUES ?',
                values,
                `ot records batch ${i}`
            );
        }

        // Get employee IDs and OT IDs for relationships
        const [employeeRows] = await pool.execute('SELECT id FROM employee LIMIT ?', [total]);
        const employeeIds = employeeRows.map(row => row.id);
        const [otRows] = await pool.execute('SELECT id FROM ot LIMIT ?', [total]);
        const otIds = otRows.map(row => row.id);

        // Create OT requests
        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const index = i + j;
                if (index >= employeeIds.length || index >= otIds.length) break;

                values.push([
                    employeeIds[index],
                    otIds[index],
                    faker.date.recent({ days: 30 }),
                    '08:00:00',
                    '20:00:00',
                    1,
                    1
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    'INSERT IGNORE INTO ot_request (employee_id, ot_id, date, in_time, out_time, requested_by_user_id, approved_by_user_id) VALUES ?',
                    values,
                    `ot_requests batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} OT records...`);
            }
        }
    }

    async generatePayroll(total, batchSize) {
        const [employeeRows] = await pool.execute('SELECT id FROM employee LIMIT ?', [total]);
        const employeeIds = employeeRows.map(row => row.id);

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const empIndex = i + j;
                if (empIndex >= employeeIds.length) break;

                const basicSalary = faker.number.float({ min: 2000, max: 8000, fractionDigits: 2 });
                const transport = faker.number.float({ min: 100, max: 300, fractionDigits: 2 });
                const house = faker.number.float({ min: 200, max: 800, fractionDigits: 2 });
                const gross = basicSalary + transport + house;
                const tax = gross * 0.15;
                const netPay = gross - tax;

                const yearMonth = faker.date.recent({ days: 365 });
                const period = `${yearMonth.getFullYear()}-${String(yearMonth.getMonth() + 1).padStart(2, '0')}`;

                values.push([
                    employeeIds[empIndex],
                    yearMonth,
                    period,
                    yearMonth.getFullYear(),
                    yearMonth.getMonth() + 1,
                    faker.number.int({ min: 20, max: 31 }),
                    basicSalary,
                    transport,
                    house,
                    gross,
                    tax,
                    faker.number.float({ min: 0, max: 500, fractionDigits: 2 }),
                    faker.number.float({ min: 0, max: 300, fractionDigits: 2 }),
                    faker.number.float({ min: 0, max: 200, fractionDigits: 2 }),
                    faker.number.int({ min: 15, max: 26 }),
                    faker.number.float({ min: 50, max: 200, fractionDigits: 2 }),
                    netPay,
                    netPay,
                    tax + faker.number.float({ min: 0, max: 500, fractionDigits: 2 }),
                    netPay
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    `INSERT IGNORE INTO payroll (employee_id, payroll_date, period_year_month, payroll_year, payroll_month,
                     days_per_month, basic_salary, transport_allowance, house_allowance, gross_salary, tax,
                     office_loans, other_loans, pay_back, total_working_days, daily_rate_avg, net_salary, amount,
                     total_deduction, net_pay) VALUES ?`,
                    values,
                    `payroll batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} payroll records...`);
            }
        }
    }

    async generateSessions(total, batchSize) {
        const [userRows] = await pool.execute('SELECT id FROM users LIMIT ?', [total]);
        const userIds = userRows.map(row => row.id);

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                const userIndex = i + j;
                if (userIndex >= userIds.length) break;

                values.push([
                    faker.string.uuid(),
                    userIds[userIndex],
                    faker.internet.userAgent(),
                    JSON.stringify({ session: 'active' }),
                    faker.date.recent({ days: 30 }),
                    faker.date.recent({ days: 1 }),
                    faker.datatype.boolean()
                ]);
            }

            if (values.length > 0) {
                await this.safeBatchExecute(
                    'INSERT IGNORE INTO session (session_id, user_id, user_agent, cookie, created_at, updated_at, revoked) VALUES ?',
                    values,
                    `sessions batch ${i}`
                );

                console.log(`Processed ${i + currentBatch} sessions...`);
            }
        }
    }

    async generateActivityLogs(total, batchSize) {
        const tables = ['employee', 'users', 'payroll', 'leaves', 'attendance'];

        for (let i = 0; i < total; i += batchSize) {
            const currentBatch = Math.min(batchSize, total - i);
            const values = [];

            for (let j = 0; j < currentBatch; j++) {
                values.push([
                    faker.helpers.arrayElement(tables),
                    faker.number.int({ min: 1, max: 100000 }),
                    faker.helpers.arrayElement(['INSERT', 'UPDATE', 'DELETE']),
                    JSON.stringify({ old: faker.lorem.words(3) }),
                    JSON.stringify({ new: faker.lorem.words(5) })
                ]);
            }

            await this.safeBatchExecute(
                'INSERT IGNORE INTO activitylog (table_name, record_id, action, old_data, new_data) VALUES ?',
                values,
                `activity_logs batch ${i}`
            );

            console.log(`Processed ${i + currentBatch} activity logs...`);
        }
    }
}

// Run the generator
async function main() {
    const generator = new DummyDataGenerator();
    try {
        await generator.initialize();
        console.log('Dummy data generation completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error generating dummy data:', error);
        process.exit(1);
    }
}

main();
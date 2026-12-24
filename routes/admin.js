const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();


// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

async function authenticateAdmin(req, res, next) {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {

            return res.status(401).json({
                success: false,
                message: "Please login first."
            });

        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (decoded.role !== "admin") {

            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });

        }

        const [users] = await db.query(
            "SELECT id FROM users WHERE id = ? AND role = 'admin'",
            [decoded.id]
        );

        if (users.length === 0) {

            return res.status(403).json({
                success: false,
                message: "Admin account not found."
            });

        }

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired session."
        });

    }

}


// ==========================================
// ADMIN DASHBOARD STATISTICS
// ==========================================

router.get("/stats", authenticateAdmin, async (req, res) => {

    try {

        const [students] = await db.query(`
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'student'
        `);

        const [officers] = await db.query(`
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'officer'
        `);

        const [complaints] = await db.query(`
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'pending'
                    THEN 1 END) AS pending,
                COUNT(CASE WHEN status IN ('assigned', 'in_progress')
                    THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = 'resolved'
                    THEN 1 END) AS resolved,
                COUNT(CASE WHEN status = 'rejected'
                    THEN 1 END) AS rejected
            FROM complaints
        `);

        res.json({

            success: true,

            stats: {

                total_students: students[0].total,

                total_officers: officers[0].total,

                total_complaints: complaints[0].total,

                pending: complaints[0].pending,

                in_progress: complaints[0].in_progress,

                resolved: complaints[0].resolved,

                rejected: complaints[0].rejected

            }

        });

    } catch (error) {

        console.error("Admin Statistics Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics."
        });

    }

});


// ==========================================
// GET ALL REGISTERED STUDENTS
// ==========================================

router.get("/students", authenticateAdmin, async (req, res) => {

    try {

        const [students] = await db.query(`

            SELECT
                id,
                full_name,
                roll_no,
                email,
                department,
                role,
                created_at

            FROM users

            WHERE role = 'student'

            ORDER BY id DESC

        `);

        res.json({
            success: true,
            students: students
        });

    } catch (error) {

        console.error("Students Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load students."
        });

    }

});


// ==========================================
// GET ALL GRIEVANCE OFFICERS
// ==========================================

router.get("/officers", authenticateAdmin, async (req, res) => {

    try {

        const [officers] = await db.query(`

            SELECT
                id,
                full_name,
                email,
                department,
                role,
                created_at

            FROM users

            WHERE role = 'officer'

            ORDER BY id DESC

        `);

        res.json({
            success: true,
            officers: officers
        });

    } catch (error) {

        console.error("Officers Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load grievance officers."
        });

    }

});


// ==========================================
// GET ALL STUDENT COMPLAINTS
// ==========================================

router.get("/complaints", authenticateAdmin, async (req, res) => {

    try {

        const [complaints] = await db.query(`

            SELECT
                c.id,
                c.student_id,
                c.title,
                c.category,
                c.description,
                c.status,
                c.assigned_officer_id,
                c.resolution,
                c.created_at,
                c.updated_at,

                s.full_name AS student_name,
                s.roll_no AS student_roll_no,
                s.email AS student_email,
                s.department AS student_department,

                o.full_name AS officer_name

            FROM complaints c

            LEFT JOIN users s
                ON c.student_id = s.id

            LEFT JOIN users o
                ON c.assigned_officer_id = o.id

            ORDER BY c.id DESC

        `);

        res.json({
            success: true,
            complaints: complaints
        });

    } catch (error) {

        console.error("Complaints Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load complaints."
        });

    }

});


// ==========================================
// GET SINGLE COMPLAINT DETAILS
// ==========================================

router.get("/complaints/:id", authenticateAdmin, async (req, res) => {

    try {

        const complaintId = Number(req.params.id);

        if (!Number.isSafeInteger(complaintId) || complaintId <= 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID."
            });

        }

        const [complaints] = await db.query(`

            SELECT
                c.id, c.student_id, c.title, c.category, c.description, c.status, c.assigned_officer_id, c.resolution, c.created_at, c.updated_at, c.against_type, c.accused_name, c.accused_employee_id, c.accused_department, c.identity_verified, c.verified_by, c.verified_at,

                s.full_name AS student_name,
                s.roll_no AS student_roll_no,
                s.email AS student_email,

                CASE WHEN s.whatsapp_consent = 1
                     THEN s.phone ELSE NULL
                END AS student_phone,

                COALESCE(s.whatsapp_consent, 0)
                AS whatsapp_consent,
                s.department AS student_department,

                o.full_name AS officer_name

            FROM complaints c

            LEFT JOIN users s
                ON c.student_id = s.id

            LEFT JOIN users o
                ON c.assigned_officer_id = o.id

            WHERE c.id = ?

        `, [complaintId]);

        if (complaints.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Complaint not found."
            });

        }

        res.json({
            success: true,
            complaint: complaints[0]
        });

    } catch (error) {

        console.error("Complaint Details Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load complaint details."
        });

    }

});


// ==========================================
// ASSIGN COMPLAINT TO GRIEVANCE OFFICER
// ==========================================

router.put("/complaints/:id/assign", authenticateAdmin, async (req, res) => {

    try {

        const complaintId = Number(req.params.id);

        const officerId = Number(req.body.officer_id);

        if (
            !Number.isSafeInteger(complaintId) ||
            complaintId <= 0 ||
            !Number.isSafeInteger(officerId) ||
            officerId <= 0
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid complaint or officer ID."
            });

        }

        const [officers] = await db.query(`

            SELECT id

            FROM users

            WHERE id = ?
            AND role = 'officer'

        `, [officerId]);

        if (officers.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Grievance officer not found."
            });

        }

        const [result] = await db.query(`

            UPDATE complaints

            SET
                assigned_officer_id = ?,
                status = 'assigned',
                updated_at = CURRENT_TIMESTAMP

            WHERE id = ?

            AND status IN ('pending', 'assigned')

        `, [officerId, complaintId]);

        if (result.affectedRows === 0) {

            return res.status(409).json({
                success: false,
                message: "Complaint not found or cannot be assigned."
            });

        }

        res.json({
            success: true,
            message: "Complaint assigned successfully!"
        });

    } catch (error) {

        console.error("Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to assign complaint."
        });

    }

});


// ==========================================
// REJECT COMPLAINT
// ==========================================

router.put("/complaints/:id/reject", authenticateAdmin, async (req, res) => {

    try {

        const complaintId = Number(req.params.id);

        const reason = typeof req.body.reason === "string"
            ? req.body.reason.trim()
            : "";

        if (!Number.isSafeInteger(complaintId) || complaintId <= 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID."
            });

        }

        if (!reason) {

            return res.status(400).json({
                success: false,
                message: "Please provide a rejection reason."
            });

        }

        const [result] = await db.query(`

            UPDATE complaints

            SET
                status = 'rejected',
                resolution = ?,
                assigned_officer_id = NULL,
                updated_at = CURRENT_TIMESTAMP

            WHERE id = ?

            AND status IN ('pending', 'assigned')

        `, [reason, complaintId]);

        if (result.affectedRows === 0) {

            return res.status(409).json({
                success: false,
                message: "Complaint not found or cannot be rejected."
            });

        }

        res.json({
            success: true,
            message: "Complaint rejected successfully."
        });

    } catch (error) {

        console.error("Rejection Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to reject complaint."
        });

    }

});

// ==============================
// CREATE GRIEVANCE OFFICER
// ==============================

router.post("/officers", authenticateAdmin, async (req, res) => {

    try {

        const bcrypt = require("bcryptjs");
        const crypto = require("crypto");

        const {
            full_name,
            email,
            password,
            department,
            roll_no,
            cnic,
            phone,
            university_name
        } = req.body || {};

        const fields = [
            full_name, email, password,
            department, roll_no, cnic,
            phone, university_name
        ];

        if (fields.some(v =>
            typeof v !== "string" || !v.trim()
        )) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (
            full_name.trim().length > 100 ||
            email.trim().length > 150 ||
            department.trim().length > 100 ||
            roll_no.trim().length > 50 ||
            university_name.trim().length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more fields are too long."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address."
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid password length."
            });
        }

        const cleanCNIC = cnic.trim().replace(/-/g, "");

        if (!/^\d{13}$/.test(cleanCNIC)) {
            return res.status(400).json({
                success: false,
                message: "CNIC must contain 13 digits."
            });
        }

        let cleanPhone = phone.replace(/[\s-]/g, "");

        if (/^03\d{9}$/.test(cleanPhone)) {
            cleanPhone = "+92" + cleanPhone.slice(1);
        }

        if (!/^\+923\d{9}$/.test(cleanPhone)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid Pakistani mobile number."
            });
        }

        const secret = process.env.CNIC_SECRET;

        if (!secret || secret.length < 64) {
            throw new Error("CNIC security key missing");
        }

        const cnicHash = crypto
            .createHmac("sha256", secret)
            .update(cleanCNIC)
            .digest("hex");

        
        const [restrictedComplaints] = await db.query(
            `SELECT id FROM complaints
             WHERE accused_cnic_hash = ?
             AND identity_verified = 1
             AND status IN ('pending','assigned','in_progress')
             LIMIT 1`,
            [cnicHash]
        );

        if (restrictedComplaints.length > 0) {

            return res.status(409).json({
                success: false,
                code: "OFFICER_RESTRICTED",
                message: "Officer registration blocked due to an active complaint. Contact authorized administration for review."
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM users
             WHERE email = ?
             OR roll_no = ?
             OR cnic_hash = ?`,
            [
                email.trim().toLowerCase(),
                roll_no.trim(),
                cnicHash
            ]
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "Account details already exist."
            });
        }

        const password_hash = await bcrypt.hash(
            password, 12
        );

        const [result] = await db.query(
            `INSERT INTO users
            (
                full_name,
                roll_no,
                email,
                password_hash,
                department,
                role,
                university_name,
                cnic_hash,
                cnic_last4,
                phone
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                full_name.trim(),
                roll_no.trim(),
                email.trim().toLowerCase(),
                password_hash,
                department.trim(),
                "officer",
                university_name.trim(),
                cnicHash,
                cleanCNIC.slice(-4),
                cleanPhone
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Grievance officer created successfully!",
            officer_id: result.insertId
        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Account details already exist."
            });
        }

        console.error("Create Officer Error:", error.code);

        return res.status(500).json({
            success: false,
            message: "Unable to create grievance officer."
        });
    }
});

// ==========================================
// GET ALL STUDENT FEEDBACK
// ==========================================

router.get("/feedback", authenticateAdmin, async (req, res) => {

    try {

        const [feedback] = await db.query(`

            SELECT
                f.id,
                f.student_id,
                f.rating,
                f.category,
                COALESCE(f.message, f.comments) AS message,
                f.created_at,

                u.full_name AS student_name,
                u.roll_no AS student_roll_no,
                u.department AS department

            FROM feedback f

            LEFT JOIN users u
                ON f.student_id = u.id

            ORDER BY f.id DESC

        `);

        res.json({
            success: true,
            feedback: feedback
        });

    } catch (error) {

        console.error("Admin Feedback Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load student feedback."
        });

    }

});
router.put("/complaints/:id/verify-identity", authenticateAdmin, async (req, res) => {

    try {

        const id = Number(req.params.id);

        const { cnic, confirmed, full_name, employee_id, department } = req.body || {};

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID."
            });
        }

        if (confirmed !== true || typeof cnic !== "string") {
            return res.status(400).json({
                success: false,
                message: "Official identity verification is required."
            });
        }

        const fields = [full_name, employee_id, department];

        if (fields.some(v => typeof v !== "string" || !v.trim()) ||
            full_name.trim().length > 150 ||
            employee_id.trim().length > 100 ||
            department.trim().length > 100) {

            return res.status(400).json({
                success: false,
                message: "Valid official employee details are required."
            });
        }

        const cleanCNIC = cnic.trim().replace(/-/g, "");

        if (!/^\d{13}$/.test(cleanCNIC)) {
            return res.status(400).json({
                success: false,
                message: "CNIC must contain 13 digits."
            });
        }

        const secret = process.env.CNIC_SECRET;

        if (!secret || secret.length < 64) {
            throw new Error("CNIC security key missing");
        }

        const hash = require("crypto")
            .createHmac("sha256", secret)
            .update(cleanCNIC)
            .digest("hex");

        const [result] = await db.query(
            `UPDATE complaints
             SET against_type = 'person',
                 accused_name = ?,
                 accused_employee_id = ?,
                 accused_department = ?,
                 accused_cnic_hash = ?,
                 identity_verified = 1,
                 verified_by = ?,
                 verified_at = NOW()
             WHERE id = ?
             AND against_type IN ('person','unspecified')
             AND identity_verified = 0
             AND status IN ('pending','assigned','in_progress')`,
            [
                full_name.trim(),
                employee_id.trim(),
                department.trim(),
                hash,
                req.user.id,
                id
            ]
        );

        if (!result.affectedRows) {
            return res.status(409).json({
                success: false,
                message: "Complaint is not eligible for identity verification."
            });
        }

        return res.json({
            success: true,
            message: "Identity verified successfully."
        });

    } catch (error) {

        console.error("Identity verification error:", error.code);

        return res.status(500).json({
            success: false,
            message: "Unable to verify identity."
        });
    }
});

module.exports = router;
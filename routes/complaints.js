
const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();


// ====================================
// STUDENT AUTHENTICATION
// ====================================

function authenticateStudent(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {

        return res.status(401).json({
            success: false,
            message: "Please login first."
        });

    }

    try {

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (decoded.role !== "student") {

            return res.status(403).json({
                success: false,
                message: "Only students can access this service."
            });

        }

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired session. Please login again."
        });

    }

}


// ====================================
// SUBMIT NEW COMPLAINT
// ====================================

router.post("/submit", authenticateStudent, async (req, res) => {

    try {

        const { title, category, description } = req.body || {};

const against_type = req.body?.against_type ?? "unspecified";

if (!["person", "department", "university", "unspecified"].includes(against_type)) {
    return res.status(400).json({
        success: false,
        message: "Invalid complaint target."
    });
}

const name = req.body?.accused_name ?? "";
const employeeId = req.body?.accused_employee_id ?? "";
const department = req.body?.accused_department ?? "";

if (
    typeof name !== "string" ||
    typeof employeeId !== "string" ||
    typeof department !== "string" ||
    name.length > 150 ||
    employeeId.length > 100 ||
    department.length > 100
) {
    return res.status(400).json({
        success: false,
        message: "Invalid person or department details."
    });
}

const accused_name =
    against_type === "person" ? name.trim() || null : null;

const accused_employee_id =
    against_type === "person" ? employeeId.trim() || null : null;

const accused_department =
    ["person", "department"].includes(against_type)
        ? department.trim() || null : null;

        // Validate required fields

        if (
            typeof title !== "string" ||
            typeof category !== "string" ||
            typeof description !== "string" ||
            !title.trim() ||
            !category.trim() ||
            !description.trim()
        ) {

            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });

        }

        if (
            title.trim().length > 200 ||
            category.trim().length > 100 ||
            description.trim().length > 10000
        ) {

            return res.status(400).json({
                success: false,
                message: "Complaint details are too long."
            });

        }

        // Save complaint in MySQL

        const [result] = await db.query(

            `INSERT INTO complaints
            (student_id, title, category, description, status, against_type, accused_name, accused_employee_id, accused_department)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,

            [
                req.user.id,
                title.trim(),
                category.trim(),
                description.trim(),
                "pending", against_type, accused_name, accused_employee_id, accused_department
            ]

        );

        res.status(201).json({

            success: true,

            message: "Complaint submitted successfully!",

            complaint_id: result.insertId

        });

    } catch (error) {

        console.error("Complaint submission error:", error.code);

        res.status(500).json({

            success: false,

            message: "Unable to submit complaint."

        });

    }

});


// ====================================
// VIEW MY COMPLAINTS
// ====================================

router.get("/my-complaints", authenticateStudent, async (req, res) => {

    try {

        const [complaints] = await db.query(

            `SELECT
                id,
                title,
                category,
                description,
                status,
                resolution,
                created_at,
                updated_at
            FROM complaints
            WHERE student_id = ?
            ORDER BY created_at DESC`,

            [req.user.id]

        );

        res.json({

            success: true,

            complaints: complaints

        });

    } catch (error) {

        console.error("Get complaints error:", error.code);

        res.status(500).json({

            success: false,

            message: "Unable to load complaints."

        });

    }

});


// ====================================
// STUDENT DASHBOARD STATISTICS
// ====================================

router.get("/stats", authenticateStudent, async (req, res) => {

    try {

        const [rows] = await db.query(

            `SELECT

                COUNT(*) AS total,

                COALESCE(SUM(status = 'pending'), 0)
                AS pending,

                COALESCE(
                    SUM(status IN ('assigned', 'in_progress')),
                    0
                ) AS in_progress,

                COALESCE(SUM(status = 'resolved'), 0)
                AS resolved,

                COALESCE(SUM(status = 'rejected'), 0)
                AS rejected

            FROM complaints

            WHERE student_id = ?`,

            [req.user.id]

        );

        const stats = rows[0];

        res.json({

            success: true,

            stats: {

                total: Number(stats.total),

                pending: Number(stats.pending),

                in_progress: Number(stats.in_progress),

                resolved: Number(stats.resolved),

                rejected: Number(stats.rejected)

            }

        });

    } catch (error) {

        console.error("Dashboard statistics error:", error.code);

        res.status(500).json({

            success: false,

            message: "Unable to load dashboard statistics."

        });

    }

});


// ====================================
// VIEW SINGLE COMPLAINT
// ====================================

router.get("/:id", authenticateStudent, async (req, res) => {

    try {

        const complaintId = Number(req.params.id);

        if (
            !Number.isSafeInteger(complaintId) ||
            complaintId <= 0
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid complaint ID."

            });

        }

        const [complaints] = await db.query(

            `SELECT
                id,
                title,
                category,
                description,
                status,
                resolution,
                created_at,
                updated_at
            FROM complaints
            WHERE id = ? AND student_id = ?`,

            [
                complaintId,
                req.user.id
            ]

        );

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

        console.error("Complaint details error:", error.code);

        res.status(500).json({

            success: false,

            message: "Unable to load complaint details."

        });

    }

});


module.exports = router;

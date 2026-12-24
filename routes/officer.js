
const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();


// ==========================================
// OFFICER AUTHENTICATION
// ==========================================

async function authenticateOfficer(req, res, next) {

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

        if (decoded.role !== "officer") {
            return res.status(403).json({
                success: false,
                message: "Officer access required."
            });
        }

        const [users] = await db.query(
            "SELECT id FROM users WHERE id = ? AND role = 'officer'",
            [decoded.id]
        );

        if (users.length === 0) {
            return res.status(403).json({
                success: false,
                message: "Officer account not found."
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
// OFFICER DASHBOARD STATISTICS
// ==========================================

router.get("/stats", authenticateOfficer, async (req, res) => {

    try {

        const [rows] = await db.query(`
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'assigned'
                    THEN 1 END) AS assigned,
                COUNT(CASE WHEN status = 'in_progress'
                    THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = 'resolved'
                    THEN 1 END) AS resolved

            FROM complaints

            WHERE assigned_officer_id = ?
        `, [req.user.id]);

        res.json({
            success: true,
            stats: rows[0]
        });

    } catch (error) {

        console.error("Officer Stats Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load officer statistics."
        });

    }

});


// ==========================================
// OFFICER ASSIGNED COMPLAINTS
// ==========================================

router.get("/my-complaints", authenticateOfficer, async (req, res) => {

    try {

        const [complaints] = await db.query(`

            SELECT
                c.id,
                c.student_id,
                c.title,
                c.category,
                c.description,
                c.status,
                c.resolution,
                c.created_at,
                c.updated_at,

                s.full_name AS student_name,
                s.roll_no AS student_roll_no,
                s.email AS student_email,
                s.department AS student_department

            FROM complaints c

            LEFT JOIN users s
                ON c.student_id = s.id

            WHERE c.assigned_officer_id = ?

            ORDER BY c.id DESC

        `, [req.user.id]);

        res.json({
            success: true,
            complaints: complaints
        });

    } catch (error) {

        console.error("Officer Complaints Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load assigned complaints."
        });

    }

});


// ==========================================
// UPDATE COMPLAINT STATUS
// ==========================================

router.put("/:id/status", authenticateOfficer, async (req, res) => {

    try {

        const complaintId = Number(req.params.id);

        const { status, resolution } = req.body || {};

        if (
            !Number.isSafeInteger(complaintId) ||
            complaintId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid complaint ID."
            });
        }

        if (!["in_progress", "resolved"].includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid complaint status."
            });

        }

        if (
            status === "resolved" &&
            (typeof resolution !== "string" || !resolution.trim())
        ) {

            return res.status(400).json({
                success: false,
                message: "Resolution remarks are required."
            });

        }

        const [result] = await db.query(`

            UPDATE complaints

            SET
                status = ?,
                resolution = ?,
                updated_at = CURRENT_TIMESTAMP

            WHERE id = ?
            AND assigned_officer_id = ?
            AND status IN ('assigned', 'in_progress')

        `, [
            status,
            status === "resolved" ? resolution.trim() : null,
            complaintId,
            req.user.id
        ]);

        if (result.affectedRows === 0) {

            return res.status(404).json({
                success: false,
                message: "Complaint not found or not assigned to you."
            });

        }

        res.json({
            success: true,
            message: status === "resolved"
                ? "Complaint resolved successfully!"
                : "Complaint moved to In Progress."
        });

    } catch (error) {

        console.error("Officer Status Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update complaint status."
        });

    }

});


module.exports = router;

const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

// Student Authentication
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
                message: "Access denied."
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

// Submit Feedback
router.post("/submit", authenticateStudent, async (req, res) => {
    try {
        const rating = Number(req.body.rating);
        const category = String(req.body.category || "General").trim();
        const message = String(req.body.message || req.body.comments || "").trim();

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Please select a rating between 1 and 5."
            });
        }

        if (!message || category.length > 100 || message.length > 5000) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid feedback."
            });
        }

        const [result] = await db.query(
            `INSERT INTO feedback
            (student_id, rating, category, message, comments)
            VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, rating, category, message, message]
        );

        res.status(201).json({
            success: true,
            message: "Feedback submitted successfully!",
            feedback_id: result.insertId
        });

    } catch (error) {
        console.error("Feedback Submit Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to submit feedback."
        });
    }
});

// Get Student Feedback History
router.get("/my-feedback", authenticateStudent, async (req, res) => {
    try {
        const [feedback] = await db.query(
            `SELECT
                id,
                rating,
                category,
                COALESCE(message, comments) AS message,
                created_at
            FROM feedback
            WHERE student_id = ?
            ORDER BY id DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            feedback: feedback
        });

    } catch (error) {
        console.error("Feedback History Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load feedback."
        });
    }
});

// Feedback Statistics
router.get("/stats", authenticateStudent, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                COUNT(*) AS total_feedback,
                COALESCE(AVG(rating), 0) AS average_rating,
                COALESCE(SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END), 0)
                AS positive_feedback
            FROM feedback
            WHERE student_id = ?`,
            [req.user.id]
        );

        res.json({
            success: true,
            stats: rows[0]
        });

    } catch (error) {
        console.error("Feedback Stats Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load statistics."
        });
    }
});

module.exports = router;
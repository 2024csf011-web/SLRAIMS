
const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

// Authentication
function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    try {
        req.user = jwt.verify(
            header.split(" ")[1],
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        next();

    } catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid or expired session."
        });
    }
}

// Admin Authentication
function authenticateAdmin(req, res, next) {
    authenticate(req, res, () => {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        next();
    });
}

// Validate Policy
function validatePolicy(body) {
    const title = String(body.title || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();

    const source_url = String(body.source_url || "").trim();

    if (!title || !category || !description) {
        return null;
    }

    if (
        title.length > 200 ||
        category.length > 100 ||
        description.length > 20000 ||
        source_url.length > 500
    ) {
        return null;
    }

    if (source_url) {
        try {
            const url = new URL(source_url);

            if (!["http:", "https:"].includes(url.protocol)) {
                return null;
            }
        } catch {
            return null;
        }
    }

    return {
        title,
        category,
        description,
        source_url: source_url || null
    };
}

// Get All Policies
router.get("/", authenticate, async (req, res) => {
    try {
        const [policies] = await db.query(
            "SELECT * FROM policies ORDER BY id DESC"
        );

        res.json({
            success: true,
            policies
        });

    } catch (error) {
        console.error("Policies Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load policies."
        });
    }
});

// Add New Policy
router.post("/", authenticateAdmin, async (req, res) => {
    try {
        const policy = validatePolicy(req.body);

        if (!policy) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid policy details."
            });
        }

        const [result] = await db.query(
            `INSERT INTO policies
            (title, category, description, source_url, created_by)
            VALUES (?, ?, ?, ?, ?)`,
            [
                policy.title,
                policy.category,
                policy.description,
                policy.source_url,
                req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: "Policy added successfully!",
            policy_id: result.insertId
        });

    } catch (error) {
        console.error("Add Policy Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to add policy."
        });
    }
});

// Update Policy
router.put("/:id", authenticateAdmin, async (req, res) => {
    try {
        const policy = validatePolicy(req.body);

        if (!policy) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid policy details."
            });
        }

        const [result] = await db.query(
            `UPDATE policies
             SET title = ?, category = ?,
             description = ?, source_url = ?
             WHERE id = ?`,
            [
                policy.title,
                policy.category,
                policy.description,
                policy.source_url,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Policy not found."
            });
        }

        res.json({
            success: true,
            message: "Policy updated successfully!"
        });

    } catch (error) {
        console.error("Update Policy Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update policy."
        });
    }
});

// Delete Policy
router.delete("/:id", authenticateAdmin, async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM policies WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Policy not found."
            });
        }

        res.json({
            success: true,
            message: "Policy deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Policy Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete policy."
        });
    }
});

module.exports = router;

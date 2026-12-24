const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

// ==============================
// STUDENT REGISTRATION
// ==============================

router.post("/register", async (req, res) => {
    try {
        const {
            full_name,
            roll_no,
            email,
            password,
            department,
            university_name,
            cnic,
            phone,
            whatsapp_consent
        } = req.body || {};

        const fields = [
            full_name, roll_no, email, password,
            department, university_name, cnic, phone
        ];

        if (fields.some(v =>
            typeof v !== "string" || !v.trim()
        )) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be completed."
            });
        }

        if (
            full_name.trim().length > 100 ||
            roll_no.trim().length > 50 ||
            email.trim().length > 150 ||
            department.trim().length > 100 ||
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

        if (password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72) {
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

        const cnicHash = require("crypto")
            .createHmac("sha256", secret)
            .update(cleanCNIC)
            .digest("hex");

        const [existing] = await db.query(
            `SELECT id FROM users
             WHERE email = ? OR roll_no = ? OR cnic_hash = ?`,
            [
                email.trim().toLowerCase(),
                roll_no.trim(),
                cnicHash
            ]
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "Registration details already exist."
            });
        }

        const password_hash = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO users
             (full_name, roll_no, email, password_hash,
              department, role, university_name,
              cnic_hash, cnic_last4, phone, whatsapp_consent)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                full_name.trim(),
                roll_no.trim(),
                email.trim().toLowerCase(),
                password_hash,
                department.trim(),
                "student",
                university_name.trim(),
                cnicHash,
                cleanCNIC.slice(-4),
                cleanPhone,
                whatsapp_consent === true ? 1 : 0
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Student registered successfully!"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Registration details already exist."
            });
        }

        console.error("Registration error:", error.code);

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid email and password are required."
            });
        }

        // Find user
        const [users] = await db.query(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        // Verify password
        const validPassword = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Check JWT configuration
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        // Generate login token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "24h",
                algorithm: "HS256"
            }
        );

        res.json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                full_name: user.full_name,
                roll_no: user.roll_no,
                email: user.email,
                department: user.department, university_name: user.university_name,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.code || error.message);

        res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
});


function notificationAuth(req, res, next) {
    try {
        const header = req.headers.authorization || "";

        if (!header.startsWith("Bearer ")) {
            return res.status(401).json({success:false});
        }

        req.user = jwt.verify(
            header.slice(7),
            process.env.JWT_SECRET,
            {algorithms:["HS256"]}
        );

        if (req.user.role !== "student") {
            return res.status(403).json({success:false});
        }

        next();
    } catch {
        res.status(401).json({success:false});
    }
}

router.get("/notification-settings", notificationAuth, async (req,res) => {
    try {
        const [rows] = await db.query(
            "SELECT phone, whatsapp_consent FROM users WHERE id = ? AND role = 'student'",
            [req.user.id]
        );

        if (!rows.length) {
            return res.status(404).json({success:false});
        }

        res.json({success:true, settings:rows[0]});
    } catch {
        res.status(500).json({success:false});
    }
});

router.put("/notification-settings", notificationAuth, async (req,res) => {
    try {
        const consent = req.body.whatsapp_consent === true;

        let phone = String(req.body.phone || "")
            .replace(/[\s()-]/g,"");

        if (/^03\d{9}$/.test(phone)) {
            phone = "+92" + phone.slice(1);
        }

        if ((consent || phone) && !/^\+923\d{9}$/.test(phone)) {
            return res.status(400).json({
                success:false,
                message:"Enter a valid Pakistani mobile number."
            });
        }

        const [result] = await db.query(
            "UPDATE users SET phone = ?, whatsapp_consent = ? WHERE id = ? AND role = 'student'",
            [phone || null, consent ? 1 : 0, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({success:false});
        }

        res.json({
            success:true,
            message:"WhatsApp settings saved successfully!"
        });
    } catch {
        res.status(500).json({
            success:false,
            message:"Unable to save settings."
        });
    }
});

module.exports = router;
const express = require("express");
const jwt = require("jsonwebtoken");
const PDFDocument = require("pdfkit");
const db = require("../db");

const router = express.Router();

router.use(async (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    try {
        const header = req.headers.authorization || "";

        if (!header.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please login."
            });
        }

        const decoded = jwt.verify(
            header.slice(7),
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        const id = Number(decoded.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(401).json({success:false});
        }

        const [users] = await db.query(
            "SELECT id, role FROM users WHERE id = ?",
            [id]
        );

        if (!users.length || users[0].role !== decoded.role) {
            return res.status(403).json({success:false});
        }

        req.user = users[0];
        next();

    } catch {
        res.status(401).json({
            success: false,
            message: "Invalid session."
        });
    }
});

function scope(user) {
    if (user.role === "admin") {
        return ["1=1", []];
    }

    if (user.role === "officer") {
        return ["c.assigned_officer_id = ?", [user.id]];
    }

    return ["c.student_id = ?", [user.id]];
}

async function findComplaint(user, id) {
    const [where, params] = scope(user);

    const [rows] = await db.query(`
        SELECT c.id, c.title, c.category, c.status,
               c.created_at, c.resolution
        FROM complaints c
        WHERE ${where} AND c.id = ?
    `, [...params, id]);

    return rows[0];
}

router.get("/complaints", async (req, res) => {

    const [where, params] = scope(req.user);

    const [rows] = await db.query(`
        SELECT c.id, c.title, c.category,
               c.status, c.created_at
        FROM complaints c
        WHERE ${where}
        ORDER BY c.created_at DESC
        LIMIT 100
    `, params);

    res.json({
        success: true,
        role: req.user.role,
        complaints: rows
    });
});

router.get("/complaints/:id/history", async (req, res) => {

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({success:false});
    }

    const complaint = await findComplaint(req.user, id);

    if (!complaint) {
        return res.status(404).json({
            success: false,
            message: "Complaint not found."
        });
    }

    const [where, params] = scope(req.user);

    const [events] = await db.query(`
        SELECT e.event_type, e.old_status,
               e.new_status, e.created_at,
               NOT (
                   e.old_officer_id <=> e.new_officer_id
               ) AS assignment_changed
        FROM complaint_events e
        JOIN complaints c ON c.id = e.complaint_id
        WHERE ${where} AND c.id = ?
        ORDER BY e.id ASC
    `, [...params, id]);

    res.json({success:true, complaint, events});
});

router.get("/notifications", async (req, res) => {

    const [notifications] = await db.query(`
        SELECT CAST(id AS CHAR) AS id,
               complaint_id, title, message,
               is_read, created_at
        FROM portal_notifications
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 100
    `, [req.user.id]);

    const [counts] = await db.query(`
        SELECT COUNT(*) AS unread
        FROM portal_notifications
        WHERE user_id = ? AND is_read = 0
    `, [req.user.id]);

    res.json({
        success:true,
        notifications,
        unread:Number(counts[0].unread)
    });
});

router.put("/notifications/read-all", async (req, res) => {

    await db.query(`
        UPDATE portal_notifications
        SET is_read = 1
        WHERE user_id = ?
    `, [req.user.id]);

    res.json({success:true});
});

router.get("/complaints/:id/receipt", async (req, res) => {

    if (req.user.role !== "student") {
        return res.status(403).json({success:false});
    }

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({success:false});
    }

    const c = await findComplaint(req.user, id);

    if (!c) {
        return res.status(404).json({success:false});
    }

    const doc = new PDFDocument({
        size: "A4",
        margin: 50
    });

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        `attachment; filename="Complaint-${id}.pdf"`
    );

    doc.pipe(res);

    doc.fontSize(22)
       .fillColor("#172554")
       .text("Student Rights AI", {align:"center"});

    doc.moveDown();

    doc.fontSize(16)
       .text("Official System Complaint Receipt", {
           align:"center"
       });

    doc.moveDown(2);
    doc.fillColor("#0f172a").fontSize(12);

    doc.text("Complaint ID: #" + c.id);
    doc.moveDown();

    doc.text("Category: " + c.category);
    doc.moveDown();

    doc.text("Status: " +
        String(c.status).replace(/_/g," ").toUpperCase()
    );

    doc.moveDown();

    doc.text("Submitted: " +
        new Date(c.created_at).toLocaleString("en-PK", {
            timeZone: "Asia/Karachi"
        })
    );

    doc.moveDown(2);

    doc.fontSize(10)
       .fillColor("#64748b")
       .text("This receipt confirms the complaint record in the system. It is not a legal determination.");

    doc.end();
});


async function getAdvancedReport() {

    const [users] = await db.query(`
        SELECT role, COUNT(*) AS total
        FROM users
        GROUP BY role
    `);

    const [statuses] = await db.query(`
        SELECT status, COUNT(*) AS total
        FROM complaints
        GROUP BY status
    `);

    const [categories] = await db.query(`
        SELECT category, COUNT(*) AS total
        FROM complaints
        GROUP BY category
        ORDER BY total DESC
    `);

    const [monthly] = await db.query(`
        SELECT DATE_FORMAT(created_at, '%Y-%m') AS month,
               COUNT(*) AS total
        FROM complaints
        WHERE created_at >= DATE_FORMAT(
            DATE_SUB(CURDATE(), INTERVAL 11 MONTH),
            '%Y-%m-01'
        )
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY month ASC
    `);

    const [officers] = await db.query(`
        SELECT u.id, u.full_name,
               COUNT(c.id) AS assigned,
               SUM(CASE WHEN c.status IN
                   ('assigned','in_progress')
                   THEN 1 ELSE 0 END) AS active,
               SUM(CASE WHEN c.status = 'resolved'
                   THEN 1 ELSE 0 END) AS resolved
        FROM users u
        LEFT JOIN complaints c
            ON c.assigned_officer_id = u.id
        WHERE u.role = 'officer'
        GROUP BY u.id, u.full_name
        ORDER BY active DESC
    `);

    const [resolution] = await db.query(`
        SELECT COUNT(*) AS measured_cases,
               ROUND(AVG(
                   TIMESTAMPDIFF(
                       SECOND, c.created_at, e.resolved_at
                   ) / 3600
               ), 2) AS average_hours
        FROM complaints c
        JOIN (
            SELECT complaint_id,
                   MIN(created_at) AS resolved_at
            FROM complaint_events
            WHERE new_status = 'resolved'
              AND event_type = 'updated'
            GROUP BY complaint_id
        ) e ON e.complaint_id = c.id
        WHERE e.resolved_at >= c.created_at
    `);

    return {
        users,
        statuses,
        categories,
        monthly,
        officers,
        resolution: resolution[0],
        generated_at: new Date().toISOString()
    };
}

router.get("/admin/report", async (req, res) => {

    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required."
        });
    }

    const report = await getAdvancedReport();

    res.json({success:true, report});
});

router.get("/admin/report.pdf", async (req, res) => {

    if (req.user.role !== "admin") {
        return res.status(403).json({success:false});
    }

    const data = await getAdvancedReport();

    const doc = new PDFDocument({
        size:"A4",
        margin:45
    });

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        'attachment; filename="SLRAIMS-Analytics.pdf"'
    );

    doc.pipe(res);

    doc.fillColor("#172554")
       .fontSize(24)
       .text("Student Rights AI", {align:"center"});

    doc.moveDown();

    doc.fontSize(17)
       .text("Administrative Analytics Report", {
           align:"center"
       });

    doc.moveDown(2);

    function section(title, rows, label) {

        doc.fillColor("#1d4ed8")
            .fontSize(16)
            .text(title);

        doc.moveDown();

        doc.fillColor("#111827").fontSize(11);

        if (!rows.length) {
            doc.text("No records available.");
        }

        for (const row of rows) {
            doc.text(
                String(row[label]) + ": " + row.total
            );
        }

        doc.moveDown();
    }

    section("Registered Users", data.users, "role");
    section("Complaint Status", data.statuses, "status");
    section("Complaint Categories", data.categories, "category");
    section("Monthly Complaints", data.monthly, "month");

    doc.fontSize(16)
       .fillColor("#1d4ed8")
       .text("Officer Workload");

    doc.moveDown();

    doc.fillColor("#111827").fontSize(11);

    for (const o of data.officers) {

        doc.text(
            `${o.full_name}: Assigned ${o.assigned} | ` +
            `Active ${o.active} | Resolved ${o.resolved}`
        );

        doc.moveDown(0.5);
    }

    doc.moveDown();

    doc.text(
        "Average recorded resolution time (hours): " +
        (data.resolution.average_hours ?? "Not available")
    );

    doc.text(
        "Measured cases: " + data.resolution.measured_cases
    );

    doc.moveDown();

    doc.fontSize(10).fillColor("#64748b").text(
        "Generated from system records. Resolution measurements " +
        "include only complaints with recorded resolution events."
    );

    doc.end();
});


router.post("/policy-assist", async (req, res) => {

    if (req.user.role !== "student") {
        return res.status(403).json({success:false});
    }

    const question = req.body.question;

    if (typeof question !== "string" ||
        question.trim().length < 3 ||
        question.length > 1000) {

        return res.status(400).json({
            success:false,
            message:"Enter a valid question."
        });
    }

    const q = question.toLowerCase().trim();

    const rules = [
        {
            match: /attendance|absent|hazri|haziri|حاضری|غیر حاضر/u,
            category: "Attendance",
            terms: ["attendance","absence"]
        },
        {
            match: /exam|marks|paper|result|grade|imtihan|امتحان|نمبر/u,
            category: "Examination",
            terms: ["examination","exam","assessment","result"]
        },
        {
            match: /fee|scholarship|challan|payment|فیس|وظیفہ/u,
            category: "Financial",
            terms: ["fee","scholarship","financial"]
        },
        {
            match: /harassment|bullying|discrimination|tang|hirasan|ہراسانی|ہراساں/u,
            category: "Harassment",
            terms: ["harassment","bullying","discrimination"]
        },
        {
            match: /teacher|class|assignment|ustad|course|استاد/u,
            category: "Academic",
            terms: ["academic","teacher","course"]
        },
        {
            match: /hostel|transport|library|canteen|bus|ہاسٹل|لائبریری/u,
            category: "Facilities",
            terms: ["hostel","transport","library","facilities"]
        }
    ];

    const rule = rules.find(r => r.match.test(q));

    const stop = new Set([
        "what","how","the","about","please",
        "hai","hain","mujhe","mera","meri",
        "kya","ka","ki","ke","ko","mein",
        "aur","for","is","in","of","can",
        "کیا","ہے","میں","کی","کا","اور"
    ]);

    const words = q.match(/[\p{L}\p{N}\p{M}]+/gu) || [];

    const terms = [...new Set([
        ...(rule ? rule.terms : []),
        ...words.filter(w => w.length >= 3 && !stop.has(w))
    ])].slice(0,12);

    if (!terms.length) {
        return res.json({
            success:true,
            category:rule?.category || "Other",
            policies:[]
        });
    }

    const expression = terms.map(() => `
        CASE WHEN LOCATE(
            ?,
            LOWER(CONCAT_WS(
                ' ', title, category, description
            ))
        ) > 0 THEN 1 ELSE 0 END
    `).join(" + ");

    const [policies] = await db.query(`
        SELECT id, title, category,
               LEFT(description, 700) AS excerpt,
               source_url,
               (${expression}) AS score
        FROM policies
        HAVING score > 0
        ORDER BY score DESC, id DESC
        LIMIT 6
    `, terms);

    res.json({
        success:true,
        category:rule?.category || "Other",
        policies
    });
});

router.use((err, req, res, next) => {
    console.error("Advanced API:", err.code || err.message);

    if (res.headersSent) return next(err);

    res.status(500).json({
        success:false,
        message:"Unable to process request."
    });
});

module.exports = router;

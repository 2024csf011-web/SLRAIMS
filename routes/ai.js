const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();
const drafts = new Map();

// Student authentication

function authenticateStudent(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    try {
        const decoded = jwt.verify(
            header.split(" ")[1],
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (decoded.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Student access required."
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

// Extended knowledge base

const knowledge = [
    {
        category: "Examination",
        title: "Examination and Marks Review",
        keywords: [
            "exam", "marks", "result", "grading",
            "paper", "grade", "number", "rechecking",
            "recheck", "gpa", "cgpa", "امتحان", "نمبر"
        ],
        advice:
            "You may request a review of your examination record through the relevant examination department. Include your subject, semester and the exact discrepancy."
    },
    {
        category: "Attendance",
        title: "Attendance Review",
        keywords: [
            "attendance", "absent", "present",
            "short attendance", "hazri", "hazri kam",
            "حاضری"
        ],
        advice:
            "Contact your course instructor or academic department to request verification of your attendance record. Provide the relevant dates and supporting evidence."
    },
    {
        category: "Fees",
        title: "Fee and Payment Concern",
        keywords: [
            "fee", "fees", "payment", "refund",
            "challan", "dues", "fine", "فیس"
        ],
        advice:
            "Contact the finance department for verification of fee payments, challans, refunds or outstanding dues. Keep your payment receipts."
    },
    {
        category: "Scholarship",
        title: "Scholarship and Financial Assistance",
        keywords: [
            "scholarship", "financial aid",
            "financial assistance", "wazifa",
            "merit scholarship", "وظیفہ"
        ],
        advice:
            "Contact the scholarship or student affairs office to confirm eligibility, application deadlines and required documents."
    },
    {
        category: "Harassment",
        title: "Harassment and Student Safety",
        keywords: [
            "harassment", "bullying", "threat",
            "abuse", "blackmail", "unsafe",
            "harass", "ہراسانی"
        ],
        advice:
            "You may contact the authorized harassment committee or student protection office. Keep relevant evidence secure. If you face immediate danger, contact campus security or emergency services."
    },
    {
        category: "Privacy",
        title: "Student Privacy Concern",
        keywords: [
            "privacy", "personal data", "password",
            "data leak", "confidential", "پرائیویسی"
        ],
        advice:
            "Report unauthorized disclosure of personal information to the relevant university administration or IT department. Never share passwords in a complaint."
    },
    {
        category: "Facilities",
        title: "Campus Facilities Concern",
        keywords: [
            "lab", "library", "classroom",
            "water", "electricity", "internet",
            "wifi", "washroom", "canteen",
            "hostel", "transport", "bus"
        ],
        advice:
            "Report campus facility issues to the relevant administration department. Include the location, date and nature of the problem."
    },
    {
        category: "Academic",
        title: "Academic Concern",
        keywords: [
            "teacher", "instructor", "class",
            "subject", "assignment", "course",
            "academic", "lecture", "parhai",
            "استاد", "تعلیم"
        ],
        advice:
            "Contact your academic department or student affairs office regarding academic concerns. Explain the issue clearly and provide relevant details."
    },
    {
        category: "Discrimination",
        title: "Equal Treatment Concern",
        keywords: [
            "discrimination", "unfair",
            "bias", "favoritism", "unfair treatment",
            "na insafi", "ناانصافی"
        ],
        advice:
            "You may report concerns about unequal treatment to the authorized university department. Provide factual details and relevant evidence."
    },
    {
        category: "Admission",
        title: "Admission and Registration Concern",
        keywords: [
            "admission", "registration",
            "enrollment", "semester registration",
            "داخلہ"
        ],
        advice:
            "Contact the admissions or registrar office to verify your admission and registration requirements."
    },
    {
        category: "Technical",
        title: "University Portal Technical Issue",
        keywords: [
            "portal", "website", "login",
            "account", "software", "system error"
        ],
        advice:
            "Contact university IT support regarding technical issues. Provide the error message without sharing your password."
    }
];

// Detect complaint category

function detectCategory(text) {
    const q = text.toLowerCase();

    const ranked = knowledge.map(item => ({
        ...item,
        score: item.keywords.reduce(
            (score, word) =>
                score + (q.includes(word) ? word.length : 0),
            0
        )
    })).sort((a, b) => b.score - a.score);

    return ranked[0].score > 0 ? ranked[0] : {
        category: "Other",
        title: "Student Complaint",
        advice:
            "Contact the relevant university department for assistance."
    };
}

// Generate professional complaint

function generateComplaint(problem) {
    const detected = detectCategory(problem);

    return {
        title: detected.title,
        category: detected.category,
        description:
            "Respected University Administration,\n\n" +
            "I would like to bring the following concern " +
            "to your attention:\n\n" +
            problem.trim() +
            "\n\nI respectfully request that the relevant " +
            "department review this matter and take " +
            "appropriate action according to university policies." +
            "\n\nThank you for your consideration."
    };
}

// Display complaint preview

function previewComplaint(draft) {
    return (
        "COMPLAINT DRAFT\n\n" +
        "Title: " + draft.title + "\n\n" +
        "Category: " + draft.category + "\n\n" +
        "Description:\n" + draft.description +
        "\n\nPlease review the details carefully." +
        "\nType CONFIRM SUBMIT to submit this complaint." +
        "\nType CANCEL to discard it." +
        "\nTo change details, type EDIT followed by your corrected problem."
    );
}

// Save chatbot history

async function sendAnswer(req, res, question, answer, extra = {}) {
    const [result] = await db.query(
        `INSERT INTO chat_history
        (student_id, question, answer)
        VALUES (?, ?, ?)`,
        [req.user.id, question, answer]
    );

    return res.json({
        success: true,
        answer,
        chat_id: result.insertId,
        ...extra
    });
}

// Advanced AI Assistant


router.post("/ask-advanced", authenticateStudent, require("./slr-guide.cjs")(require("../db"),sendAnswer));
router.post(["/ask","/ask-advanced"], authenticateStudent, async (req, res) => {
    try {
        const question = String(
            req.body?.question || ""
        ).trim();

        if (!question || question.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid question."
            });
        }

        const studentId = String(req.user.id);
        const q = question.toLowerCase();

        let pending = drafts.get(studentId);

        if (pending && pending.expires < Date.now()) {
            drafts.delete(studentId);
            pending = null;
        }

        // Cancel complaint

        if (/^(cancel|cancel complaint|discard|rehne do)$/i.test(q)) {
            if (pending?.submitting) {
                return sendAnswer(
                    req, res, question,
                    "Your submission is currently being processed."
                );
            }

            drafts.delete(studentId);

            return sendAnswer(
                req, res, question,
                "Complaint draft cancelled. No complaint was submitted."
            );
        }

        // Confirm complaint submission

        if (/^(confirm submit|confirm complaint)$/i.test(q)) {

            if (!pending || !pending.draft) {
                return sendAnswer(
                    req, res, question,
                    "There is no active complaint draft. Please describe your problem first."
                );
            }

            if (pending.submitting) {
                return sendAnswer(
                    req, res, question,
                    "Your complaint is already being submitted."
                );
            }

            pending.submitting = true;

            const draft = pending.draft;
            let result;

            try {
                [result] = await db.query(
                    `INSERT INTO complaints
                    (student_id, title, category, description, status)
                    VALUES (?, ?, ?, ?, ?)`,
                    [
                        req.user.id,
                        draft.title,
                        draft.category,
                        draft.description,
                        "pending"
                    ]
                );
            } catch (error) {
                pending.submitting = false;
                throw error;
            }

            drafts.delete(studentId);

            const answer =
                "Complaint submitted successfully!\n\n" +
                "Complaint ID: " + result.insertId + "\n" +
                "Title: " + draft.title + "\n" +
                "Category: " + draft.category + "\n" +
                "Status: Pending\n\n" +
                "Your complaint is now available in the Admin Dashboard.";

            try {
                return await sendAnswer(
                    req, res, question, answer,
                    { complaint_id: result.insertId }
                );
            } catch (historyError) {
                return res.json({
                    success: true,
                    answer,
                    complaint_id: result.insertId
                });
            }
        }

        // Track individual complaint

        const tracking = q.match(
            /^(?:track|status|check)(?:\s+complaint)?\s*#?\s*(\d+)$/i
        );

        if (tracking) {

            const complaintId = Number(tracking[1]);

            const [rows] = await db.query(
                `SELECT id, title, category, status, resolution
                 FROM complaints
                 WHERE id = ? AND student_id = ?`,
                [complaintId, req.user.id]
            );

            if (!rows.length) {
                return sendAnswer(
                    req, res, question,
                    "Complaint not found in your account."
                );
            }

            const c = rows[0];

            return sendAnswer(
                req, res, question,
                "Complaint ID: " + c.id +
                "\nTitle: " + c.title +
                "\nCategory: " + c.category +
                "\nStatus: " + c.status +
                "\nResolution: " +
                (c.resolution || "Not available yet.")
            );
        }

        // List student's complaints

        if (/^(my complaints|show complaints|complaint status|track complaints|meri complaints)$/i.test(q)) {

            const [rows] = await db.query(
                `SELECT id, title, status
                 FROM complaints
                 WHERE student_id = ?
                 ORDER BY id DESC LIMIT 20`,
                [req.user.id]
            );

            const answer = rows.length
                ? "YOUR RECENT COMPLAINTS\n\n" +
                  rows.map(c =>
                    "#" + c.id + " - " +
                    c.title + "\nStatus: " + c.status
                  ).join("\n\n")
                : "You have not submitted any complaints yet.";

            return sendAnswer(req, res, question, answer);
        }

        // Edit existing complaint draft

        if (q.startsWith("edit ")) {

            if (pending?.submitting) {
                return sendAnswer(
                    req, res, question,
                    "Please wait for the current submission."
                );
            }

            if (!pending?.draft) {
                return sendAnswer(
                    req, res, question,
                    "Please create a complaint draft first."
                );
            }

            const problem = question.slice(5).trim();

            const draft = generateComplaint(problem);

            drafts.set(studentId, {
                draft,
                expires: Date.now() + 1800000
            });

            return sendAnswer(
                req, res, question,
                previewComplaint(draft)
            );
        }

        // Receive problem details

        if (pending?.waiting) {

            if (question.length < 15) {
                return sendAnswer(
                    req, res, question,
                    "Please provide more details about your problem."
                );
            }

            const draft = generateComplaint(question);

            drafts.set(studentId, {
                draft,
                expires: Date.now() + 1800000
            });

            return sendAnswer(
                req, res, question,
                previewComplaint(draft)
            );
        }

        // Create complaint request

        if (/^(write|create|draft|submit|make|file)\s+(?:a\s+)?complaint\b/i.test(q) ||
            /^(complaint|complain|shikayat)\s*(banao|likho|karni hai|submit karo)$/i.test(q) ||
            q === "شکایت درج کریں") {

            if (pending?.submitting) {
                return sendAnswer(
                    req, res, question,
                    "Please wait for the current submission."
                );
            }

            const problem = question.replace(
                /^(write|create|draft|submit|make|file)\s+(?:a\s+)?complaint\s*[:\-]?\s*/i,
                ""
            ).trim();

            if (problem !== question && problem.length >= 15) {

                const draft = generateComplaint(problem);

                drafts.set(studentId, {
                    draft,
                    expires: Date.now() + 1800000
                });

                return sendAnswer(
                    req, res, question,
                    previewComplaint(draft)
                );
            }

            drafts.set(studentId, {
                waiting: true,
                expires: Date.now() + 1800000
            });

            return sendAnswer(
                req, res, question,
                "Please describe your problem in detail.\n\n" +
                "Include the subject or department, date, " +
                "what happened and your requested solution.\n\n" +
                "I will prepare a complaint for your approval."
            );
        }

        // Greetings

        if (/^(hi|hello|hey|salam|assalam.?o.?alaikum|assalamualaikum|اسلام علیکم)[!. ]*$/i.test(q)) {

            return sendAnswer(
                req, res, question,
                "Welcome to Student Legal Assistant!\n\n" +
                "I can help you with:\n" +
                "- Student rights and university policies\n" +
                "- Examination and attendance concerns\n" +
                "- Fees and scholarships\n" +
                "- Harassment and privacy concerns\n" +
                "- Complaint writing and submission\n" +
                "- Complaint tracking\n\n" +
                "Type WRITE COMPLAINT to begin."
            );
        }

        // Search university policies

        const [policies] = await db.query(
            "SELECT title, category, description, source_url FROM policies"
        );

        const detected = detectCategory(question);

        const stopWords = new Set([
            "what", "how", "the", "can", "are",
            "for", "and", "about", "student",
            "students", "university", "rights",
            "right", "my", "hai", "mera", "meri"
        ]);

        const words = q.match(/[a-z0-9]+/g) || [];

        const ranked = policies.map(policy => {

            const content = (
                policy.title + " " +
                policy.category + " " +
                policy.description
            ).toLowerCase();

            let score = 0;

            words.forEach(word => {
                if (
                    word.length > 2 &&
                    !stopWords.has(word) &&
                    content.includes(word)
                ) {
                    score += 2;
                }
            });

            if (
                detected.category !== "Other" &&
                content.includes(
                    detected.category.toLowerCase()
                )
            ) {
                score += 5;
            }

            return { ...policy, score };

        }).sort((a, b) => b.score - a.score);

        let answer = "";

        if (ranked.length && ranked[0].score > 0) {

            const policy = ranked[0];

            answer =
                policy.title + "\n\n" +
                policy.description;

            if (policy.source_url) {
                answer += "\n\nSource: " + policy.source_url;
            }
        }

        if (detected.category !== "Other") {
            answer +=
                "\n\nRecommended Action:\n" +
                detected.advice;
        }

        if (!answer.trim()) {
            answer =
                "I could not identify a relevant policy. " +
                "Please provide more details about your concern.";
        }

        answer +=
            "\n\nConfirm official rules with the relevant university department." +
            "\n\nTo prepare a complaint, type WRITE COMPLAINT.";

        return sendAnswer(
            req, res, question, answer.trim()
        );

    } catch (error) {

        console.error("Advanced AI Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process your request."
        });
    }
});

// Chat history

router.get("/history", authenticateStudent, async (req, res) => {
    try {

        const [history] = await db.query(
            `SELECT id, question, answer, created_at
             FROM chat_history
             WHERE student_id = ?
             ORDER BY id DESC LIMIT 100`,
            [req.user.id]
        );

        res.json({
            success: true,
            history: history.reverse()
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to load history."
        });
    }
});

// Clear chat history

router.delete("/history", authenticateStudent, async (req, res) => {
    try {

        await db.query(
            "DELETE FROM chat_history WHERE student_id = ?",
            [req.user.id]
        );

        const key = String(req.user.id);

        if (!drafts.get(key)?.submitting) {
            drafts.delete(key);
        }

        res.json({
            success: true,
            message: "Chat history cleared."
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to clear history."
        });
    }
});



module.exports = router;

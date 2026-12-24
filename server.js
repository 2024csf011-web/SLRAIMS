require("dotenv").config();

const express = require("express");
const path = require("path");
const db = require("./db");

const authRoutes = require("./routes/auth");
const complaintRoutes = require("./routes/complaints");
const adminRoutes = require("./routes/admin");
const officerRoutes = require("./routes/officer");
const feedbackRoutes = require("./routes/feedback");
const policyRoutes = require("./routes/policies");

const aiRoutes = require("./routes/ai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/api/ai", aiRoutes);
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/advanced", require("./routes/advanced"));
app.use("/api/admin", adminRoutes);
app.use("/api/officer", officerRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/policies", policyRoutes);

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Student Rights AI Backend is working successfully!"
    });
});

app.get("/api/db-test", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "Database Connected Successfully!"
        });

    } catch (error) {
        console.error("Database Error:", error.code);

        res.status(500).json({
            success: false,
            message: "Database Connection Failed!"
        });
    }
});

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found."
    });
});

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("Database Connected Successfully!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log("====================================");
            console.log("Student Rights AI Backend Started");
            console.log(`Server: http://localhost:${PORT}`);
            console.log("Authentication API Connected");
            console.log("Complaint API Connected");
            console.log("Admin API Connected");
            console.log("Officer API Connected");
            console.log("Feedback API Connected");
            console.log("Policies API Connected");
            console.log("====================================");
        });

    } catch (error) {
        console.error("Database Connection Failed:", error.code);
    }
}

startServer();
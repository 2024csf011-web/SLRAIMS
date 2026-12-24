(function () {
    function init() {
        const input = document.getElementById("userInput");
        const form = document.getElementById("chatForm");

        if (!input || !form) return;
        if (document.getElementById("smartComplaint")) return;

        const panel = document.createElement("section");

        panel.id = "smartComplaint";

        panel.innerHTML = `
            <div class="smart-header">
                <h3>Smart Complaint Generator</h3>
                <p>Describe your problem and prepare a formal complaint.</p>
            </div>

            <textarea id="smartProblem" rows="4"
                maxlength="3000"
                placeholder="Describe your problem in English, Urdu or Roman Urdu..."></textarea>

            <button type="button" id="generateDraft">
                Generate Complaint
            </button>

            <div id="draftPreview" hidden>

                <h3>Review Your Complaint</h3>

                <label for="draftTitle">Complaint Title</label>
                <input id="draftTitle" maxlength="200">

                <label for="draftCategory">Category</label>
                <input id="draftCategory" maxlength="100">

                <label for="draftDescription">Description</label>
                <textarea id="draftDescription"
                    rows="7" maxlength="10000"></textarea>

                <p>Please verify all details before submission.</p>

                <button type="button" id="submitSmartComplaint">
                    Confirm and Submit Complaint
                </button>

                <button type="button" id="cancelDraft">
                    Cancel
                </button>

            </div>

            <p id="smartStatus" role="status" aria-live="polite"></p>
        `;

        form.parentElement.appendChild(panel);

        const el = id => document.getElementById(id);

        const problem = el("smartProblem");
        const preview = el("draftPreview");
        const status = el("smartStatus");
        const submit = el("submitSmartComplaint");
        const generate = el("generateDraft");
        const cancel = el("cancelDraft");

        function classify(text) {
            const q = text.toLowerCase();

            const rules = [
                {
                    words: /harassment|bullying|discrimination|harass|tang|hirasan|\u06c1\u0631\u0627\u0633\u0627\u06ba/,
                    category: "Harassment",
                    title: "Harassment or Student Safety Concern"
                },
                {
                    words: /exam|marks|result|paper|grade|number|imtihan|\u0627\u0645\u062a\u062d\u0627\u0646/,
                    category: "Examination",
                    title: "Examination and Assessment Concern"
                },
                {
                    words: /fee|fees|scholarship|challan|payment|fees ka|\u0641\u06cc\u0633/,
                    category: "Financial",
                    title: "Fee or Financial Assistance Concern"
                },
                {
                    words: /attendance|absent|hazri|\u062d\u0627\u0636\u0631\u06cc/,
                    category: "Attendance",
                    title: "Attendance Record Concern"
                },
                {
                    words: /teacher|assignment|class|lecture|instructor|course|ustad/,
                    category: "Academic",
                    title: "Academic Affairs Concern"
                },
                {
                    words: /hostel|transport|bus|library|canteen|facility/,
                    category: "Facilities",
                    title: "University Facilities Concern"
                }
            ];

            return rules.find(rule => rule.words.test(q)) || {
                category: "Other",
                title: "Student Concern"
            };
        }

        generate.addEventListener("click", function () {
            const text = problem.value.trim();

            if (text.length < 10) {
                status.textContent =
                    "Please describe your issue in more detail.";
                return;
            }

            const result = classify(text);

            el("draftTitle").value = result.title;
            el("draftCategory").value = result.category;

            el("draftDescription").value =
                "Respected Sir/Madam,\n\n" +
                "I would like to request a review of the following concern:\n\n" +
                text +
                "\n\nI respectfully request that the relevant department review this matter in accordance with applicable university policies and inform me of the next steps.\n\nThank you.";

            preview.hidden = false;

            status.textContent =
                "Complaint draft generated. Review and edit before submitting.";
        });

        cancel.addEventListener("click", function () {
            preview.hidden = true;
            status.textContent = "Draft cancelled.";
        });

        submit.addEventListener("click", async function () {
            const title = el("draftTitle").value.trim();
            const category = el("draftCategory").value.trim();
            const description = el("draftDescription").value.trim();

            if (!title || !category || !description) {
                status.textContent = "Please complete all fields.";
                return;
            }

            if (!confirm("Submit this complaint to the university portal?")) {
                return;
            }

            const token = sessionStorage.getItem("token");

            if (!token) {
                window.location.replace("login.html");
                return;
            }

            submit.disabled = true;
            generate.disabled = true;
            cancel.disabled = true;
            status.textContent = "Submitting complaint...";

            try {
                const response = await fetch("/api/complaints/submit", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token
                    },
                    body: JSON.stringify({
                        title,
                        category,
                        description, ...window.getComplaintIdentity("smartIdentity")
                    })
                });

                const data = await response.json();

                if (response.status === 401 || response.status === 403) {
                    window.location.replace("login.html");
                    return;
                }

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Submission failed.");
                }

                status.textContent =
                    "Complaint submitted successfully! Complaint ID: #" +
                    data.complaint_id;

                const link = document.createElement("a");
                link.href = "my-complaints.html";
                link.textContent = " View My Complaints";
                status.appendChild(link);

                preview.hidden = true;
                problem.value = "";

            } catch (error) {
                status.textContent =
                    "Submission could not be confirmed. Check My Complaints before retrying. " +
                    error.message;
            } finally {
                submit.disabled = false;
                generate.disabled = false;
                cancel.disabled = false;
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

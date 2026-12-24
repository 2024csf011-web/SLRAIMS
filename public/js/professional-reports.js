(function () {

    function init() {

        let user;

        try {
            user = JSON.parse(sessionStorage.getItem("user"));
        } catch {
            return;
        }

        if (!sessionStorage.getItem("token") ||
            !user || user.role !== "admin") return;

        if (document.getElementById("professionalReport")) return;

        const panel = document.createElement("section");

        panel.id = "professionalReport";

        panel.innerHTML = `
            <div class="report-brand">
                <div class="report-university">
                    Multan University of Science and Technology
                </div>

                <p>Department of Computer Science</p>

                <h2>Student Rights and Grievance Management</h2>

                <p>Administrative Performance Report</p>
            </div>

            <div class="report-information">

                <div>
                    <strong>Prepared By</strong>
                    <p id="reportPreparedBy"></p>
                </div>

                <div>
                    <strong>Report Date</strong>
                    <p id="reportDate"></p>
                </div>

                <div>
                    <strong>Classification</strong>
                    <p>Confidential</p>
                </div>

            </div>

            <div class="report-actions">

                <button type="button" id="saveReportPDF">
                    Save as PDF
                </button>

                <button type="button" id="printReport">
                    Print Report
                </button>

                <button type="button" id="downloadReportCSV">
                    Export CSV
                </button>

            </div>

            <p class="report-notice">
                For authorized administrative use only.
            </p>
        `;

        const main = document.querySelector("main")
            || document.body;

        main.prepend(panel);

        document.getElementById("reportPreparedBy").textContent =
            user.full_name || "Administrator";

        function updateDate() {

            document.getElementById("reportDate").textContent =
                new Date().toLocaleString();
        }

        function printReport() {

            updateDate();

            window.print();
        }

        updateDate();

        document.getElementById("saveReportPDF")
            .addEventListener("click", printReport);

        document.getElementById("printReport")
            .addEventListener("click", printReport);

        const exportButton = document.getElementById("exportBtn");

        const newExport = document.getElementById("downloadReportCSV");

        newExport.disabled = !exportButton;

        newExport.addEventListener("click", function () {

            if (exportButton && !exportButton.disabled) {
                exportButton.click();
            }
        });

        window.addEventListener("beforeprint", updateDate);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();

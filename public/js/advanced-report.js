const token = sessionStorage.getItem("token");
const el = id => document.getElementById(id);
let report = null;

if (!token) location.replace("login.html");

function number(value) {
    return Number(value || 0);
}

function node(tag, text, parent, className) {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) element.className = className;

    parent.appendChild(element);

    return element;
}

function chart(id, rows, field) {

    const container = el(id);
    container.replaceChildren();

    if (!rows.length) {
        node("p", "No data available.", container);
        return;
    }

    const max = Math.max(
        1, ...rows.map(r => number(r.total))
    );

    rows.forEach(row => {

        const item = node(
            "div", "", container, "chart-row"
        );

        const label = node(
            "div", "", item, "chart-label"
        );

        node("span",
            String(row[field]).replace(/_/g," "),
            label
        );

        node("strong", row.total, label);

        const bar = document.createElement("progress");

        bar.max = max;
        bar.value = number(row.total);
        bar.setAttribute(
            "aria-label",
            row[field] + ": " + row.total
        );

        item.appendChild(bar);
    });
}

async function load() {

    try {

        const response = await fetch(
            "/api/advanced/admin/report",
            {headers:{Authorization:"Bearer " + token}}
        );

        if (response.status === 401) {
            location.replace("login.html");
            return;
        }

        if (response.status === 403) {
            throw new Error("Admin access required.");
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Report unavailable.");
        }

        report = data.report;

        el("totalStudents").textContent = number(
            report.users.find(u => u.role === "student")?.total
        );

        el("totalOfficers").textContent = number(
            report.users.find(u => u.role === "officer")?.total
        );

        el("totalComplaints").textContent =
            report.statuses.reduce(
                (sum,x) => sum + number(x.total), 0
            );

        el("resolutionTime").textContent =
            report.resolution.average_hours ?? "--";

        chart("statusChart",report.statuses,"status");
        chart("categoryChart",report.categories,"category");
        chart("monthlyChart",report.monthly,"month");

        const table = el("officerTable");

        table.replaceChildren();

        report.officers.forEach(o => {
            const row = node("tr","",table);
            node("td",o.full_name,row);
            node("td",o.assigned,row);
            node("td",o.active,row);
            node("td",o.resolved,row);
        });

        el("reportStatus").textContent =
            "Last updated: " + new Date().toLocaleString() +
            " | Resolution cases measured: " +
            report.resolution.measured_cases;

    } catch (error) {

        el("reportStatus").textContent = error.message;
    }
}

function download(blob, name) {

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = name;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url),1000);
}

function csvCell(value) {

    let text = String(value ?? "");

    if (/^[=+\-@\t\r\n]/.test(text)) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g,'""') + '"';
}

el("exportCSV").addEventListener("click", () => {

    if (!report) return;

    const rows = [
        ["Section","Label","Total"]
    ];

    report.users.forEach(r =>
        rows.push(["Users",r.role,r.total])
    );

    report.statuses.forEach(r =>
        rows.push(["Status",r.status,r.total])
    );

    report.categories.forEach(r =>
        rows.push(["Category",r.category,r.total])
    );

    report.monthly.forEach(r =>
        rows.push(["Month",r.month,r.total])
    );

    report.officers.forEach(r => {
        rows.push(["Officer assigned",r.full_name,r.assigned]);
        rows.push(["Officer active",r.full_name,r.active]);
        rows.push(["Officer resolved",r.full_name,r.resolved]);
    });

    rows.push([
        "Resolution",
        "Average hours",
        report.resolution.average_hours
    ]);

    rows.push([
        "Resolution",
        "Measured cases",
        report.resolution.measured_cases
    ]);

    const csv = rows.map(r =>
        r.map(csvCell).join(",")
    ).join("\r\n");

    download(
        new Blob([csv],{type:"text/csv;charset=utf-8"}),
        "SLRAIMS-Analytics.csv"
    );
});

el("exportPDF").addEventListener("click", async () => {

    try {

        const response = await fetch(
            "/api/advanced/admin/report.pdf",
            {headers:{Authorization:"Bearer " + token}}
        );

        if (!response.ok) {
            throw new Error("PDF unavailable.");
        }

        download(
            await response.blob(),
            "SLRAIMS-Analytics.pdf"
        );

    } catch(e) {
        el("reportStatus").textContent = e.message;
    }
});

el("refresh").addEventListener("click", load);

if (token) load();

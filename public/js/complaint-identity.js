(function () {

    function createFields(container, prefix) {

        if (document.getElementById(prefix + "Type")) return;

        const section = document.createElement("section");

        section.className = "complaint-identity";

        section.innerHTML = `
            <h3>Complaint Against</h3>
            <p>Select the person or organization involved.</p>

            <label for="${prefix}Type">Complaint Against</label>

            <select id="${prefix}Type">
                <option value="unspecified">Not Sure</option>
                <option value="person">Individual Person</option>
                <option value="department">University Department</option>
                <option value="university">University Management</option>
            </select>

            <div id="${prefix}Person" hidden>
                <label>Person's Full Name</label>
                <input id="${prefix}Name"
                    maxlength="150"
                    placeholder="Enter name if known">

                <label>Employee ID (Optional)</label>
                <input id="${prefix}Employee"
                    maxlength="100"
                    placeholder="EMP-001">
            </div>

            <div id="${prefix}DepartmentBox" hidden>
                <label>Department Name</label>
                <input id="${prefix}Department"
                    maxlength="100"
                    placeholder="Enter department">
            </div>

            <small>
                Identity details will be reviewed by authorized staff.
                Do not enter another person's CNIC.
            </small>
        `;

        container.prepend(section);

        const type = document.getElementById(prefix + "Type");

        function update() {

            document.getElementById(prefix + "Person").hidden =
                type.value !== "person";

            document.getElementById(prefix + "DepartmentBox").hidden =
                !["person", "department"].includes(type.value);
        }

        type.addEventListener("change", update);

        container.closest("form")?.addEventListener("reset", () => {
            setTimeout(update, 0);
        });

        update();
    }

    window.getComplaintIdentity = function (prefix) {

        const value = suffix =>
            document.getElementById(prefix + suffix)?.value.trim() || "";

        const type = value("Type") || "unspecified";

        return {
            against_type: type,
            accused_name: type === "person" ? value("Name") : "",
            accused_employee_id: type === "person" ? value("Employee") : "",
            accused_department:
                ["person", "department"].includes(type)
                    ? value("Department") : ""
        };
    };

    function init() {

        const form = document.getElementById("complaintForm");

        if (form) {
            createFields(form, "normalIdentity");
        }

        const preview = document.getElementById("draftPreview");

        if (preview) {
            createFields(preview, "smartIdentity");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    window.addEventListener("load", init);

})();

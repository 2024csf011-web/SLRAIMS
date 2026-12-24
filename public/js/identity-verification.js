window.addIdentityVerification = function (c) {

    const body = document.getElementById("detailsBody");

    if (!body) return;

    const panel = document.createElement("section");

    panel.className = "identity-verification";

    const heading = document.createElement("h3");
    heading.textContent = "Identity Verification";
    panel.appendChild(heading);

    const details = document.createElement("p");

    details.textContent =
        "Complaint Against: " + (c.against_type || "unspecified") +
        " | Reported Person: " + (c.accused_name || "Not specified");

    panel.appendChild(details);

    body.appendChild(panel);

    if (Number(c.identity_verified) === 1) {

        const verified = document.createElement("p");
        verified.className = "identity-success";
        verified.textContent = "Identity Verified";
        panel.appendChild(verified);

        return;
    }

    if (
        !["person","unspecified"].includes(c.against_type) ||
        !["pending","assigned","in_progress"].includes(c.status)
    ) {
        return;
    }

    panel.insertAdjacentHTML("beforeend", `
        <p>Verify the reported person's identity against official university records.</p>

        <label>Official Employee Name</label>
        <input id="verifyName" maxlength="150">

        <label>Employee ID</label>
        <input id="verifyEmployee" maxlength="100">

        <label>Department</label>
        <input id="verifyDepartment" maxlength="100">

        <label>Verified CNIC Number</label>
        <input id="verifyCNIC"
            type="password"
            inputmode="numeric"
            maxlength="15"
            autocomplete="off"
            placeholder="XXXXX-XXXXXXX-X">

        <label class="verify-check">
            <input type="checkbox" id="verifyConfirmed">
            I have confirmed the identity using official university records.
        </label>

        <button type="button" id="verifyIdentityBtn">
            Verify Identity
        </button>

        <p id="verifyResult" role="status"></p>
    `);

    const el = id => panel.querySelector("#" + id);

    el("verifyName").value = c.accused_name || "";
    el("verifyEmployee").value = c.accused_employee_id || "";
    el("verifyDepartment").value = c.accused_department || "";

    const btn = el("verifyIdentityBtn");

    btn.addEventListener("click", async () => {

        const result = el("verifyResult");

        const cnic = el("verifyCNIC").value.trim();

        if (!/^\d{13}$/.test(cnic.replace(/-/g,"")) ||
            !el("verifyConfirmed").checked) {

            result.textContent =
                "Enter valid CNIC and confirm official verification.";

            return;
        }

        if (!confirm("Confirm identity verification and activate the complaint restriction?")) {
            return;
        }

        btn.disabled = true;

        try {

            const response = await fetch(
                `/api/admin/complaints/${c.id}/verify-identity`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " +
                            sessionStorage.getItem("token")
                    },
                    body: JSON.stringify({
                        cnic,
                        confirmed: true,
                        full_name: el("verifyName").value.trim(),
                        employee_id: el("verifyEmployee").value.trim(),
                        department: el("verifyDepartment").value.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Verification failed.");
            }

            el("verifyCNIC").value = "";

            panel.replaceChildren();

            const success = document.createElement("p");

            success.className = "identity-success";

            success.textContent =
                "Identity Verified. Active complaint restriction enabled.";

            panel.appendChild(success);

        } catch (error) {

            result.textContent = error.message;

        } finally {

            btn.disabled = false;
        }
    });
};

(function () {
    async function init() {
        const token = sessionStorage.getItem("token");
        if (!token) return;

        const panel = document.createElement("section");

        panel.id = "studentWhatsAppSettings";

        panel.innerHTML = `
            <h2>WhatsApp Settings</h2>
            <p>Manage your complaint notifications.</p>

            <form id="waSettingsForm">
                <label for="waPhone">WhatsApp Number</label>

                <input id="waPhone" type="tel"
                    maxlength="20"
                    placeholder="+92 3XX XXXXXXX">

                <label class="wa-consent">
                    <input type="checkbox" id="waConsent">
                    Receive complaint updates on WhatsApp
                </label>

                <button type="submit" id="waSave" disabled>
                    Save Notification Settings
                </button>

                <p id="waResult" role="status"></p>
            </form>
        `;

        const target = document.querySelector(".main-content")
            || document.querySelector(".main")
            || document.querySelector("main")
            || document.body;

        target.appendChild(panel);

        const el = id => document.getElementById(id);

        const headers = {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
        };

        try {
            const response = await fetch(
                "/api/auth/notification-settings",
                {headers}
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error("Unable to load settings.");
            }

            el("waPhone").value = data.settings.phone || "";

            el("waConsent").checked =
                Number(data.settings.whatsapp_consent) === 1;

            el("waSave").disabled = false;

        } catch {
            el("waResult").textContent =
                "Unable to load notification settings.";
        }

        el("waSettingsForm").addEventListener("submit", async e => {
            e.preventDefault();

            el("waSave").disabled = true;

            try {
                const response = await fetch(
                    "/api/auth/notification-settings",
                    {
                        method: "PUT",
                        headers,
                        body: JSON.stringify({
                            phone: el("waPhone").value.trim(),
                            whatsapp_consent: el("waConsent").checked
                        })
                    }
                );

                const data = await response.json();

                el("waResult").textContent =
                    data.message || "Unable to save settings.";

            } catch {
                el("waResult").textContent = "Connection failed.";
            } finally {
                el("waSave").disabled = false;
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",init);
    } else {
        init();
    }
})();

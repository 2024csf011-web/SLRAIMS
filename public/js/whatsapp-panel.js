window.addWhatsAppPanel = function (c) {

    const body = document.getElementById("detailsBody");

    if (!body) return;

    document.getElementById("whatsappPanel")?.remove();

    const panel = document.createElement("section");

    panel.id = "whatsappPanel";
    panel.className = "whatsapp-panel";

    panel.innerHTML = `
        <div class="wa-heading">
            <i class="fa-brands fa-whatsapp"></i>
            <div>
                <h3>WhatsApp Notification</h3>
                <p>Student Communication Service</p>
            </div>
        </div>

        <div id="waInformation"></div>

        <button type="button" id="waSendButton">
            <i class="fa-brands fa-whatsapp"></i>
            Send WhatsApp Notification
        </button>

        <small>
            WhatsApp will open with a prepared message.
            Press Send to deliver the notification.
        </small>
    `;

    body.appendChild(panel);

    const info = panel.querySelector("#waInformation");
    const btn = panel.querySelector("#waSendButton");

    const consent = Number(c.whatsapp_consent) === 1;

    const phone = String(c.student_phone || "")
        .replace(/[\s()+-]/g, "");

    const validPhone =
        /^(923\d{9}|03\d{9})$/.test(phone);

    if (!consent || !validPhone) {

        btn.disabled = true;

        info.textContent = !consent
            ? "Student has not enabled WhatsApp notifications."
            : "Valid student phone number is unavailable.";

        return;
    }

    info.textContent =
        "Notifications enabled | Current status: " +
        String(c.status).replace(/_/g, " ");

    btn.addEventListener("click", function () {

        window.sendComplaintWhatsApp(
            c.student_phone,
            c.id,
            c.status
        );

    });

};

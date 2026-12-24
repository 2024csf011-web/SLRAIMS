(function () {

    window.sendComplaintWhatsApp = function (phone, id, status) {

        let number = String(phone || "")
            .replace(/[\s()+-]/g, "");

        if (/^03\d{9}$/.test(number)) {
            number = "92" + number.slice(1);
        }

        if (!/^923\d{9}$/.test(number)) {
            alert("Student phone number is missing or invalid.");
            return;
        }

        const statuses = {
            pending: "Pending",
            assigned: "Assigned",
            in_progress: "In Progress",
            resolved: "Resolved",
            rejected: "Rejected"
        };

        const currentStatus = statuses[status];

        if (!currentStatus) {
            alert("Invalid complaint status.");
            return;
        }

        const message =
            "Student Rights AI\n\n" +
            "Dear Student,\n\n" +
            "Your complaint #" + id +
            " has the following status:\n\n" +
            "Status: " + currentStatus + "\n\n" +
            "Please visit your student dashboard for further details.\n\n" +
            "Thank you.";

        const url =
            "https://wa.me/" + number +
            "?text=" + encodeURIComponent(message);

        window.open(url, "_blank", "noopener,noreferrer");
    };

})();

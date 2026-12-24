(function () {

    function alignTools() {

        const theme = document.getElementById(
            "modern-theme-toggle"
        );

        const notifications = document.getElementById(
            "notificationWidget"
        );

        if (!theme && !notifications) return;

        let tools = document.getElementById(
            "slraimsHeaderTools"
        );

        if (!tools) {

            tools = document.createElement("div");

            tools.id = "slraimsHeaderTools";

            tools.setAttribute(
                "aria-label",
                "Display and notification controls"
            );

            const header = document.querySelector(
                ".topbar, .top-bar, .dashboard-header"
            );

            if (header) {

                header.appendChild(tools);

            } else {

                const fallback = document.createElement("div");

                fallback.className = "slraims-tools-fallback";

                fallback.appendChild(tools);

                const main = document.querySelector("main");

                if (main) {
                    main.prepend(fallback);
                } else {
                    document.body.prepend(fallback);
                }
            }
        }

        if (theme && theme.parentElement !== tools) {
            tools.appendChild(theme);
        }

        if (notifications &&
            notifications.parentElement !== tools) {

            tools.appendChild(notifications);
        }
    }

    if (document.readyState === "complete") {

        alignTools();

    } else {

        window.addEventListener("load", alignTools, {
            once: true
        });
    }

})();

(function () {
    function init() {
        if (document.getElementById("modern-theme-toggle")) return;

        const button = document.createElement("button");

        button.id = "modern-theme-toggle";
        button.type = "button";

        function applyTheme(dark) {
            document.documentElement.classList.toggle(
                "modern-dark", dark
            );

            button.textContent = dark
                ? "Light Mode"
                : "Dark Mode";

            button.setAttribute("aria-pressed", String(dark));

            try {
                localStorage.setItem(
                    "slraims-theme",
                    dark ? "dark" : "light"
                );
            } catch (e) {}
        }

        let dark = false;

        try {
            dark = localStorage.getItem(
                "slraims-theme"
            ) === "dark";
        } catch (e) {}

        button.addEventListener("click", function () {
            applyTheme(
                !document.documentElement.classList.contains(
                    "modern-dark"
                )
            );
        });

        document.body.appendChild(button);
        applyTheme(dark);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

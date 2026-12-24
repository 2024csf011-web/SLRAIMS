(function () {

    function init() {

        const form = document.getElementById("chatForm");

        if (!form || document.getElementById("aiModeSelect")) return;

        const panel = document.createElement("div");

        panel.className = "ai-mode-panel";

        panel.innerHTML = `
            <div class="ai-mode-heading">
                <i class="fa-solid fa-brain"></i>
                <div>
                    <strong>AI Assistant Mode</strong>
                    <small id="aiModeDescription"></small>
                </div>
            </div>

            <select id="aiModeSelect" aria-label="AI Assistant Mode">
                <option value="original">Original Assistant</option>
                <option value="local">Advanced AI - Qwen 2.5</option>
            </select>
        `;

        form.before(panel);

        const select = document.getElementById("aiModeSelect");
        const description = document.getElementById("aiModeDescription");

        select.value = sessionStorage.getItem(
            "slraims-ai-mode"
        ) === "local" ? "local" : "original";

        function update() {

            sessionStorage.setItem(
                "slraims-ai-mode",
                select.value
            );

            description.textContent = select.value === "local"
                ? "Generative AI, conversation memory and policy guidance"
                : "Complaint submission, tracking and existing services";

        }

        select.addEventListener("change", update);

        update();

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();

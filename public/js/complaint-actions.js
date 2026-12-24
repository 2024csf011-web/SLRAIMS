(function () {

    function decorateButtons() {

        const actions = [
            {
                selector: 'button[onclick^="viewComplaint("]',
                icon: "fa-eye",
                label: "View"
            },
            {
                selector: 'button[onclick^="assignComplaint("]',
                icon: "fa-user-plus",
                label: "Assign"
            },
            {
                selector: 'button[onclick^="rejectComplaint("]',
                icon: "fa-circle-xmark",
                label: "Reject"
            }
        ];

        actions.forEach(action => {

            document.querySelectorAll(action.selector)
                .forEach(button => {

                    if (button.dataset.modernAction) return;

                    button.dataset.modernAction = "true";

                    const icon = document.createElement("i");

                    icon.className = "fa-solid " + action.icon;

                    icon.setAttribute("aria-hidden", "true");

                    const label = document.createElement("span");

                    label.textContent = action.label;

                    button.replaceChildren(icon, label);

                });
        });
    }

    function init() {

        decorateButtons();

        const table = document.querySelector(".table-wrap");

        if (table) {

            const observer = new MutationObserver(decorateButtons);

            observer.observe(table, {
                childList: true,
                subtree: true
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();

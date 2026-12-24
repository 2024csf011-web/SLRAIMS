(function () {

    function init() {

        const chat = document.getElementById("chatBody");
        const form = document.getElementById("chatForm");
        const input = document.getElementById("userInput");

        if (!chat || !form || !input) return;
        if (document.getElementById("aiProTools")) return;

        const panel = document.createElement("section");
        panel.id = "aiProTools";

        panel.innerHTML = `
            <div class="ai-pro-header">
                <h3>Conversation Tools</h3>

                <select id="aiPromptLanguage" aria-label="Suggested question language">
                    <option value="en">English</option>
                    <option value="roman">Roman Urdu</option>
                    <option value="ur">Urdu</option>
                </select>
            </div>

            <div id="aiSuggestions"></div>

            <div class="ai-pro-actions">
                <button type="button" id="aiCopyAnswer">
                    Copy Last Answer
                </button>

                <button type="button" id="aiExportChat">
                    Download Conversation
                </button>
            </div>

            <input type="search" id="aiFindChat"
                placeholder="Find a message in conversation..."
                aria-label="Find message">

            <p id="aiToolStatus" role="status"
               aria-live="polite"></p>
        `;

        form.parentElement.insertBefore(panel, form);

        const el = id => document.getElementById(id);

        const prompts = {
            en: [
                "What are my student rights?",
                "My attendance record is incorrect.",
                "How can I submit a complaint?",
                "How can I track my complaint?"
            ],

            roman: [
                "Mere student rights kya hain?",
                "Meri attendance galat lagayi gayi hai.",
                "Complaint kaise submit karun?",
                "Apni complaint ka status kaise check karun?"
            ],

            ur: [
                "میرے طلبہ کے حقوق کیا ہیں؟",
                "میری حاضری غلط لگائی گئی ہے۔",
                "میں شکایت کیسے درج کروں؟",
                "میری شکایت کی موجودہ صورتحال کیا ہے؟"
            ]
        };

        function renderPrompts() {

            const list = el("aiSuggestions");
            const lang = el("aiPromptLanguage").value;

            list.replaceChildren();

            prompts[lang].forEach(question => {

                const button = document.createElement("button");

                button.type = "button";
                button.textContent = question;

                button.addEventListener("click", () => {
                    input.value = question;
                    input.focus();
                });

                list.appendChild(button);
            });
        }

        function messages() {

            return Array.from(
                chat.querySelectorAll(".chat-message")
            ).map(message => {

                const bubble = message.querySelector(".bubble");

                return {
                    element:message,
                    sender:message.classList.contains("user")
                        ? "You" : "Assistant",
                    text:bubble?.textContent.trim() || ""
                };

            }).filter(m => m.text);
        }

        el("aiPromptLanguage").addEventListener(
            "change", renderPrompts
        );

        el("aiCopyAnswer").addEventListener("click", async () => {

            const answer = messages()
                .filter(m => m.sender === "Assistant")
                .at(-1);

            if (!answer) {
                el("aiToolStatus").textContent =
                    "No assistant answer available.";
                return;
            }

            try {

                await navigator.clipboard.writeText(answer.text);

                el("aiToolStatus").textContent =
                    "Answer copied successfully.";

            } catch {

                el("aiToolStatus").textContent =
                    "Copy unavailable. Please copy manually.";
            }
        });

        el("aiExportChat").addEventListener("click", () => {

            const history = messages();

            if (!history.length) {
                el("aiToolStatus").textContent =
                    "No conversation available.";
                return;
            }

            if (!confirm(
                "Download your displayed conversation? It may contain private information."
            )) return;

            const text =
                "STUDENT RIGHTS AI\n" +
                "Conversation Export\n\n" +
                history.map(m =>
                    m.sender + ":\n" + m.text
                ).join("\n\n--------------------\n\n");

            const blob = new Blob(
                [text],
                {type:"text/plain;charset=utf-8"}
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "Student-Rights-Conversation.txt";
            link.click();

            setTimeout(() => URL.revokeObjectURL(url),1000);

            el("aiToolStatus").textContent =
                "Conversation download prepared.";
        });

        function searchChat() {

            const query = el("aiFindChat")
                .value.trim().toLowerCase();

            messages().forEach(m => {

                m.element.classList.toggle(
                    "ai-search-match",
                    !!query && m.text.toLowerCase().includes(query)
                );
            });
        }

        el("aiFindChat").addEventListener("input", searchChat);

        renderPrompts();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();

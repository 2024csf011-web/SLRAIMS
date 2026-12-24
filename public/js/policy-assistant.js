(function () {

    function init() {

        const form = document.getElementById("chatForm");

        if (!form || document.getElementById("policyAssistant")) return;

        const panel = document.createElement("section");
        panel.id = "policyAssistant";

        panel.innerHTML = `
            <h2 id="paHeading">Intelligent Policy Assistant</h2>

            <div class="pa-languages">
                <button type="button" data-lang="en">English</button>
                <button type="button" data-lang="ur">Urdu</button>
                <button type="button" data-lang="roman">Roman Urdu</button>
            </div>

            <label for="paQuestion" id="paLabel">
                Describe your university concern
            </label>

            <textarea id="paQuestion" rows="4"
                maxlength="1000"></textarea>

            <button type="button" id="paSearch">
                Find Relevant Policies
            </button>

            <p id="paStatus" role="status"
               aria-live="polite"></p>

            <div id="paResults"></div>
        `;

        form.parentElement.appendChild(panel);

        const el = id => document.getElementById(id);

        const translations = {

            en: {
                heading: "Intelligent Policy Assistant",
                label: "Describe your university concern",
                placeholder: "Example: My attendance record is incorrect.",
                search: "Find Relevant Policies",
                searching: "Searching university policies...",
                category: "Suggested category: ",
                empty: "No matching policy was found. Please contact the relevant university department.",
                found: "Relevant stored policies",
                notice: "Policy information is not a legal determination.",
                invalid: "Please enter your concern."
            },

            roman: {
                heading: "Intelligent Policy Assistant",
                label: "Apna university ka masla batayein",
                placeholder: "Misal: Meri attendance galat lagayi gayi hai.",
                search: "Relevant Policies Talash Karein",
                searching: "University policies talash ki ja rahi hain...",
                category: "Suggested category: ",
                empty: "Relevant policy nahi mili. University ke relevant department se rabta karein.",
                found: "Relevant university policies",
                notice: "Ye policy information hai, legal faisla nahi.",
                invalid: "Apna masla likhein."
            },

            ur: {
                heading: "ذہین پالیسی اسسٹنٹ",
                label: "اپنی یونیورسٹی کا مسئلہ بیان کریں",
                placeholder: "مثال: میری حاضری کا ریکارڈ غلط ہے۔",
                search: "متعلقہ پالیسیاں تلاش کریں",
                searching: "پالیسیاں تلاش کی جا رہی ہیں...",
                category: "تجویز کردہ زمرہ: ",
                empty: "متعلقہ پالیسی نہیں ملی۔ یونیورسٹی کے متعلقہ شعبے سے رابطہ کریں۔",
                found: "متعلقہ یونیورسٹی پالیسیاں",
                notice: "یہ پالیسی کی معلومات ہے، قانونی فیصلہ نہیں۔",
                invalid: "اپنا مسئلہ درج کریں۔"
            }
        };

        let language = "en";
        let busy = false;

        function updateLanguage(lang) {

            language = lang;

            const t = translations[lang];

            el("paHeading").textContent = t.heading;
            el("paLabel").textContent = t.label;
            el("paQuestion").placeholder = t.placeholder;
            el("paSearch").textContent = t.search;

            panel.dir = lang === "ur" ? "rtl" : "ltr";

            panel.querySelectorAll("[data-lang]").forEach(btn => {
                btn.classList.toggle(
                    "active",btn.dataset.lang === lang
                );
                btn.setAttribute(
                    "aria-pressed",
                    String(btn.dataset.lang === lang)
                );
            });
        }

        panel.querySelectorAll("[data-lang]").forEach(btn => {

            btn.addEventListener("click", () => {
                if (!busy) updateLanguage(btn.dataset.lang);
            });
        });

        function add(tag, text, parent) {

            const item = document.createElement(tag);
            item.textContent = text;
            parent.appendChild(item);
            return item;
        }

        el("paSearch").addEventListener("click", async () => {

            if (busy) return;

            const t = translations[language];
            const question = el("paQuestion").value.trim();
            const token = sessionStorage.getItem("token");

            if (question.length < 3) {
                el("paStatus").textContent = t.invalid;
                return;
            }

            if (!token) {
                location.replace("login.html");
                return;
            }

            busy = true;
            el("paSearch").disabled = true;
            el("paStatus").textContent = t.searching;

            const results = el("paResults");
            results.replaceChildren();

            try {

                const response = await fetch(
                    "/api/advanced/policy-assist",
                    {
                        method:"POST",
                        headers:{
                            "Content-Type":"application/json",
                            Authorization:"Bearer " + token
                        },
                        body:JSON.stringify({
                            question,
                            language
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Policy search unavailable."
                    );
                }

                el("paStatus").textContent =
                    t.category + data.category;

                if (!data.policies.length) {
                    add("p",t.empty,results);
                    return;
                }

                add("h3",t.found,results);

                data.policies.forEach(policy => {

                    const card = add("article","",results);
                    card.className = "pa-policy";

                    add("h3",policy.title,card);
                    add("small",policy.category,card);
                    add("p",policy.excerpt,card);

                    try {

                        const url = new URL(policy.source_url);

                        if (["https:","http:"].includes(url.protocol)) {

                            const link = add(
                                "a","View Policy Source",card
                            );

                            link.href = url.href;
                            link.target = "_blank";
                            link.rel = "noopener noreferrer";
                        }

                    } catch {}
                });

                add("small",t.notice,results);

            } catch(error) {

                el("paStatus").textContent = error.message;

            } finally {

                busy = false;
                el("paSearch").disabled = false;
            }
        });

        updateLanguage("en");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",init);
    } else {
        init();
    }

})();

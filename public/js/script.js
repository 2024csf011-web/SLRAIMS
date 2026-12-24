
// =====================================
// STUDENTS LEGAL RIGHTS ASSISTANT AI
// Homepage JavaScript
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    // Mobile Navigation Menu

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    menuToggle.addEventListener("click", function () {

        const isOpen = navLinks.classList.toggle("active");

        menuToggle.setAttribute("aria-expanded", isOpen);

        menuToggle.innerHTML = isOpen
            ? '<i class="fa-solid fa-xmark"></i>'
            : '<i class="fa-solid fa-bars"></i>';

    });


    // Close Mobile Menu

    document.querySelectorAll(".nav-links a").forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.innerHTML =
                '<i class="fa-solid fa-bars"></i>';

        });

    });


    // Notification Message

    const toast = document.getElementById("toast");

    let toastTimer;

    function showToast(message) {

        clearTimeout(toastTimer);

        toast.textContent = message;

        toast.classList.add("show");

        toastTimer = setTimeout(function () {

            toast.classList.remove("show");

        }, 3500);

    }


    
    // =====================================
    // MODULE BUTTONS - WORKING NAVIGATION
    // =====================================

    const modulePages = {

        login: "login.html",

        register: "register.html",

        chatbot: "ai-assistant.html",

        complaint: "complaint.html",

        tracking: "my-complaints.html",

        officer: "login.html",

        feedback: "feedback.html"

    };

    document.querySelectorAll("[data-module]").forEach(function (button) {

        button.addEventListener("click", function (event) {

            event.preventDefault();

            const module = button.dataset.module;

            const page = modulePages[module];

            if (page) {

                window.location.href = page;

            }

        });

    });


    const moduleMessages = {

        login: "Login system will be available soon.",

        register: "Student registration will be available soon.",

        chatbot: "AI Legal Assistant is under development.",

        complaint: "Complaint submission module is coming soon.",

        tracking: "Complaint tracking will be available soon.",

        officer: "Grievance support module is coming soon.",

        feedback: "Student feedback module is coming soon."

    };


    document.querySelectorAll("[data-module]").forEach(function (button) {

        button.addEventListener("click", function () {

            const module = button.dataset.module;

            showToast(
                moduleMessages[module] ||
                "This feature is under development."
            );

        });

    });


    // Back to Top Button

    const backToTop = document.getElementById("backToTop");

    window.addEventListener("scroll", function () {

        if (window.scrollY > 400) {

            backToTop.classList.add("show");

        } else {

            backToTop.classList.remove("show");

        }

    });


    backToTop.addEventListener("click", function () {

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    });


    // Active Navigation Link

    const sections = document.querySelectorAll("section[id], footer[id]");

    const navigationLinks = document.querySelectorAll(".nav-links a");


    function updateNavigation() {

        let currentSection = "home";

        sections.forEach(function (section) {

            const sectionTop = section.offsetTop - 180;

            if (window.scrollY >= sectionTop) {

                currentSection = section.getAttribute("id");

            }

        });


        navigationLinks.forEach(function (link) {

            link.classList.remove("active");

            if (link.getAttribute("href") === "#" + currentSection) {

                link.classList.add("active");

            }

        });

    }


    window.addEventListener("scroll", updateNavigation);

    updateNavigation();


    // Automatic Footer Year

    document.getElementById("currentYear").textContent =
        new Date().getFullYear();


    // Console Message

    console.log("Student Rights AI website loaded successfully.");

});

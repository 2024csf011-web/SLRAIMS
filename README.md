# SLRAIMS

**Students Legal Rights Assistant AI Management System**  
Amanullah Mukhtiar · Department of Computer Science · Multan University of Science and Technology

[Open the Railway demo](https://slraims-production.up.railway.app)

SLRAIMS helps students find university policies, prepare complaints and follow their progress. Students, officers and administrators use separate dashboards. This academic project provides general guidance. Confirm official rules and deadlines with the relevant university office.

## Try the assistant

Sign in as a student. Ask “Meri attendance ghalat lagi hai mujhe kya karna chahiye?” and then “Mere liye complaint likh do” in the same chat. Use fictional details for a demo.

| Attendance guidance | Editable complaint draft |
| --- | --- |
| ![Attendance guidance in Roman Urdu](docs/attendance.webp) | ![Complaint draft with placeholders and editing controls](docs/draft.webp) |

The assistant supports English, Roman Urdu and Urdu. The advanced guide matches a topic and can use Groq to select a suggested next step from a fixed list. It keeps the recent topic in the page for follow-up drafts and falls back to standard guidance without Groq. Editing a draft does not submit a complaint.

## Run locally

The backend uses Node.js, Express and MySQL. The browser interface uses HTML, CSS and JavaScript.

1. Install Node.js with npm and set up a MySQL database. **The schema is not included in this deployment archive.** Obtain a schema-only export from the project owner and import it into an empty database. The deployed setup uses users, complaints, complaint_events, feedback, policies, portal_notifications and chat_history, plus two triggers.
2. Run the following in PowerShell at the repository root on first setup.

~~~powershell
npm ci
Copy-Item .env.example .env
~~~

3. Fill in the database settings in .env. Generate separate random values for JWT_SECRET and CNIC_SECRET. Keep them private and stable. GROQ_API_KEY is optional for the guided assistant.
4. Run npm start and open [localhost](http://localhost:3000). Check the terminal for the database connection message.

## Project files

- **public/** contains dashboards, forms, styles, browser scripts and images.
- **routes/** contains authentication, complaints, policy, feedback, reporting and assistant handlers.
- **server.js** starts Express and mounts the routes.
- **db.js** creates the MySQL connection pool.

Keep passwords, identity records and database exports outside Git. Review contact details, QR codes and photos before making this repository public. Use demo accounts and avoid personal information in chat.

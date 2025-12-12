
E‑comm Billing Frontend (demo)
------------------------------

Files:
- index.html
- styles.css
- app.js

How to use:
1. Place these files into the `frontend/` directory of your project (replace existing ones).
2. This UI calls `/api/invoices` relative to the current origin. If you run the docker-compose stack with the proxy exposing port 8082,
   access the UI via http://localhost:8082/ to interact with the API through the proxy.
3. No build step required — plain HTML/CSS/JS.

Notes:
- Delete is only simulated in UI because demo backend doesn't provide DELETE.
- Export creates a CSV of visible rows.
\nNotes: Clear All will now archive invoices on the server (Postgres). Use the History button to view archived invoices.\n
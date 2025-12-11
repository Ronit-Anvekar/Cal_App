Calculator App (with Postgres) - Updated UI (Full)
==================================================

Contents:
- frontend/  (nginx serving the styled UI)
- backend/   (Node/Express, stores history in Postgres)
- docker-compose.yml

Run:
  docker compose up --build

Notes:
- Clear history: use psql or add button (not included here).
- If you change DB credentials, update docker-compose.yml and rebuild.
  

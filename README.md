# MDMS Phase 1 — Meter Data Management System

React + TypeScript + Vite frontend with JSON Server demo backend. This starter implements Phase 1 navigation and read-only data views for End-user, Zone Admin and Enterprise roles.

## Requirements
- Node.js 20 LTS or newer (includes npm)
- VS Code (recommended)
- Git (optional, for team collaboration)

## Install
1. Extract `MDMS-Phase1.zip`.
2. Open the extracted `MDMS-Phase1` folder in VS Code.
3. Open Terminal → New Terminal.
4. Check versions:
   ```bash
   node -v
   npm -v
   ```
5. Install dependencies:
   ```bash
   npm install
   ```
6. Generate demo database:
   ```bash
   npm run generate:data
   ```
7. Start frontend and JSON Server together:
   ```bash
   npm run dev:all
   ```
8. Open the URL shown by Vite, normally `http://localhost:5173`.

JSON Server runs at `http://localhost:3000`. You can test `http://localhost:3000/zones`, `/users`, `/meters`, `/bills`, `/alerts`.

## Run in two terminals (alternative)
Terminal 1:
```bash
npm run server
```
Terminal 2:
```bash
npm run dev
```

## Demo role links
Open `/login` and choose End-user, Zone admin or Enterprise. Login validation is intentionally a demo only. No real authentication, password storage, payment, email or data mutation is implemented.

## Build and checks
```bash
npm run build
npm run lint
```
`npm run build` creates the production build in `dist/`. `npm run preview` previews it.

## Data generation
`npm run generate:data` overwrites `db.json` with consistent sample data:
- 4 zones, 4 zone admins and 48 customers
- customer meters (some customers have more than one)
- 12 monthly bills for each of the 48 customers (576 bills total)
- daily bill-day readings for the first customer in each zone and hourly/day/week/month/year chart data
- hourly/day/week/month/year chart data
- 24 alerts, 18 notifications, 36 audit log entries
- zone and enterprise settings

The generator creates 12-month bill histories for all 48 customers. Daily readings are generated for one representative customer per zone, and hourly chart data is available for the representative customers.

## Important Phase 1 scope
- Data views are read-only (GET requests only).
- Form screens validate/demo only and do not persist changes.
- No real login/password verification, email sending, payment processing, maps, exports or live alerts.
- Role switching is temporary for demonstration; it is not security.

## Git workflow
Do not commit directly to `main`. Create a feature branch, commit your work, push it and open a Pull Request for teammate review.

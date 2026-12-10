# MDMS Team Application — React Frontend

React + TypeScript + Vite frontend. The normal development setup proxies `/api` requests to the shared ASP.NET Core API at `http://localhost:5046`. The Node.js demo server is retained as an optional legacy utility and is not started by the React development command.

## Requirements
- Node.js 20 LTS or newer (includes npm)
- .NET SDK 10 and a configured MDMS API (see `..\Meter_Database_Management1\README.md`)
- VS Code (recommended)
- Git (optional, for team collaboration)

## Install
1. Open the `MDMS-Team-7` folder in VS Code.
2. Open Terminal → New Terminal.
3. Check versions:
   ```bash
   node -v
   npm -v
   ```
4. Install dependencies:
   ```bash
   npm ci
   ```
5. In another terminal, start the shared ASP.NET Core API from the workspace:
   ```bash
   dotnet run --project ..\Meter_Database_Management1\Backend\MDMS.API --launch-profile http
   ```
6. Start the React frontend:
   ```bash
   npm run dev
   ```
7. Open the URL shown by Vite, normally `http://localhost:5173`.

Vite forwards requests beginning with `/api` to `http://localhost:5046` and preserves the `/api` prefix. To use a different backend origin, set `VITE_API_PROXY_TARGET` in `.env`; the default remains `http://localhost:5046`.

## Optional legacy demo server

The Node.js demo server remains available but is not required for the React app:
```bash
npm run server
```
This server is separate from the shared ASP.NET Core API. The Vite proxy continues to target ASP.NET Core.

## React and ASP.NET Core integration

The React application uses the ASP.NET Core API as its data and authentication source of truth:

- In development, Vite proxies `/api` requests to `VITE_API_PROXY_TARGET` (default `http://localhost:5046`) without removing the `/api` prefix.
- The client uses `VITE_API_BASE_URL` for API requests. It defaults to same-origin `/api`; set it to the deployed API origin plus `/api` when the frontend host does not proxy API traffic.
- Login uses the API's `{ email, password }` contract and stores its JWT in session storage, or local storage when “Remember me” is selected.
- Restored sessions are verified through `/api/settings/profile` and `/api/settings/preferences`. Backend roles map to the React areas: `Customer` → `user`, `ZoneAdmin` → `zone`, and `EnterpriseAdmin` → `enterprise`.
- Dashboard, management, usage, reports, profile, settings, notifications, and meter-import screens use the corresponding role-scoped API routes and DTOs.
- The legacy Node server and JSON fixture remain optional tools; the React application does not use them for its normal API flow.

The .NET API's documented development accounts and seed instructions are in `..\Meter_Database_Management1\README.md`. Run the documented development seeder before using those accounts on a database without Identity accounts.

If password-reset email is enabled, configure the API's `Frontend:BaseUrl` to the React origin (normally `http://localhost:5173`) so reset links open this application. SMTP configuration is documented in the backend README.

## Build and checks
```bash
npm run build
npm run lint
```
`npm run build` creates the production build in `dist/`. `npm run preview` previews it.

## Production configuration

Build the static frontend with the API URL configured in the hosting provider's build environment:

```text
VITE_API_BASE_URL=https://api.example.com/api
```

Keep the `/api` suffix: the ASP.NET Core controllers are mounted under `/api`. If the frontend host instead provides a same-origin reverse proxy for `/api/*`, leave `VITE_API_BASE_URL=/api`. The Vite development proxy is not included in the production build.

Configure the static host to serve `index.html` for React Router paths such as `/login` and `/enterprise/dashboard`, while serving existing assets normally. Use HTTPS for both the frontend and API. Set the API's `Frontend:BaseUrl` to the frontend origin only (for example, `https://app.example.com`); this controls both CORS and password-reset links.

Vite embeds `VITE_*` values into browser assets. Only use public configuration there; never put database credentials, JWT signing keys, SMTP passwords, or other secrets in frontend variables. Restrict any Google Maps browser key to the deployed site origin.

For production, deploy the contents of `dist/` to a static host with SPA fallback enabled. Deploy the ASP.NET Core API separately and configure its secrets as host-side environment variables (see the backend README). Apply database migrations as a reviewed deployment step; do not run development seed commands against production.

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

## Optional legacy demo data

`npm run generate:data` overwrites `db.json` for the retained Node.js demo server. This fixture is not used by the React-to-.NET integration.

## Git workflow
Do not commit directly to `main`. Create a feature branch, commit your work, push it and open a Pull Request for teammate review.

The Enterprise map uses the backend's zone summary API. To display Google Maps, copy `.env.example` to `.env`, set `VITE_GOOGLE_MAPS_KEY`, restrict it to your development origin, and restart Vite. Zone summaries remain available in the table when no map key is configured.

The API records logout events and the React client removes the stored JWT. The backend currently validates JWTs until their expiry and does not revoke them at logout; server-side token revocation would require a backend change.

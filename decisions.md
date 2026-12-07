# Phase 2 integration decisions

## Starting point and the team’s work

This integration starts at upstream commit `86b06f3`. The fork’s earlier Phase 2 branch had an unrelated history and used numeric IDs. The upstream application already has a themed layout, dashboards, detail pages, and billing histories with string IDs. This branch connects those screens to Phase 2 services. Existing URLs, the team seed script, and the source fixture remain available. React 18, Vite 6 and JSON Server continue to run the application. React Router 7 supplies the patched router used for this integration.

## From fixture to a running app

The server makes a local working copy on first use. It keeps user, zone, meter and bill IDs, so an existing address such as `/user/bills/B0001` can still find the bill and its original daily readings. It adds salted password hashes, ownership links, zone coordinates and hourly samples for one meter per zone. This costs time on the initial launch. Later launches open the same working file directly. The sample account creation dates use the earliest stored bill date where available. Those dates are estimates for the training chart.

## Following a sign-in

The existing login form posts the email and password to JSON Server. The server checks a salted scrypt hash and checks account status. A successful response includes public user fields and a random session token. Axios attaches the token to later requests. The browser uses session storage by default or local storage for Remember me. The server keeps its session table in memory. A refresh restores the account, while an API restart requires a new sign-in.

The route wrapper restores the user before mounting the shared layout. React Context supplies the account to the dashboard, navigation and forms. Independently, the server uses that account to scope each request by zone or owner. A visitor who guesses a different meter ID still has to pass the same server check. The local mailbox is deliberately public for a training demonstration.

## Following a customer creation

A zone admin submits the customer form. The server takes the zone from the session, validates the email, creates the account and temporary password, queues a credentials email, and adds an audit entry. These records are written together. The table reloads its current page. Meter changes use the same ownership rules and ensure that the selected customer belongs to the meter’s zone.

## What affects performance

Shared tables pass search terms, filters, sort and page to the API and receive ten rows plus a count. Filtering still scans the in-memory collection. The hourly charts use calendar boundaries in UTC and group the requested readings by hour, day, week of month or month. CSV imports validate the whole batch before applying it in one database write. CSV and PDF libraries load when requested. JSON Server serializes the working file on writes, which suits a single local demo server.

## Where each teammate can work

Dashboard and theme changes remain under `src/pages` and `src/components`. Shared management screens and exports are under `src/features/workspace`. Account and visibility rules are in `scripts/server.mjs`. Database initialization is in `scripts/upgrade-data.mjs`. Changing a frontend guard alone does not grant access to records.

### Dark theme for shared panels and controls
Record tables and popovers now use the same surface color as dashboard cards. Previously the panel used a missing color variable, so its background fell back to white while its text switched to the dark theme. Setting color-scheme on the dark document also lets the browser draw search fields, selects, buttons and checkboxes in dark colors. Both changes use the existing theme toggle and require no extra JavaScript, network requests or per-row work.

### Login contrast in dark mode

The sign-in page had a fixed white background while its heading inherited the dark theme�s pale text. The authentication layout now uses the existing dark palette for its background, text and fields. The rules apply when the theme changes, so there is no extra JavaScript or network request.

### Registration email verification

Creating a customer or zone administrator saves the account and its verification message together. New accounts can sign in after acceptance. Existing demo accounts keep their previous sign-in behavior. A random link expires after 24 hours and can record one decision. Opening the email link displays a confirmation page so mail scanners cannot accept or reject an account by opening a URL.

The local training mailbox keeps a copy and displays delivery status. Configure MDMS_SMTP_URL, MDMS_MAIL_FROM and MDMS_APP_URL in the API process environment for external mail. Use a reachable frontend URL for recipients on another computer. Each registration makes one SMTP submission when configured. A relay failure leaves the local message available. The mailbox contains temporary credentials and decision links, so keep it limited to the local training environment.

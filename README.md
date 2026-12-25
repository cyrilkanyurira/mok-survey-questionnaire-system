# Kariba Municipal Survey System

React and Vite prototype for municipal survey capture and analysis.

## Run locally

1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install`.
3. Run `npm run dev` and open the URL printed by Vite.
4. Sign in with the displayed demo password, `Kariba2026!`, and select a role.

## Workflows

- PR officer allocates field tasks to employees and monitors response totals, daily activity and questionnaire mix.
- Field employees open their assigned tasks, choose Customer or Employee and submit a response.
- IT reviews pending responses and marks them verified.
- Data is stored in browser localStorage. Changes propagate between tabs in the same browser profile.

## Verification

Run `npm test` for data and tally tests and `npm run build` for the production bundle. Run `npm run preview` to preview the bundle.

## Deployment considerations

This is a local prototype. Demo credentials and role selection provide no security. The voucher system authentication details were not supplied. Integrate the municipality's identity provider and enforce authorization on a server before deployment. Replace browser storage with a shared database and API for multi-user use. The sample questionnaires are placeholders pending the official forms. Add server-side validation, audit logging, backups and data retention controls before collecting personal data.

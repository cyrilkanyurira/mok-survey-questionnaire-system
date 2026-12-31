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


## Survey database on Neon

Create a separate Neon project for the survey portal. Copy its PostgreSQL connection string into the survey project's Vercel environment variable `DATABASE_URL`. This does not connect to the voucher application or its database.

Set `SURVEY_PASSWORD` for the prototype's shared login password. Apply both variables to Production and redeploy. The database role must be allowed to create the two survey tables `kariba_survey_state` and `kariba_survey_runtime`. The API creates them on first use. No voucher tables are queried or modified.

For local testing, put the same survey-specific variables in an ignored `.env.local` file. Without DATABASE_URL, local development uses `.survey-data.json`. The deployed API requires Neon and the password setting. Never commit connection strings or passwords.

The shared password is for prototyping. Use individual authentication and verified email addresses before collecting real employee or stakeholder data.

## GPS submission locations

The survey form requests a fresh browser GPS fix when submitted. PR and IT can view coordinates, accuracy and the place label in Responses. The optional place or landmark field supplies a name; otherwise the assigned ward is shown as a fallback.

For automatic place-name lookup, configure SURVEY_REVERSE_GEOCODE_URL to a municipality-approved, self-hosted Nominatim-compatible reverse endpoint. The form asks the enumerator for consent before sending coordinates to that service. No external lookup is made without consent. If lookup fails, the entered name or assigned ward is retained. Use HTTPS and follow your geocoder’s usage and attribution requirements. Browser GPS requires HTTPS or localhost and device permission. GPS indicates device position and can be spoofed.
## Automatic street and landmark lookup

Set the secret GEOAPIFY_API_KEY in the survey project’s Vercel Production environment. Create the key at https://www.geoapify.com/. The server uses Geoapify reverse geocoding and nearby Places search after the enumerator grants lookup permission for the browser session. Coordinates are sent to Geoapify for lookup. Nearby landmarks are searched within 150 metres and are labelled with their distance. Missing or failed results remain unavailable. GPS is retained independently. Review Geoapify plan limits, data attribution and your employee privacy policy before enabling this integration.
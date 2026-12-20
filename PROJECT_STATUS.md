# Make My Marriage V1 status

Updated 20 December 2026. Branch snapshot for `chore/v1-scaffold`. The latest updates cover the Stitch refinements, inclusive copy, wedding title and date validation, and draft recovery. Earlier notes describe their status at the time of verification.

**Current focus** is the Stitch-aligned organiser workspace. The responsive dashboard and Events have been verified in a local production preview, and onboarding uses the same workspace styling.

## Access Denied and Post-Leave on 20 December 2026

Pushed `6c94e2a` on `chore/v1-scaffold`. Vercel marked that revision Ready in Production. Authenticated HTTP checks on Vercel verified both screens, the navigation links, denial of all four private workspace routes after access ended, last-Admin protection and ordinary onboarding for a new organiser. The production check used disposable sessions and records, which were removed. The desktop and mobile browser interaction results below were captured on the local preview and included in the commit.

The app implements the Stitch access cards. Confirmed self-leave opens Post-Leave with Create a New Wedding and Return to Home. Accounts with revoked membership and no other active wedding see Access Denied on private workspace routes. New organisers still reach onboarding. The last-Admin check remains part of the membership transaction.

An isolated browser preview verified Admin removal, the resulting Access Denied screen, voluntary Manager leave and the Post-Leave screen at 390 and 1360 pixels. Both exit links worked. Overview, Events, Members and Wedding Settings denied access after leave, while the last Admin stayed active and had no Leave wedding button. Disposable records were removed. Lint, formatting, type checking, the Turbopack production build and all ten tests passed on Node.js 24. Initial type checking and the first build flagged an optional user ID in the shared workspace context, which was corrected. The first browser pass logged a dynamic-rendering diagnostic. The final build explicitly renders the protected routes on request. The last-Admin, Post-Leave and Access Denied retest passed without that diagnostic. The localhost preview was updated.

## Members and invitations release on 20 December 2026

This change includes the Members screen, invitation delivery worker, Leave wedding, and invitation sign-in and acceptance. The latest Stitch project contains desktop and mobile Access Denied & Post-Leave designs. The shipped flow uses the existing onboarding page after leaving or losing workspace access.

## Account identity and invitation entry on 20 December 2026

Local changes show the authenticated account name and email in the workspace and onboarding headers. The invitation page prioritises Create account with Google, offers sign-in for returning users, and explains that opening the link alone does not create an account. Google receives the invited email as a sign-in hint. Each invitation has its own short-lived cookie and return reference.

Checked the latest desktop and mobile Members, Invitation Acceptance, Overview and Edit Wedding Details screens in Stitch. The acceptance designs have a signed-in email state. No dedicated Leave wedding design was found in the project. Browser checks verified the account details on Overview at 390 and 1360 pixels, both invitation entry actions, separate references for two tabs and live Google sign-in returning to the original invitation. The existing test account correctly hit the active-wedding rule. First-time Google profile creation, acceptance of these disposable invitations, and live email delivery were outside this check. Removed the disposable records. Node.js 24 lint, formatting, type checking, the production build and all ten integration tests passed.

## Leave wedding on 19 December 2026

Local changes add a confirmation dialog under Wedding Settings. Leaving revokes the signed-in organiser’s own membership, keeps their Google session and redirects to onboarding. The wedding membership transaction prevents the last Admin from leaving.

An isolated browser preview showed the last-Admin message, verified that Cancel kept the Manager in settings, and verified that Confirm leave redirected the Manager to onboarding. With the same session, Overview, Events, Members and Wedding Settings all redirected to onboarding. The database recorded the Manager as revoked and the Admin as active. Removed the disposable records and stopped the preview. Node.js 24 lint, formatting, type checking, the Turbopack build and all ten integration tests passed. Initial type checking flagged a widened result type that was corrected before the passing build. Live Google and Resend were outside this test. Changes are local.

## Invitation account switch on 19 December 2026

Verified the Switch account fix in Chrome with an active Sana & Ashu Admin session. Clicked Switch account without using Log out, selected the invited Manager in Google and returned to `/join`. The new session belonged to the invited account. The page correctly blocked acceptance because that account already had an active wedding. The disposable invitation and wedding were removed. The Chrome session remained on the Manager account. No email was sent.

This commit includes the invitation acceptance route and its server dependencies. The Members screen and email worker are outside this commit. Lint, formatting, type checking and the Turbopack production build passed on an isolated snapshot of this commit.

## Commit verification

15 December 2026. Lint, formatting, type checking and the Webpack production build passed on Node.js 24. Turbopack failed to bind its CSS worker port. Browser and Atlas integration checks were not rerun for this commit. The machine-local `.mcp.json` is excluded.

## Current branch verification

16 December 2026. The latest application changes passed lint, formatting, type checking, storage checks for draft isolation and expiry, and a Webpack production build. The onboarding suite passed three tests, including the India calendar date boundary and wedding title persistence, before the draft change. The default Turbopack build failed to bind its local CSS worker port. Full Google reauthentication and draft recovery still need browser verification. Machine-local configuration and credentials are excluded from this branch update.

## Stitch UI update

16 December 2026. Reviewed all six onboarding and overview Stitch variants. Local changes add a standalone onboarding layout, two overview metrics, responsive event cards and a first-event empty state. The desktop onboarding panel uses the existing courtyard photograph because the exported image URL returned HTML. Existing auth and wedding writes are unchanged. Lint, formatting, type checking and the Webpack production build passed. The initial type check found stale generated route types after moving onboarding and passed after those types were cleared. The default Turbopack build still failed to bind its CSS worker port. Signed-in browser and Atlas checks were not rerun.

16 December 2026. Started the local production preview from the Webpack build. The homepage returned HTTP 200, and signed-out visits to onboarding and overview redirected to login.

16 December 2026. Reviewed the latest Stitch cultural inclusivity update against the six implemented routes. The landing preview still has tradition-specific sample wording, and onboarding still uses bride and groom labels. Overview displays the organiser’s actual event names. Events supports custom events alongside optional templates. The Stitch update did not show revised references for every implemented route. This was a design and source review. Application code and prior verification results are unchanged.

16 December 2026. Updated the homepage copy and sample itinerary with inclusive celebration names, changed onboarding labels to first and second partner, and updated the overview empty-state example. The form still uses the existing wedding schema, so existing records need no migration. These changes are local. Lint, formatting, type checking and Webpack build passed. Turbopack could not bind its CSS worker port. The restarted local preview rendered the updated homepage and redirected signed-out onboarding requests to login. Signed-in onboarding was not retested.

16 December 2026. Reproduced the Google sign-in error. Auth.js logged UntrustedHost when the production preview had no explicit origin. Restarted the local preview with AUTH_URL set to http://localhost:3000 and confirmed the auth providers endpoint returns HTTP 200. Signed-in onboarding verification is pending.

16 December 2026. The browser surfaced a Google callback configuration error and the preview was offline on the next check. Restarted the preview with the explicit localhost auth origin. The providers endpoint returned HTTP 200. A successful Google callback and both rendered onboarding labels remain unverified.

16 December 2026. Verified the rendered onboarding page in an isolated preview using a temporary authenticated account with no active wedding in the test database. The route returned HTTP 200 and both partner labels were associated with their corresponding inputs. The check used a database session and did not exercise Google OAuth.

16 December 2026. Started a separate read-only local onboarding preview using a temporary account in the test database. The preview expires after 30 minutes.

16 December 2026. Replaced the read-only onboarding preview with an interactive test preview that accepts wedding creation and serves the test dashboard. The preview is isolated to the test database and expires after 30 minutes. The onboarding integration suite passed both tests and the preview route returned HTTP 200. Browser submission was left for the user to try.

16 December 2026. Applied the latest Stitch polish to the local onboarding and overview screens. The courtyard photo has the new caption, the overview sidebar brand text stacks cleanly, and desktop metric labels stay on one line. Both inclusive partner labels are retained. Lint, formatting, type checking and the Webpack build passed. The initial type generation failed under the bundled runtime due to native module signing and passed on standalone Node.js 24. Turbopack could not bind its CSS worker port. The latest polish was not checked in a signed-in browser.

16 December 2026. Local onboarding now rejects past wedding dates in Asia/Kolkata and returns the error beneath the date field. Today and future dates are accepted. The three onboarding tests passed, including the IST midnight boundary. Lint, formatting, type checking and the Webpack production build passed. Turbopack could not bind its CSS worker port. The signed-in browser form was not retested.

16 December 2026. Corrected the local Compass profile to use Atlas SRV discovery and removed a trailing username space. Compass listed the dev and test databases. The project ping passed. No application changes or commits for this fix. Lint, formatting, type checking and Webpack build passed. Turbopack failed to bind a port. Integration tests were not run.

16 December 2026. Implemented the latest Stitch onboarding revision locally. An optional wedding title and editable suggestions appear above the partner fields. The saved title seeds the website and overview, with partner names as the fallback. Lint, formatting, types, three onboarding tests and the Webpack build passed. Turbopack could not bind its CSS worker port. Signed-in browser interactions were not retested.

16 December 2026. Local onboarding drafts now expire 30 minutes after the last edit in the same tab. Welcome returns the same account to onboarding when it has a valid draft and no active wedding. Explicit sign-out and arrival at the active workspace clear the draft. Restored forms require manual submission. Storage checks passed for account isolation, expiry and cleanup. Lint, formatting, type checking and the Webpack build passed. Turbopack could not bind its CSS worker port. Browser sign-in and draft recovery were not retested end to end.

## Chrome walkthrough on 16 December 2026

Tested local changes beyond `f9b7543` at 390 and 1360 pixels. No application edits or commits from this walkthrough. Three disposable accounts exercised the private screens on port 3416 against the test database. Removed temporary records and stopped that preview.

- Port 3000 served stale HTML referencing a stylesheet that returned 500. The courtyard image blocked Sign in. Restarted with the current build and explicit localhost origin. CSS returned 200 and Sign in reached Google. Account selection and the callback were skipped in this isolated browser.
- Signed-out redirects, past-date rejection with retained values, same-day Wedding day status, future countdown, editable suggestions, custom title persistence, name fallback, draft restoration on refresh and clearing on logout passed. Separate accounts showed separate weddings. Back after logout led to login.
- First-event navigation, Haldi scheduling at 00:15 IST, a custom draft, one scheduled and one draft on Overview, View all events and returning account access passed.
- **Open title issue.** Choose the first sample suggestion before entering names, enter Alex and Jo and submit. The dashboard saves Sana & Ashu’s Wedding above Alex & Jo. Avoid saving sample names when suggestions change and preserve manual edits.
- **Open scheduling issue.** Submitting spaces for the venue name clears the date, time and address alongside the invalid field. Retain valid values on retry.
- Seven integration tests passed. Node 24 lint, formatting, typecheck and Webpack build passed on an isolated snapshot. Default build failed with a linked dependency directory and passed with local dependency files. Draft changes appeared during testing and were checked in the browser after a restart. The earlier automated results cover the snapshot taken before those changes.

16 December 2026. Browser verification passed for onboarding draft recovery in an isolated test database. Expiring the test session redirected onboarding to login. A fresh database session for the same account returned the same tab to onboarding and restored all five fields. The restored form remained editable and awaited manual submission. The test did not invoke Google OAuth.

16 December 2026. Onboarding now rejects forms opened under a different account than the current session. A two-tab browser test opened the form as account A, switched the shared session to account B in the other tab and submitted the old form. The reload alert appeared and the test database recorded zero weddings and zero memberships for both accounts. The test switched isolated database sessions and did not exercise Google OAuth. Lint, formatting, type checking and Webpack build passed. Turbopack could not bind its CSS worker port.

## Wedding editing and sign-in routing

17 December 2026. Implemented Edit wedding details at /settings/wedding. Active Admins and Managers can save title, partner names, date, location and description. The server checks account and membership, detects stale edits, and preserves the wedding URL. In an isolated signed-in browser, verified Overview navigation, an inline error for a changed past date, preservation of form entries, a successful save with the historical date unchanged, a successful change to a future date, and Cancel discarding edits. The test database confirmed the URL slug stayed stable. All four wedding integration tests passed after fixing test module resolution and connection cleanup. Lint, formatting, type checking and Webpack build passed. Turbopack could not bind its CSS worker port. No live wedding data was used.

17 December 2026. The post-sign-in route now redirects returning organisers to Overview and new organisers to onboarding. Browser testing with isolated accounts confirmed both destinations, redirection to login after session expiry, and same-tab restoration of all five onboarding fields after opening a fresh session for the same account. The restored form awaited manual submission. The test did not exercise Google OAuth. Lint, formatting, type checking and the Webpack build passed. Turbopack could not bind its CSS worker port.

## Signed-in homepage

17 December 2026. The homepage now uses the signed-in account to show Overview or onboarding links in place of the sign-in and sample dashboard actions. Browser QA verified all three account states, including the signed-out sample and both signed-in destinations. Lint, formatting, type checking and Webpack build passed. Turbopack could not bind its CSS worker port. Restarted the port 3000 preview and verified the homepage responds.

17 December 2026. Added a signed-in homepage account menu with a name greeting, initial, account email and sign-out. Browser QA with an isolated account verified that opening the menu shows the email and that signing out restores the public sign-in and dashboard preview. Lint, formatting, type checking and the Webpack build passed. Turbopack could not bind its CSS worker port. Restarted the local preview and verified the homepage responds.

18 December 2026. Refined the signed-in homepage header. Dashboard and the compact account menu stay together, with secondary navigation below on narrow screens. The browser verified alignment, menu visibility and no horizontal overflow at 1280 and 390 pixels. Lint, formatting, type checking and Webpack build passed. Turbopack could not bind its CSS worker port. An initial preview restart encountered incomplete build artifacts. Restarted after the build completed and verified the signed-in homepage.

## Progress

| Area               | Status      | Evidence or remaining work                                                                                                                                                                                                                                                                                     |
| ------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project foundation | Complete    | Committed Next.js scaffold, shared page container, styles and npm checks.                                                                                                                                                                                                                                      |
| Homepage and login | In progress | Local routes for [home](<src/app/(public)/page.tsx>) and [login](<src/app/(public)/login/page.tsx>) exist. Verified the homepage sign-in entry and dashboard preview links in the browser.                                                                                                                     |
| Authentication     | In progress | Local Auth.js handlers, [MongoDB adapter](src/modules/auth/adapter.ts), hashed session tokens, protected welcome page and sign-out are present. Atlas and browser sign-in, refresh, logout, and the signed-out welcome redirect were verified locally. The sign-in form now requests Google account selection. |
| Wedding workspace  | In progress | Protected onboarding and initial dashboard are implemented locally. The form validates names, date and location on the server. Creation saves the wedding, unpublished website settings and Admin membership in one transaction. The unique partial membership index enforces one active wedding per account.  |
| Planning tools     | In progress | The Events page supports private drafts, ceremony templates, and scheduling in IST with UTC storage. Scheduled events appear on the private dashboard. Tasks, shopping, expenses and vendor discovery are planned.                                                                                             |
| Guest experience   | Planned     | Households, invitations, RSVP, wedding website, themes, gallery and QR uploads.                                                                                                                                                                                                                                |
| Demo and release   | Planned     | Expiring demo wedding, integration tests, end-to-end tests and release verification.                                                                                                                                                                                                                           |
| Livestream         | P1          | External YouTube embed.                                                                                                                                                                                                                                                                                        |

## Next steps

1. Verify the visible Google account chooser and confirm the Google callback routes returning organisers to Overview and new organisers to onboarding.
2. Preserve scheduling fields after validation errors and retest the correction flow. Clarify which homepage features are planned.
3. Add the versioned wedding API and organiser joining, then expand the dashboard as planning features are implemented.

## Local browser QA on 15 December 2026

Tested the uncommitted localhost preview beyond `c1ad2ed` in Chrome with Playwright. Temporary QA records were cleaned up. No product code changed.

- **Medium severity, lost form entries.** Open Events, save a Haldi draft, expand Schedule event and enter 3 June 2027, 18:30, spaces for the venue name and Lake Road for the address. Press Schedule. The draft remains unscheduled and a generic error appears, but all four fields reset. Preserve the valid entries and identify the venue name as invalid.
- **Copy issue.** The homepage describes organiser invitations, RSVPs, expenses, shopping, vendors and website sharing as available. The workspace currently offers Overview and Events. Label future features so people know what they can use.
- **Public pages.** Features, How it works, Dashboard preview, FAQ, three FAQ toggles, login, error messaging and the preview return link worked. Home and login had no horizontal overflow at 320, 390, 768 and 1360 pixels.
- **Authentication boundary.** Signed-out visits to Welcome, Dashboard, Events and Onboarding reached login. Google opened with the select-account prompt requested and the localhost callback. Google account selection, provider registration, callback and repeat Google login were not completed. Disposable users and sessions created through the app adapter exercised the authenticated UI.
- **Wedding and events.** At 390 pixels, empty and whitespace submissions failed, corrected onboarding created the wedding and refresh kept the Admin dashboard. Add event, empty draft rejection, Haldi template, draft reload, required schedule fields and custom Family brunch draft worked. The dashboard showed two events, one scheduled and one draft. Only Haldi appeared in the schedule at 12:15 am IST on 3 June 2027 with the correct venue.
- **Return visits.** At 1360 pixels, onboarding redirected to the existing dashboard. Welcome reopened it. Logout returned home. Back and direct dashboard access reached login. A fresh session for the same test user reopened the saved wedding and logout worked again.
- **Checks.** All five integration tests passed with the development database. Node 24 lint, typecheck and default production build passed on an isolated source copy. The first build failed with linked dependencies and passed with copied dependencies. Formatting flagged only `.mcp.json`. Initial short Chrome navigation timeouts cleared on retry. Other browsers and physical devices were not tested.

## Verification

15 December 2026 local fixes beyond `c1ad2ed` bind event reads and forms to one wedding, enforce draft versions and future starts, filter upcoming events, provision Google accounts transactionally and refresh browser sessions. Tests require `TEST_MONGODB_URI` targeting `make_my_marriage_test`. After a temporary replica set startup timeout and a stalled test runner, all six tests passed on a fresh isolated replica set. Lint and formatting passed after corrections, with local `.mcp.json` excluded. Type checking and Webpack production build passed. Turbopack still failed to bind its CSS worker port. Next verify live Google sign-in and browser cookie renewal after these changes.

Local code review on 15 December 2026 since `c1ad2ed` found that lint, type checking, the Webpack build and two input tests passed. Formatting flagged `.mcp.json`. Turbopack could not bind its CSS worker port. Three database tests were intentionally skipped without an isolated test database. Follow up on stale event forms, dashboard wedding consistency and session test cleanup.

Local review on 15 December 2026 against changes since `c1ad2ed` found that lint and type checking passed on Node 24. Formatting flagged `.mcp.json` and `tests/integration/auth-session.test.mjs`. Another build held the Next.js lock during both build attempts. The session integration test skipped because the test process had no exported `MONGODB_URI`. Verify browser cookie renewal and first-login recovery before onboarding. End-to-end tests remain pending.

Later local checks verified the Atlas connection and passed the session integration test with `.env.local` loaded. The browser reached `/welcome` after Google sign-in, kept the session after refresh, and routed signed-out users to `/login` after logout. A separate form submission verified that Google receives `prompt=select_account` and the registered localhost callback. Browser verification of the chooser after that change remains pending. Lint, type checking, and `npm run build -- --webpack` passed after the chooser change. No new repository-wide format check was run after that change.

Onboarding checks on 15 December 2026 passed for nonblank inputs, calendar-date validation, concurrent creation, idempotent retry, unpublished website defaults and account-scoped dashboard reads. The transaction test ran against the development Atlas replica set and cleaned up its test records. Signed-out HTTP checks for both onboarding and dashboard returned a redirect to login. The signed-in browser displayed the onboarding form and later reached the private dashboard. The form submission itself was not observed. Lint and type checking passed. The repo-wide formatting check flagged the existing `.mcp.json`. The default Turbopack build failed because its CSS worker could not bind a local port. The Webpack production build passed.

A browser reported a negative timestamp for `Login`, matching [a Next.js development timing bug](https://github.com/vercel/next.js/issues/99032). The local login endpoint returned HTTP 200, signed-out Welcome returned a redirect, and the signed-in browser displayed the onboarding form. The error was not reproduced during these checks. No application code changed.

The development timing error recurred on 15 December 2026. Switched the local walkthrough on port 3000 to the existing Webpack production build with the registered localhost OAuth origin. The signed-in dashboard reloaded successfully with its logout control and without the timing error. The upstream development-mode issue remains open.

The signed-in Welcome page reopened the existing wedding dashboard. Added a shared workspace header with the Stitch emblem, Dashboard, Events and Log out. The Events tests passed for template and date validation, IST-to-UTC conversion, private defaults, cross-wedding isolation, concurrent scheduling and completed-wedding write rejection on development Atlas. The test removed its temporary records. Lint, type checking and the Webpack production build passed. Default Turbopack build was blocked by its local CSS worker port. Repository-wide formatting still flags `.mcp.json`. Restarted the local production preview and verified the logo loaded and the Events link opened the draft form in the signed-in browser.

Reviewed the Stitch desktop and mobile dashboard mockups on 15 December 2026. The local dashboard, onboarding and Events pages are functional first passes. Stitch did not list dedicated onboarding or Events screens in the connected project. The dashboard mockups are available to guide a future visual pass using live V1 data.

The workspace visual pass on 15 December 2026 added a burgundy desktop sidebar, mobile bottom navigation, a wedding overview with an IST calendar-day countdown, live event counts, and schedule cards backed by the signed-in wedding. Onboarding and Events share the same styling. The browser verified the signed-in dashboard at 1360 and 390 pixels without horizontal overflow, the Events route, Overview navigation and the Add event shortcut. The active-wedding account was used, so the new-wedding onboarding screen was not visually rechecked with a fresh account. Lint, type checking and the Webpack production build passed. Default Turbopack could not bind its CSS worker port. The existing `.mcp.json` remains the only repository-wide formatting failure. Changes are local.

On 15 December 2026, the user confirmed Google sign-in was working again after reporting a generic error. The local production preview also had an origin mismatch risk when opened at `127.0.0.1`. Updated login to move both local development and the configured localhost preview to the registered origin before starting OAuth. Added safe Auth.js error categories to server logs. Rebuilt and restarted the preview, then verified the loopback redirect, login response and provider callback. Lint, repository-wide formatting, type checking and the Webpack build passed. Default Turbopack remained blocked by the local CSS worker port. A new real Google callback was not driven by the agent after the restart.

See [V1 decisions](DECISIONS.md) for delivery order and the [PRD](docs/PRD.md) for feature scope.

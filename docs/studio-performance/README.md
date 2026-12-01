# Studio Performance — layout review

2026-11-30. Branch: `feature/studio-performance-dashboard`.

This folder is a documentation prototype, not an implemented Next.js page.
`index.html` uses synthetic figures and local interactions only. It makes no API
requests, reads no report files and has no application/database connection.
It does not change any existing page, permission, setting, report or production data.

The canonical metric/source specification is in the backend worktree:
`docs/STUDIO_PERFORMANCE_DASHBOARD.md`. Backend branch has the same name. Read that
document before implementation. The standalone layout demonstrates the proposed
composition only; the final page will reuse existing app shell, MUI/Recharts,
responsive components, translations and access controls.

## Review

Open `index.html` in a browser, or serve this folder with a local static server.
The review delivery starts a separate preview at `http://127.0.0.1:3047/` when that
port is available; it is not the application at3037.

1. Choose3,6,12months; every chart must show exactly that many calendar-month bars.
2. Navigate ending month with arrows or picker; heading, bars and table update.
3. Switch all four sections, then view All metrics in the monthly table.
4. In Retention & conversion, change the rate being charted.
5. Select a bar to open its monthly breakdown; Escape/Close dismisses it.
6. Select Spain/Estepona and check the sales display uses EUR, not a DOP/EUR blend.
7. Inspect at phone width: filters wrap, chart panels stack, only the table scrolls
   horizontally. Sample figures/series must remain legible.
8. Turn off New and Reactivated beneath Monthly members. The top labels must now
   match Retained, while the table and total-members card remain complete. Restore
   either series and verify the visible sum. Repeat on other multi-series charts.

Chart series choices persist within the page across section/filter changes. At
least one series stays selected. Original category colors are preserved; axes use
visible values. Stacked top labels sum visible series; grouped bars show individual
values. This affects chart presentation only, not the report/table/export totals.

The export button is intentionally disabled: exporting real data belongs to the
implementation step. A Demo access control lets you preview hidden money fields;
it is not a permission system and does not change actual grants.

Review focus: layout density, section order, charts, labels and paid trials as a
separate sales segment. There is no memberships-sold KPI. Members are the monthly
qualified population. Membership sales value uses activation month; other sales
use sale month; purchase counts follow sale month. See the specification for full
definitions and current-source privacy/snapshot caveats.

## Delivery status

- Step1: general layout accepted; per-series visibility refinement requested and
  prepared for owner review. Definition/classification checkpoints remain documented.
- Application implementation, schema/data changes, commits, push and deployment:
  not performed. Source figures are illustrative and not historical results.

## Preview verification

Observed in the local browser:3/6/12matching chart/table slots; year-boundary
missing months; all four sections; rate switching; month navigation/partial-month
state; source-value dialog opening/closing; Spain/EUR selection; All metrics with
46columns; demo money hiding in charts/cards/table; phone panels stacked and no
page-wide horizontal overflow. Twelve-month phone charts thin axis labels while
retaining all12bars and exact month labels in the table/breakdown.

The saved `preview.jpg` is a screenshot of the illustrative layout, not app data.

Series refinement verified2026-11-30: hiding New/Reactivated changes all six top
labels to the retained table values195,196,178,187,212,220. Restoring New produces
224,228,213,225,241,252 with stable category colors. Headline members265 and the
complete table remain unchanged. Also checked private-only attendance, partial
sales stacks against table sums, preserved selection across sections, and all12
phone chart slots/top labels for months with evidence. `preview-series.jpg` shows
the retained-only example. No application implementation or commits were made.

## Step 2 — calculation review

The owner accepted the layout and series switches and authorized implementation.
`calculations.html` is a temporary local review table for the new backend contract,
not the final Next.js dashboard. Unlike `index.html`, it reads real aggregate
figures from the isolated local backend at port8037 after local sign-in. Credentials
and tokens are not persisted in this file or browser storage. Open:
http://127.0.0.1:3047/calculations.html

Use3/6/12months, verify source totals and Download CSV before Step3. The app catalog
at http://127.0.0.1:3048/data/pricing-options includes an optional performance-type
selector under existing catalog edit permissions. Automatic/ambiguous remains the
default; membership/trial flags are authoritative and not silently changed.

Backend handover: `docs/STUDIO_PERFORMANCE_STEP2.md`. Validation:610PostgreSQL tests,
frontend production build, no lint errors,189matching Dominican historical checks.
Existing snapshot/source freshness warnings and pending Spain classifications are
visible. This local copy is older than production. The final dashboard page and
charts are still Step3. No commit, push or deployment has been performed.

Only synthetic layout screenshots belong in this folder. Real-data review exports,
screenshots, local settings, credentials and databases remain outside Git.

## Step 3 — integrated app dashboard

Implemented locally at http://127.0.0.1:3048/dashboard/studio-performance, reachable
through the existing Dashboard hub → Studio Performance card. It uses the normal
application login, shell, scope controls and capabilities. The temporary calculation
page remains available for comparison; it is not the app entry point.

Delivered: bilingual four-section dashboard, ending month/year selectors and arrows,
3/6/12 exact calendar slots, headline figures for the selected ending month, stacked
series switches with visible sums and fixed colors, rate selector, contextual/all
metrics monthly table, aggregate month dialog, scoped CSV and source warnings.
Series selections persist across tabs and filters for the current page session;
the last remaining series cannot be removed. Cards/table/CSV retain full figures.
Long chart ranges and tables scroll inside their panels on narrow screens.

Counts and values preserve the Step2 API definitions. Missing coverage is blank,
known zero-denominator rates show N/A, provisional cohorts/partial months and source
freshness warnings remain visible. No client-detail endpoint or permissions added.
Scope/capability changes discard displayed results and cancel obsolete requests.
The aggregate monthly dialog contains no client names or identifiers.

Validation: optimized app build; changed dashboard files pass ESLint without
warnings; frontend suite128passed,1existing skipped. Browser verified normal app
login, hub entry, live DOM results, retained-only labels matching complete table,
series retained across tabs, month breakdown open/close,12monthly rows, separate
Spain EUR figures and unresolved-classification warning, and phone layout without
page-wide overflow. Zero-valued last stack series no longer hides stack totals.
Real-data screenshots remain private outside Git. Owner acceptance is pending;
no commit, push or deployment.

Owner tests: open the app link, compare Piantini October with your source report,
try3/6/12months and the four sections, turn New/Reactivated off and back on, change
the rate, inspect a month, select All metrics and download CSV. Verify Spain uses
EUR and review its pending classifications. This remains an older local database
copy; do not expect more recently imported production figures here.

## UI refinement — 2026-12-01

Owner requested larger totals, studio terminology, attendance subtabs and paired
service-sales charts. Updated totals to16px for3/6months and13px for12months.
Twelve-month money labels use K/M (e.g.2.22M); tooltips/table/CSV retain exact values.
The chart no longer reserves wide slots for long full-amount labels. Spanish labels
are Abandonados and No-show.

Attendance now has Attended visits (all effective visits plus a separate
private/massage breakdown) and Missed bookings (no-shows/late cancellations).
Effective visits already include private/massage visits; do not sum those panels.

Service Sales — Units and Service Sales — Amount share category switches and
fixed colors, covering memberships, group packages, single group classes, private,
massage and trial. Unit counts are positive-quantity, non-negative-value service
purchase records, not pack session quantities or the monthly member population.
Membership units use activation month, others sale month, matching money timing.
Free trials can have units with zero money. Reversals affect signed money values
but add no units. Pending classifications/activation remain excluded and flagged.
The old nonmembership purchase-count contract is preserved separately. New
`sales_units` fields extend JSON/CSV without a migration or source-data changes.
Shared switches affect charts; complete table/cards/CSV remain unchanged by them.

Owner tests: compare3/6/12label sizes; check compact12-month money labels; toggle a
category and verify both charts; compare exact amounts in the table; inspect both
attendance subtabs and Spanish terminology. No commit, push or deployment.

## Attendance grouping and centered totals — 2026-12-01

Owner replaced the attended/missed navigation with Group and Private & massages.
Each tab now contains its own effective-attendance and missed-booking charts;
contextual table columns follow the chosen attendance tab. All-metrics and CSV
retain global totals and group/private/massage breakdowns. The API reuses existing
attendance classification to count group/private/massage no-shows and late cancels
before excluding those outcomes from effective visits. Global totals are unchanged.

Bar totals now render from a real visible stack segment with x + width/2 and an
explicit middle text anchor. The invisible label-bar overlay was removed. A zero
last segment cannot hide the total: the label uses the top positive segment (or
first negative/zero segment when necessary). Visible sums, colors and shared sales
filters are unchanged. No source edits, migration, commit or deployment.

Browser validation: Group and Private & massages show their own attended/missed
counts and contextual columns. Twelve tested label centers matched rendered bar
centers within0.001px. Private missed totals5,5,6,10,6,18 matched June–November
source rows, including zero-valued stack segments. Labels resolve months from the
bar payload rather than sparse rendered indexes. Optimized build/lint passed;
frontend132passed/1existing skip, analytics126passed/1PostgreSQL-only skip.

2026-12-01: owner requested shared sales switches below both charts. Moved the
existing control panel after the chart grid and before monthly detail, updated
EN/ES placement hints; shared state and calculation behavior are unchanged.

2026-12-01: sales charts and shared controls now share one outer card. Inner
charts have no individual card borders; controls form the footer inside the same
card, with a divider. Other dashboard chart cards are unchanged.

## Final validation — 2026-12-01

Owner accepted the shared sales card. Final-check handover lives in backend
`docs/STUDIO_PERFORMANCE_FINAL_CHECKS.md`. No application-code blocker found;
132frontend tests passed/1existing skip, current optimized build passed, dashboard
lint clean. Known original generic data-page hook warnings are unchanged. Five
local studio JSON/CSV comparisons reconcile; independent October source checks
match558Dominican and53Spanish members, with no transition/studio differences.
Seven local Spanish sales still require the catalog membership flag to be confirmed.
No source/catalog changes, rebuild, production access, commit, push or deployment.

2026-12-01: owner requested removing the persistent snapshot refresh alert and
hiding Data access scope on Studio Performance. The page opts out of the shared
scope notice; permission/location enforcement and API freshness metadata remain
unchanged. Other pages retain their notices. This supersedes the earlier visible
freshness-alert presentation. Classification/partial/conversion notices remain.

2026-12-01: aligned return navigation with the other dashboard pages: small back
arrow plus localized Dashboard / Studio Performance breadcrumb.

Series-toggle fix: Recharts could retain newly enabled bars in registration order
while labels used canonical category order. Reset chart registration on a visible
series change so the actual stack and label anchor share the same fixed order.
Verify reverse activation sequences and restoring a larger segment. No commit.

Browser regression verified: Reactivated-only → enable larger Retained → restore
New; also Private-only service sales → enable larger Memberships. All18tested
member/units/money labels stayed6.36px above the full rendered stack rather than
inside an earlier segment. Exact totals matched the complete source table. Build,
focused tests and dashboard lint passed. No commits or source-data changes.

2026-12-01 publication gate: owner accepted the toggle-order fix and authorized
committing this feature branch and merging/pushing main. Current remote main
matches the tested base. Local runtime data/settings/credentials and real-data
screenshots remain outside the commit; planned preview images are synthetic.

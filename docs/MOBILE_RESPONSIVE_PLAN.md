# Mobile and tablet responsive workplan

## Starting point

Local `feature/mobile-responsive` branches created from merged main in both repositories. Frontend working checkout is on the new branch. Backend branch exists but the backend working checkout stays on its prior branch to preserve unrelated uncommitted finance files. This is a visual-audit checkpoint, not an implementation milestone. No push or production change.

Reviewed the local app using the screen view and real existing data, with phone, tablet portrait and tablet landscape viewport overrides. Opened Clients (Estepona), monthly client details and a full profile, Follow-ups with an existing case, dashboard hub, occupancy, attendance, retention, Schedule and Uploads. No cases, interactions, imports or settings were saved. Viewport override reset afterward. The private local-test banner obscures some bottom actions; distinguish this development overlay from production defects. Viewport overrides are browser emulation, not physical iOS/Android tests.

## Findings and priorities

| Area | Observed issue | Proposed direction |
| --- | --- | --- |
| Shared header | Client search truncated to a few characters alongside logo/avatar/logout on a phone. | Search icon opens a usable full-width search surface on phones; compact header with accessible menu and account controls. |
| Shared layout | Full sidebar uses tablet working space; nested fixed-height page scrolling makes long screens awkward. | Overlay drawer on phones, collapsed navigation by default on tablets, full sidebar on wide desktop. Use dynamic viewport sizing and one normal vertical scrolling surface where possible. |
| Dashboard filters | Occupancy, attendance and retention filters extend past phone content width; sticky filters cover a large part of the chart area. | Compact period controls and active-filter summary; expandable filter panel/sheet, compact sticky strip only where useful. |
| Dashboard KPI grids | Attendance tiles and retention content extend outside the visible phone area. | Container-aware grids: one/two columns when readable, more columns as room permits. Remove grid minimums that exceed the available content width. |
| Charts and detail tables | Occupancy plot/table content is clipped; dense reports need a different small-screen treatment. | Adaptive chart margins/labels/height, tap-accessible tooltips and switches. Card summaries for entity lists. Only wide analytic matrices get local horizontal scroll, with clear affordances. Preserve numeric accuracy and comparisons. |
| Client overview | Cards already exist on phones and narrow tablets, but each card repeats long evidence sections. Category tabs and filter buttons are crowded. | Keep cards; show name/category/follow-up/essential activity first, details on demand. Wrap controls deliberately; make category navigation clear. On tablets choose compact cards or table based on actual content width. |
| Client details/profile | Full-screen phone dialogs are already helpful. Long stacked metrics push history/actions far down. | Retain full-screen dialogs, compact metric grids, accessible history tabs and persistent reachable actions. Verify close/back/return position. |
| Follow-up workspace | Long heading/filter/reason/summary region delays access to case cards; one queue is correctly shown at a time below the desktop breakpoint. | Compact studio/search and queue tabs near the top; advanced filters and summary collapsible. Retain one active queue on phones and offer a tablet layout suited to available width. |
| Follow-up scrolling | Queue has its own 65vh scroller inside the page scroller, producing competing touch scroll areas. | Phone page scrolling with sticky queue controls; preserve independent columns on wide desktop. Adapt infinite-load sentinel and position restoration to each scroll mode. |
| Schedule | Filters, management actions and tall summary blocks take multiple phone screens before classes. | Day selector/agenda on phones; practical week view on tablets. Primary actions visible; management/maintenance actions grouped separately. |
| Uploads | Import controls mix with repair/reset and maintenance actions in a long toolbar. | Clear select-file/preview/confirm sequence, maintenance in collapsed sections, readable preview/error details. Preserve permissions and existing confirmations. |
| Other operational tables | Shared table CSS includes nested scrolling and fixed large minimum heights. | Apply consistent phone cards or compact rows, local horizontal scroll for true comparison tables, accurate pagination and reachable actions. Verify Data, Imported, Users and Groups during implementation. |

## Delivery phases and review gates

1. **Shared responsive foundation.** Header/search, navigation, page sizing, spacing, touch targets and scroll ownership. Review phone/tablet/desktop before proceeding.
2. **Dashboards.** Shared filters, period navigation, KPI grid and charts first; then occupancy matrices, attendance/instructor tables, retention, conversion, summaries, revenue, rankings and weekly report. Review real datasets and empty/loading/error states.
3. **Clients.** Overview cards/categories/filter controls, directory, details, profile histories and dialogs. Preserve selected scope and return position.
4. **Follow-ups.** Reach the queue quickly, adapt scroll behavior/infinite loading and case dialogs/forms. Preserve shared/assignment modes, permissions, reason/status filters, pending replies and unsaved drafts.
5. **Operational screens.** Schedule, attendance reconciliation, uploads/previews, imported records, Data, Users, Groups and studio settings. No data mutation is needed just to review layout; any action tests use an isolated database.
6. **Final responsive regression.** Check English/Spanish, long labels, keyboard/focus, touch targets, portrait/landscape and desktop. Nominal widths: 360, 390, 430, 768, 834, 1024, 1280 and 1440 CSS pixels; verify actual reported viewport dimensions when capturing evidence. Browser emulation is supplemented by owner checks on real devices, especially keyboard/safe-area behavior. Repeat functional tests appropriate to changed behavior and production build.

For every phase: implement locally, visually verify the affected screens, report what changed and concrete owner test steps, wait for acceptance, then record the accepted milestone. This request authorizes screen review for responsive work. No deployment/merge/push until explicitly requested.

## Acceptance goals

- No page-wide horizontal overflow; intentional matrix/table scroll stays inside a labeled container.
- Filters and charts remain usable without shrinking text to fit.
- Important controls have roughly 44px touch targets and meaningful accessible labels.
- Dialog titles, primary actions and close controls remain reachable with a small viewport; check virtual keyboard behavior on a real device.
- Studio scope, permissions, financial visibility and CRM workflow semantics do not change.
- Desktop retains its useful dense layouts.

## Implementation checkpoint

The owner subsequently approved implementing all phases in one batch before review.
That instruction supersedes the per-phase gates above. The responsive changes are
now implemented locally and visually checked; see [changes and approval checklist](MOBILE_RESPONSIVE_REVIEW.md).
Final verification: 125 frontend tests passed, production build passed, no lint
errors (existing project warnings remain), and git diff whitespace checks passed.
Await owner review before committing or pushing this batch.


Owner approved this responsive batch and explicitly authorized merge/push. Recorded as a feature-branch commit and merged into main; production deployment is separate.

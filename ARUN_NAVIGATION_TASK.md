# Arun Rajput — NexVitals UI and navigation task

**Date:** 24 December 2026  
**Company:** CognivoSoft Technologies  
**Assigned work:** UI design, page structure and navigation.

| HR requirement | Implementation |
| --- | --- |
| Work on existing UI | Updated the latest merged 29-page frontend instead of rebuilding it. |
| Correct page sequence | New and returning patient pathways; common BP flow and conditional error/skip/report paths. |
| Connected pages | Central route checks in store.js; page actions in pages.js. |
| Required information | Validation, prerequisite flags, direct URL guard, and revalidation when earlier answers change. |
| Back on every page | Shared Back controls; Welcome Back disabled; branch-aware previous step and Help/staff navigation. |
| Restart from Welcome | Clears the demo session and returns to index.html from every page. |
| Retain entered information | Same-tab sessionStorage drafts, with no saved passwords or verification codes. |
| Consistent design | Existing dark navy glassmorphism, exact colour tokens, Inter and responsive layout; shared header controls. |

**Verification:** Controller/state tests, syntax checks and source audit passed for all 29 pages. See REVIEW.md for the subsequent Chromium checks.

**Important:** Demo-only sample data. No real medical device, real patient information, OTP, backend, or production authentication.

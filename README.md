# NexVitals | Measurement workflow · 28 December 2026

Based on uzaifwork81/NexVitals main at 5c80d4d. The earlier notes below document the previous release. This section supersedes simulation instructions.

## Start

Run `python -m http.server 8388 --bind 127.0.0.1` in the project folder. Open http://127.0.0.1:8388/ in a modern browser. No build step. Use de-identified data only. The legacy staff login is a prototype, not an access control. Do not deploy with patient data.

1. Identify a patient from a source record or register, confirm identity and complete consent.
2. Select tests, review the devices, enter the operator name or ID and complete history.
3. For each selected test, use the indicated units and confirm the local measurement time. BP retains the five-minute preparation timer. ECG requires a lead configuration. Optional values stay absent when omitted.
4. Check the result, then advance or repeat. Skipping creates a status record without measurements. The final summary supports printing and Save as PDF. Restart clears this tab's session, including results. Changing test selection clears saved readings after confirmation.

Records are scoped to one checkup in sessionStorage. No database, verified operator identity, server synchronization or permanent record retention. The operator field is self-reported. An approved authenticated backend and clinical review of units, limits and operating procedures are required before patient use.

## Integration

The 14 entries in js/store.js are the only selectable tests. js/capture.js uses a distinct test-measure.html?test=ID route for each test and shares validation with the device path. The first seven are Arun's assignment. Tests 8–14 have starter fields for team review. ECG captures reported parameters, not waveforms or an automatic interpretation. Existing height, weight and temperature entry limits come from the previous frontend, not manufacturer certification.

No SDKs ship with this build. A trusted local integration must expose window.NexVitalsDevices keyed by catalog ID before js/capture.js runs. Each adapter must provide a live boolean connected, connect(options), measure(options), disconnect() and a disconnect event. Both async methods receive an AbortSignal as options.signal, optional options.leads and options.onProgress(percent). Reject failures. Return a fresh {measuredAt, values} from measure, with an ISO timestamp including time zone synchronized to the client clock, precise to milliseconds. Use field keys and units in js/capture.js and include ECG leads. Never supply fallback values. Confirm patient and hardware pairing in the driver. Verify with real equipment before deployment.

## Verification

Run `node tests/bp-test.cjs`. With the server running and Playwright plus Chromium available, run `node tests/capture.cjs` (set CHROME to a local executable if necessary). The tests use isolated fixtures and a test-only adapter. Earlier flow, layout and browser scripts target retired simulation screens and are not evidence for this release. The historical example PDF is not a checkup output.

---

# NexVitals — Responsive screening interface and PDF reports

CognivoSoft Technologies | BP results assignment (24 December 2026)

This is the team's merged multi-page HTML/CSS/JavaScript frontend, corrected against the HR assignment and the provided navy-blue NexVitals welcome reference. It is a demonstration only. Use fictional data; no real patient information, medical device, OTP, database, cloud sync or production authentication is used.

## Run the project

1. Extract the ZIP and open the `NexVitals` folder in VS Code.
2. Open `index.html` with the Live Server extension (right-click → Open with Live Server). Alternatively, use `python -m http.server 8000` from the NexVitals folder, then visit `http://localhost:8000/`.
3. No framework, package installation, external font service or database is needed for the app itself.

## Display and report controls

- On screens up to 900 px wide, tap **Menu** to show the workflow links. Wider screens use the sidebar.
- Use **−** and **+** at the bottom left to adjust the interface from 80% to 130% in 5% steps. This preference stays in this browser after Restart. Return to 100% for the default size.
- Forms and cards stack when space is limited. Narrow tables show the column label beside each value. Scroll vertically for more content.
- After **Finish tests**, choose **Generate report** and **View report**. Review the patient name, ID, age, local generation time, results and screening guidance. A skipped test has no category. Missing values appear as dashes.
- Choose **Print / Save as PDF**, then **Save as PDF** in the browser. For the tested layout use A4, portrait, 100% print scale and disable browser headers and footers. Enable background graphics for full colour. Screen zoom does not change the print layout.
- The report includes a monitor and cuff plus a full-body illustration of circulation beside the test results. Keep `assets/circulation.png` with the project. The illustration is generic and does not represent a patient scan. The print stylesheet is in `css/report.css`. A fictional example is in `examples/NexVitals_BP_Sample.pdf`.

## Demonstration workflow

- Returning patient: `KIO-7KQ3MP`, verification code `123456`.
- New patient: Register → Consent → Registration with fictional information → Verify. Use a fictional mobile number (e.g. 0000000000); leave optional Aadhaar blank.
- Both paths: select Blood Pressure → Connect demo BP monitor → Symptoms → Medicines → Allergies → BP Preparation → Ready for Measurement → Measuring → Completed → Finish tests → Results → Generate report → Report ready → Report. Error or optional Skip follows the corresponding recovery path.
- BP preparation starts at **05:00**. Continue is locked until the full countdown finishes. Choose the explicitly labelled five-second accelerated demo only to test the software quickly.
- On the Ready page, confirm both setup checks. Optionally check **Simulate a measurement error** to demonstrate the failure state. Starting measurement automatically displays progress; successful completion captures the chosen demonstration values. The original example (120/80 mmHg and 76 bpm) remains the default and is classified as Stage 1 because the diastolic value is 80. Choose a preset or custom simulated values to demonstrate other categories. These are not actual readings or a diagnosis.
- Error: Retry returns to setup; Skip requires a reason and produces no numerical reading. Skipped device connection also produces no numerical reading. A skipped checkup can generate a report with dashes instead of numbers.
- Print / Save as PDF opens the browser print dialog; select Save as PDF to save the report.
- Staff/Admin login demo: `STAFF-01` / `demo123`. The staff pages show the current browser-tab demo record, not a persistent database. Audit log entries are illustrative only. Signing out clears the demo record.

## Structure

- `index.html` — welcome screen based on the supplied screenshot.
- 28 other HTML pages — separate patient workflow and staff pages. All original page filenames retained.
- `css/style.css` — one shared style system, exact HR colour tokens, glass panels, rounded components, responsive breakpoints and print styles.
- `js/bp.js` — reusable adult BP categorization, input validation and example values.
- `js/store.js` — shared demo state and prerequisite checks.
- `js/app.js` — shared branding, navigation, line icons, dialog and progress helper.
- `js/pages.js` — page controllers and form validation.
- `assets/fonts/` — local Inter font files and SIL Open Font License.
- `tests/flow-test.cjs` — dependency-free JavaScript controller/state tests.
- `tests/browser-test.cjs` — browser workflow and layout checking at six viewport sizes.
- `REVIEW.md` — original issues, fixes and verification status.

## Testing

Run `node tests/bp-test.cjs` and `node tests/flow-test.cjs` in the NexVitals folder.

For the full browser audit, install Node.js if needed, then run:

```bash
npm install --no-save playwright
npx playwright install chromium
node tests/browser-test.cjs
node tests/layout-test.cjs
```

The browser script exercises the new and returning patient workflows (including timer gates, error/retry and skip), then checks all 29 pages at 320×700, 390×844, 768×1024, 1024×600, 1366×768 and 1920×1080. It stores desktop and mobile screenshots in a sibling screenshots folder for visual review.

The layout script exercises touch controls, checks for horizontal overflow at several zoom settings and exports nine A4 examples into the sibling screenshots folder. The browser tests use Chromium and emulated viewports. Physical touchscreen and printer behaviour can vary.

## Important

The current implementation is a frontend prototype, not a clinical product. It has no secure authentication, real measurement, patient database or server-side validation. Actual medical-device integration, clinical review, access control, secure information storage and deployment belong to a future phase. Do not enter or store real patient details in the demonstration.

## BP reference layout update — 23 December 2026

Ready, Measuring, Completed and Error now share the requested two-column reference layout: common preparation guidance on the left and a state-specific display on the right. They retain the exact navy/cyan palette and responsive glass cards; narrow screens stack the cards. Since only Blood Pressure is available, the status shows Test 1 of 1. Ready keeps the setup confirmation checks and adds Skip, Measuring displays progress, Completed displays clearly labelled sample BP and pulse, and Error allows Retry or Skip without inventing readings. All 29 pages remain included. The controller test also covers skipping before ready confirmations and cancelling that skip. Real-browser visual verification remains pending.

## Navigation assignment — 24 December 2026 (Arun Rajput)

All 29 original pages remain included. This update is based on the previously reviewed, merged, 29-page NexVitals ZIP.

### Correct sequence
- **New patient:** Welcome → Identify → Register option → Consent → Registration → Verify → Test selection.
- **Returning patient:** Welcome → Identify → Verify → Consent → Test selection.
- **Both:** Test selection → Device connection → Symptoms → Medicines → Allergies → BP Preparation → Ready → Measuring → Completed → Finish tests → Results → Generate report → Report ready → Report.
- Error goes to Retry (Ready) or Skip with a reason. Device/measurement skip follows the partial-report path without any numerical BP/pulse result.

### Navigation and data retention
- Every page contains Back and Restart in the shared glass header. Back on Welcome is intentionally disabled because there is no previous page. Back follows the clinical sequence, with the staff and Help pages able to return to the previous allowed visit. After a measurement completes or fails, Back returns to Ready rather than replaying the automatic measuring screen.
- Restart returns to Welcome and clears the current demo session, including staff login state, form drafts and all measurement progress. Get Started from Welcome does not silently erase an existing session. Starting a different patient/checkup intentionally resets the previous patient's data.
- Form values are retained in browser **sessionStorage** within the same tab, including unsent registration details, test selection, symptom choices, medication/allergy information, optional fields and readiness confirmations. The demonstration password and verification code are intentionally not persisted; the verified flag is retained. Use fictional information only. Closing the tab, restarting or changing the patient/checkup is not a permanent-data storage mechanism.
- Editing previous answers invalidates dependent completion flags and requires validation again, but keeps later form drafts so the user need not retype them.
- The completed countdown is preserved when moving Back or refreshing. A countdown left before completion is restarted, rather than counting time away from the preparation page. Resetting the timer or changing its mode invalidates subsequent measurement state.
- The program checks required steps for button, sidebar and direct-URL navigation. Finish tests is required before opening Results; generating a report is required before viewing it. A skip requires a reason.
- The original navy-blue, cyan and turquoise glassmorphism theme, local Inter font, and responsive two-card BP design are retained.

### Verification
Run `node tests/flow-test.cjs`. It passed the original workflows as well as Back/Restart, form restore, changed-answer gating, stable profile ID, completed countdown and readiness preservation, explicit Finish tests, and Restart on all 29 pages. JavaScript syntax and HTML resource/ID/header-control checks passed.

## BP test selection and results task (24 December 2026)

1. Select Blood Pressure. The live selected count updates; unselecting BP prevents Continue. Only the BP device and measurement workflow is included.
2. Complete the existing prerequisites and both Ready confirmations. Choose a clearly labelled simulated BP preset or custom readings. The systolic and diastolic fields are positive whole numbers with systolic greater than diastolic. Optional pulse can be blank. These inputs are demonstration values only.
3. Start measurement. On success, the chosen values are captured in the same-tab session. Failure/skip never creates a measurement. Completed, Results and the generated Report all use the captured reading and the same classification function, not a fixed placeholder.
4. Category, result colour, health message, optional pulse and screening disclaimer appear on both result views and the report. No category is generated for a failed/skipped measurement. The adult chart is not used for patients under 18 or missing age; the interface flags that clinical assessment is needed. This guide does not cover pregnancy.

### Classification logic

| Category | Rule | Result colour |
| --- | --- | --- |
| Crisis Range | Systolic > 180 OR diastolic > 120 | Dark red |
| Stage 2 High BP | Systolic >= 140 OR diastolic >= 90 | Red |
| Stage 1 High BP | Systolic >= 130 OR diastolic >= 80 | Orange |
| Low BP | Systolic < 90 OR diastolic < 60 | Blue |
| Elevated | Systolic 120–129 AND diastolic < 80, with no low component | Yellow |
| Normal | Systolic < 120 AND diastolic < 80, with no low component | Green |

Rules are evaluated from top to bottom: the highest high-BP stage wins when the components disagree. A low component is also flagged when a Stage 1, Stage 2 or crisis result is assigned. For an elevated systolic value with diastolic below 60, Low BP takes precedence and the elevated component is noted. Exactly 180/120 is Stage 2 using the supplied strict above-180/above-120 crisis threshold. Crisis-range results contain a prominent dark-red urgent guidance panel. The high-risk category does not depend on pulse. One reading alone cannot establish a diagnosis.

**Clinical screening references (American Heart Association, accessed 24 December 2026):**
- [Understanding Blood Pressure Readings](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings)
- [When to Call 911 About High Blood Pressure](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/when-to-call-911-for-high-blood-pressure/)
- [Low Blood Pressure](https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/low-blood-pressure-when-blood-pressure-is-too-low)

### Verification results
- `node tests/bp-test.cjs`: PASS — 25 threshold and precedence cases, presets, validation, optional pulse, mixed components, crisis warning and adult applicability.
- `node tests/flow-test.cjs`: PASS — all original navigation/validation flows, all category scenarios through Completed → Results → Report, custom values, missing pulse, no fabricated measurements on error/skip, and 29 page initializers with Back/Restart.
- Chromium passed both patient workflows and layout checks across all 29 pages. The touch checks included 320×568 and 667×375 at 130% zoom. Nine PDF scenarios each produced one A4 page.


## Health Checkup and Test Selection (26 December 2026)

- Existing Health Checkup Step 3 now has a Select All checkbox, individual test checkboxes, live selected count and a Continue to device connection action.
- The selection controller works with any number of registered, available test options. BP is the **only implemented test/device** in this ZIP; other tests have not been invented or enabled.
- Selecting or deselecting all/individual tests updates the count and the master checkbox (including an indeterminate state for partial selection). At least one available test is required to Continue.
- The confirmed selection is stored as a list in same-tab session storage. Changing the selection invalidates old connection/measurement data as before; Back preserves the draft. Only selected supported devices can be reached from the guarded workflow.
- The current selected BP routes to the existing Device connection and Connect BP monitor screens. New tests require their own implemented device, measurement and result workflows before adding them to the catalog and list.
- User and staff checkups use the same selection page; all existing pages, BP classification and report functionality remain intact.
- Run `node tests/flow-test.cjs` for selection, navigation and existing workflow regression checks. The existing Playwright browser and layout audits remain available for visual checks on actual devices.

## Five tests and device flow (26 December 2026, supersedes the BP-only notes above)

- Test selection offers Height, Weight, Body temperature, SpO2 with pulse, and Blood Pressure, with Select All and individual checkboxes. Only selected tests appear in later steps.
- Each test runs: device connection, connection status, measurement, result. Failures open an error page with Retry, Back and Skip. Health history is asked once, after the first test's connection step.
- Tests run in the listed order, with BP last because it has its own preparation and rest countdown. Height, weight, temperature and SpO2 results continue automatically after 5 seconds.
- Multi-test checkups end on `summary.html`. A BP-only checkup keeps the earlier BP screens. BMI is shown only when height and weight were both captured.
- All new values are editable simulated samples with input range checks. No clinical category is given for them.

## BP summary and fit-to-screen update (26 December 2026)

- The multi-test summary labels systolic, diastolic and pulse separately and shows the BP category card.
- On screens wider than 900 px the bottom strip for the zoom buttons is removed. Screens up to 900 px tall use compact spacing. Small screens, the report and high zoom levels still scroll.
- Low BP (below 90 systolic or 60 diastolic) remains an extra category from the earlier assignment.

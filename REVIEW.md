# NexVitals — merged project review

## Review scope

Reviewed the 26 original HTML files, shared CSS and two JavaScript files supplied by the team against the HR message dated 22 December 2026 and the provided welcome screenshot. All original page filenames are retained; three additional pages separate measurement completion, error and report readiness (29 HTML pages in the revised project). The screenshot specifies the welcome screen; the remaining pages use the same design system rather than claiming pixel-identical matches to page-specific screenshots that were not supplied.

## Findings and changes

| Area | Original issue | Revised implementation |
| --- | --- | --- |
| Welcome | Sidebar and old content layout did not resemble reference | Full-width rounded header, left copy and gradient action, right glass panel and heartbeat illustration, responsive stacking |
| Colour scheme | Multiple conflicting teal, purple and light-theme rules | Single stylesheet with all nine exact requested RGB/hex colour tokens |
| Components | Repeated styles and mixed component appearance | Shared cards, headers, buttons, inputs, forms, progress, tables and nav; local Inter, line icons, rounded borders, hover/focus and shadows |
| Registration | Existing registration needed a coherent identity/consent flow | New/returning demo paths with form validation, calculated age and sample OTP |
| Test selection | Five selectable tests and BMI | Only BP is offered during checkup; unrelated readings and BMI removed from results/reports |
| Rest timer | Continue accepted before five minutes finished | 300-second clock-based countdown, reset and continue gate; explicitly labelled accelerated software demo |
| Ready | ready.html contained report screen | Ready for Measurement with cuff/posture confirmation; previous report-ready function moved to report-ready.html |
| Measuring | Mixed measurement queue and error triggered only by temperature | BP-specific automatic progress simulation with successful or explicitly chosen failed outcome |
| Completed | Combined value only, no BP pulse | Dedicated completed page; clearly labelled systolic, diastolic and pulse sample values |
| Error and Skip | Temperature-only error, disconnected devices could be bypassed and results fallback invented values | Dedicated BP error page, Retry/Skip, device connection gate, skip reason and blank skipped/failed report values |
| Reports | Fallback sample readings appeared without actual simulation | Sample numbers only after successful BP simulation; report uses current tab's state |
| Staff | Static claims and placeholder records | Preserved staff screens with demo login, current session record, simulated device status, illustrative audit log |
| Navigation | Sidebar/direct URL could skip earlier steps | Central prerequisite checks with dialog and redirect; report access only after generation |
| Responsive | Inconsistent mobile layout | Shared fluid typography, flexible grid, tablet/mobile navigation, media queries, stacked forms/cards, internal scroll for tables on narrow screens |

## HR design checklist

- Primary background RGB(8,29,54) = #081D36
- Secondary background RGB(14,42,81) = #0E2A51
- Primary accent RGB(9,184,214) = #09B8D6
- Secondary accent RGB(40,127,239) = #287FEF
- Highlight RGB(75,217,208) = #4BD9D0
- Main text RGB(255,255,255) = #FFFFFF
- Secondary text RGB(168,189,210) = #A8BDD2
- Borders RGB(36,69,99) = #244563
- Card RGB(18,48,82) = #123052

All nine colours defined in the shared CSS and used consistently with translucent variants. Applied glassmorphism; dark gradients; round cards, headers and inputs; cyan-to-electric-blue primary buttons; line icons; shadows; hover and keyboard focus; readable spacing; local Inter; two-column layouts where useful; shared responsive design. Mobile widths intentionally stack content and use contained scroll for long navigation/tables.

## Assignment coverage

- Arun Rajput: registration, BP-only test selection, preparation/countdown, ready page and connected sequence.
- Shaikh Saif: measuring progress/status, completed screen and separately labelled sample systolic, diastolic and pulse.
- Shaikh Uzaif: dedicated error handling, Retry/Skip without invalid readings, shared reusable Glassmorphism/CSS, responsive and navigation components.

## Verification

Passed:
- All JavaScript files passed syntax check.
- All 29 HTML pages contain shared styling and controller references, viewport metadata and a page heading; unique element IDs; all local resource and navigation links resolved.
- Exact nine colour variables, glass styling, gradient, local fonts and responsive breakpoints confirmed in source.
- Dependency-free test of controller code with a DOM test double passed new/returning patient, consent decline, invalid identity/DOB, direct URL prerequisite checks, BP-only, device connection failure and retry, device skip, full 300-second timer using controlled time, reset, accelerated demo, readiness confirmations, measurement error/retry/success, measurement skip, reports without invented readings, demo staff login.
- All 29 page controllers initialized with appropriate demo state.

## Responsive UI and report review

- Verified 29 pages in Chromium at widths from 320 to 1920 px. The narrow navigation menu expands to show all links. At larger zoom levels, the forms and tables respond to the space available inside their panels.
- Tested touch input with browser emulation, including zoom, navigation menu and print activation. The print activation test substitutes a callback for the native dialog. Chromium PDF export separately exercises the actual print layout.
- Checked nine one-page A4 exports covering standard, normal, low, elevated, stage 2, mixed, missing pulse, skipped and crisis scenarios. Inspected the standard and long-message renderings.
- Testing did not include physical devices, hardware printers or clinical validation.

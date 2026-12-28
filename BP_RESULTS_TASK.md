# NexVitals — Test Selection & BP Measurement Results

Date: 24 December 2026  
Technology: HTML, CSS, JavaScript

| Requirement | Implementation |
| --- | --- |
| Functioning Test Selection | Live selected count, BP-only options, required selection, preserved on Back. |
| Only selected test | Selected BP routes to the BP monitor and preparation/measurement section; no other tests. |
| Proper BP result | Dedicated result cards for systolic, diastolic and optional pulse, category, result colour and health message. |
| Automatic classification | Central rule function in js/bp.js with strict crisis boundaries, high-stage precedence and low BP detection. |
| Colour-based category | Green, yellow, orange, red, dark red and blue for low BP, within existing navy glass theme. |
| Crisis warning | Prominent dark-red panel with appropriate real-reading emergency/recheck guidance for adult screening examples. |
| Screening disclaimer | One reading cannot establish diagnosis; nonpregnant adult chart, not a clinical product. |
| Testing | 25 boundary cases and every demo scenario tested. Existing 29-page flow and Back/Restart retained. |

Choose an example or custom fictional readings on Ready for Measurement. For quick software testing, use the labelled accelerated demo countdown. No medical device or real patient readings are collected.

See REVIEW.md for browser layout checks. See README for classification references and local browser-test instructions.

# AWS SAA Master

Static AWS Certified Solutions Architect – Associate (`SAA-C03`) practice web app built with **1,019 questions** across all four exam domains.

## Features

- **Browse Mode:** Study all 1,019 questions with 10/25/50/100/All pagination, Question Number or Random sort, Topic (Domain) filter, Status filter, keyword search, and `SHOW ANSWER` toggle.
- **Saved Mode:** Bookmark any question with the star icon for quick review.
- **Learn Mode (1-by-1 by Section):** Step through questions one at a time by AWS SAA-C03 domain (`Cost-Optimized`, `High-Performing`, `Resilient`, `Secure`), jump to any question number, filter unlearned questions, and hear a confirmation chime on every correct answer.
- **Exam Mode (65 Questions · 130 Minutes):** Always-shuffled 65-question mock exam with a 130-minute countdown timer, hidden answer spoilers during the test, score report (`PASS` / `FAIL`, scaled score, domain breakdown), **Exam Readiness Report**, and persistent **Attempt History**.
- **Light / Dark Mode:** Toggle between light and dark themes, saved in `localStorage`.
- **Responsive Design:** Adapts cleanly across desktop, tablet, and mobile screens with a collapsible sidebar drawer.

## Project Structure

- `index.html` — Main app layout and templates
- `styles.css` — Light/dark theme variables, ExamCademy-inspired layout, and responsive breakpoints
- `app.js` — Quiz state, filtering, Learn mode, 130-minute Exam mode, Readiness Report, and Web Audio sound chime
- `data/questions.json` & `data/questions.js` — 1,019 SAA-C03 questions with domain tags and verified answers

## Run Locally

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000/examcademy/](http://localhost:8000/examcademy/).

# NetZeroIQ 🌍🌱
> Personal Carbon Footprint Tracker & Sustainability Awareness Platform.

NetZeroIQ is a premium, lightweight, and fully responsive Carbon Footprint Tracker designed to help individuals calculate, analyze, and pledges actions to reduce their annual ecological impact. Built with modern Vanilla HTML5, CSS3, and ES6 JavaScript, the platform runs instantly in any browser with zero compiler overhead.

🚀 **Live Deployed Site**: [https://net-zero-iq.vercel.app/](https://net-zero-iq.vercel.app/)

---

## 🌟 Key Features

1. **Dashboard & Analytics**:
   - High-impact KPI dashboard visualizing current footprint, committed pledges, and eco-score.
   - Dynamic custom SVG Donut Charts mapping carbon breakdown across categories.
   - Real-time Goal Simulator that projects required savings based on custom reduction targets.
2. **Interactive Footprint Calculator**:
   - A 4-step wizard calculating emissions across **Home Energy**, **Transportation**, **Diet & Food**, and **Waste & Recycling**.
   - Features real-time calculation updates as values slide or input values change.
3. **Eco-Action Planner**:
   - A targeted action checklist where users commit to carbon-reducing pledges (e.g. Telecommuting, solar panels, vegetarian diets).
   - Dynamically calculates emission reductions based on the user's specific calculator data.
4. **Gamified Trivia Quiz**:
   - An 8-question sustainability challenge testing climate change IQ.
   - Unlocks rank-based badges (Seedling, Forest Guardian, Climate Champion, Eco Legend).
5. **Interactive Developer Test Suite**:
   - An in-app test panel allowing judges to execute unit tests inside the browser.

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: Semantic HTML5 & Vanilla ES6 JavaScript modules.
- **Styling**: Vanilla CSS3 using custom Zinc and Emerald style tokens. Features default light mode, dark mode toggle, fluid typography, and grid systems.
- **Visualizations**: Native inline SVG vector rendering (zero external charts library bloat).
- **Vulnerabilities**: Zero third-party library dependencies, ensuring maximum security and loading speed.

---

## 🧪 Testing

NetZeroIQ includes an automated test runner verifying:
1. Carbon calculation math modules.
2. Under-the-hood emission coefficients.
3. Input validation defense mechanisms (XSS script tags, negative numbers).
4. Badges score grading ranges.

### Run tests in Browser:
Go to the **Developer Tests** tab inside the app and click **Run Verification Tests**.

### Run tests in Terminal:
The project supports a native Node.js test script using the built-in `assert` module. To execute:
```bash
npm test
```
*(Runs successfully with zero dependency installations!)*

---

## ♿ Accessibility & Standards

- **Semantic HTML**: Structural landmarks (`<aside>`, `<main>`, `<section>`, `<header>`, `<footer>`).
- **ARIA Compliance**: Tab controls use `role="tablist"`, `aria-selected`, `aria-current="page"`, and SVG images carry `aria-label` labels.
- **Color Contrast**: Maintained at WCAG AAA levels in both Light and Dark themes.
- **Inputs**: All form fields use explicit `<label>` tags linked to input IDs.

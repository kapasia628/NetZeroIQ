/**
 * Charts Engine - Custom SVG-based Donut chart and benchmark bars renderer.
 * Designed to avoid heavy external dependencies for fast rendering, security, and accessibility.
 */
const ChartEngine = (() => {
    // Styling colors for categories
    const CATEGORY_COLORS = {
        energy: '#3b82f6',     // Blue
        transport: '#ef4444',  // Red
        food: '#10b981',       // Emerald
        waste: '#f59e0b'       // Amber
    };

    const CATEGORY_NAMES = {
        energy: 'Home Energy',
        transport: 'Transportation',
        food: 'Food & Diet',
        waste: 'Waste & Recycling'
    };

    /**
     * Renders a responsive SVG Donut Chart
     * @param {string} svgId - Target SVG element ID
     * @param {string} legendId - Target legend container ID
     * @param {Object} breakdown - Category breakdown values { energy, transport, food, waste }
     * @param {number} total - Total footprint value
     */
    function renderDonutChart(svgId, legendId, breakdown, total) {
        const svg = document.getElementById(svgId);
        const legendContainer = document.getElementById(legendId);
        if (!svg || !legendContainer) return;

        // Clear existing SVGs contents
        svg.innerHTML = '';
        legendContainer.innerHTML = '';

        // Center Coordinate: 100, 100. Radius: 60.
        const radius = 60;
        const strokeWidth = 24;
        const circumference = 2 * Math.PI * radius; // Approx 376.991

        // If total is 0, render a placeholder grey ring
        if (total <= 0) {
            svg.innerHTML = `
                <circle cx="100" cy="100" r="${radius}" fill="none" stroke="var(--border-color)" stroke-width="${strokeWidth}" />
            `;
            legendContainer.innerHTML = `
                <div class="empty-state">Enter data in the calculator to see the breakdown!</div>
            `;
            
            // Add center text overlay
            updateCenterText(svgId, "0.0", "Tonnes");
            return;
        }

        // Calculate values and construct segments
        let cumulativePercent = 0;

        Object.keys(breakdown).forEach(category => {
            const val = breakdown[category];
            const percent = val / total;
            
            if (val <= 0) return;

            const segmentSize = percent * circumference;
            const strokeOffset = - (cumulativePercent * circumference);

            // Create SVG Circle Segment
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', '100');
            circle.setAttribute('cy', '100');
            circle.setAttribute('r', radius.toString());
            circle.setAttribute('fill', 'none');
            circle.setAttribute('stroke', CATEGORY_COLORS[category]);
            circle.setAttribute('stroke-width', strokeWidth.toString());
            circle.setAttribute('stroke-dasharray', `${segmentSize} ${circumference}`);
            circle.setAttribute('stroke-dashoffset', strokeOffset.toString());
            circle.setAttribute('class', `chart-segment-${category}`);
            circle.style.transition = 'stroke-dashoffset 0.5s ease-in-out';
            
            // Accessible attributes
            circle.setAttribute('role', 'img');
            circle.setAttribute('aria-label', `${CATEGORY_NAMES[category]}: ${val.toFixed(2)} tonnes (${Math.round(percent * 100)}%)`);

            svg.appendChild(circle);

            // Add to Legend
            const legendItem = document.createElement('div');
            legendItem.className = 'legend-item';
            legendItem.innerHTML = `
                <div class="legend-label-group">
                    <span class="legend-color-dot" style="background-color: ${CATEGORY_COLORS[category]};"></span>
                    <span>${CATEGORY_NAMES[category]}</span>
                </div>
                <div class="legend-value-group">
                    <span>${val.toFixed(1)} t</span>
                    <span class="legend-pct">${Math.round(percent * 100)}%</span>
                </div>
            `;
            legendContainer.appendChild(legendItem);

            cumulativePercent += percent;
        });

        // Add center text overlay
        updateCenterText(svgId, total.toFixed(1), "CO₂e / Yr");
    }

    /**
     * Adds or updates the HTML overlay for donut chart center text
     */
    function updateCenterText(svgId, value, label) {
        const container = document.getElementById(svgId).parentElement;
        if (!container) return;

        // Check if overlay div already exists
        let overlay = container.querySelector('.chart-center-text');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'chart-center-text';
            container.appendChild(overlay);
        }

        overlay.innerHTML = `
            <div class="chart-center-value">${value}</div>
            <div class="chart-center-label">${label}</div>
        `;
    }

    /**
     * Renders benchmark bars comparing user, national average, and global safe target
     * @param {string} containerId - Target container element
     * @param {number} userTotal - User's calculated total footprint
     */
    function renderBenchmarkBars(containerId, userTotal) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const nationalAvg = 12.0; // Tonnes CO2 per person average
        const safeTarget = 2.0;   // Sustainable target threshold

        // Find the maximum value to scale the bars proportionally
        const maxVal = Math.max(userTotal, nationalAvg, 5.0);

        const userWidth = (userTotal / maxVal) * 100;
        const avgWidth = (nationalAvg / maxVal) * 100;
        const targetWidth = (safeTarget / maxVal) * 100;

        container.innerHTML = `
            <div class="benchmark-bar-row">
                <div class="bar-labels">
                    <span class="bar-label">Your Footprint</span>
                    <span class="bar-value">${userTotal.toFixed(1)} tonnes</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill user-bar" style="width: 0%;" data-width="${userWidth}%" aria-valuenow="${userTotal}" aria-valuemin="0" aria-valuemax="${maxVal}"></div>
                </div>
            </div>

            <div class="benchmark-bar-row">
                <div class="bar-labels">
                    <span class="bar-label">National Average</span>
                    <span class="bar-value">${nationalAvg.toFixed(1)} tonnes</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill benchmark-bar" style="width: 0%;" data-width="${avgWidth}%" aria-valuenow="${nationalAvg}" aria-valuemin="0" aria-valuemax="${maxVal}"></div>
                </div>
            </div>

            <div class="benchmark-bar-row">
                <div class="bar-labels">
                    <span class="bar-label">Paris Agreement Target (2050)</span>
                    <span class="bar-value">${safeTarget.toFixed(1)} tonnes</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill target-bar" style="width: 0%;" data-width="${targetWidth}%" aria-valuenow="${safeTarget}" aria-valuemin="0" aria-valuemax="${maxVal}"></div>
                </div>
            </div>
        `;

        // Trigger widths after a short timeout for transition animations
        setTimeout(() => {
            const fills = container.querySelectorAll('.bar-fill');
            fills.forEach(fill => {
                const target = fill.getAttribute('data-width');
                fill.style.width = target;
            });
        }, 100);
    }

    return {
        renderDonutChart,
        renderBenchmarkBars
    };
})();

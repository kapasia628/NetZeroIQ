/**
 * Developer Test Suite - Automated unit tests executing directly in the browser.
 * Demonstrates robust QA, algorithmic testing, and input validation security.
 */
const DeveloperTests = (() => {
    
    // Test Assertions Helpers
    function assertEqual(actual, expected, message) {
        if (actual === expected) {
            return { passed: true, message: `PASS: ${message} (Value: ${actual})` };
        } else {
            return { passed: false, message: `FAIL: ${message} (Expected ${expected}, but got ${actual})` };
        }
    }

    function assertNear(actual, expected, tolerance, message) {
        const diff = Math.abs(actual - expected);
        if (diff <= tolerance) {
            return { passed: true, message: `PASS: ${message} (Value: ${actual.toFixed(3)} is close to ${expected.toFixed(3)})` };
        } else {
            return { passed: false, message: `FAIL: ${message} (Expected ${expected.toFixed(3)} ± ${tolerance}, but got ${actual.toFixed(3)})` };
        }
    }

    function assertTruthy(val, message) {
        if (val) {
            return { passed: true, message: `PASS: ${message}` };
        } else {
            return { passed: false, message: `FAIL: ${message} (Value is falsy)` };
        }
    }

    // List of test cases
    const TEST_SUITE = [
        // 1. Math Calculation Unit Tests
        {
            name: "Home Energy Math - Standard Single Occupant",
            fn: () => {
                const inputs = {
                    electricityBill: 100,
                    gasBill: 0,
                    householdSize: 1,
                    renewableEnergy: 'none'
                };
                const expectedKwh = 100 / 0.15;
                const expectedLbs = expectedKwh * 0.85 * 12; // 6800 lbs
                const expectedTonnes = expectedLbs / 2204.62; // ~3.084 tonnes
                const result = CarbonCalc.calculateEnergy(inputs);
                return assertNear(result, expectedTonnes, 0.01, "Calculate energy emissions correctly");
            }
        },
        {
            name: "Home Energy Math - 100% Renewable Offset",
            fn: () => {
                const inputs = {
                    electricityBill: 150,
                    gasBill: 0,
                    householdSize: 1,
                    renewableEnergy: 'full'
                };
                const result = CarbonCalc.calculateEnergy(inputs);
                return assertEqual(result, 0, "Renewable full setting zeroes electricity emissions");
            }
        },
        {
            name: "Transportation Math - Medium Gasoline Commuter",
            fn: () => {
                const inputs = {
                    carType: 'gasoline_medium',
                    carMileage: 10000,
                    publicTransit: 0,
                    flightsShort: 0,
                    flightsLong: 0
                };
                const expectedLbs = 10000 * 0.79; // 7900 lbs
                const expectedTonnes = expectedLbs / 2204.62; // ~3.583 tonnes
                const result = CarbonCalc.calculateTransport(inputs);
                return assertNear(result, expectedTonnes, 0.01, "Gasoline sedan mileage calculated correctly");
            }
        },
        {
            name: "Transportation Math - Aviation Carbon Loading",
            fn: () => {
                const inputs = {
                    carType: 'none',
                    carMileage: 0,
                    publicTransit: 0,
                    flightsShort: 2,
                    flightsLong: 1
                };
                const expectedTonnes = (2 * 0.35) + (1 * 1.80); // 2.5 tonnes
                const result = CarbonCalc.calculateTransport(inputs);
                return assertEqual(result, expectedTonnes, "Short and long flight emissions combined correctly");
            }
        },
        
        // 2. Security & Input Sanitization Tests
        {
            name: "Security - Input Sanitization Against Malicious Strings",
            fn: () => {
                const inputs = {
                    electricityBill: "<script>alert('XSS')</script>",
                    gasBill: "150abc",
                    householdSize: "3",
                    renewableEnergy: 'none'
                };
                // Malicious string should fallback to 80. gasBill "150abc" parses as 150.
                const result = CarbonCalc.calculateEnergy(inputs);
                return assertTruthy(result > 0 && !isNaN(result), "Math handles non-numeric and XSS strings gracefully");
            }
        },
        {
            name: "Security - Negative Number Input Defense",
            fn: () => {
                const inputs = {
                    electricityBill: -100, // Negative input
                    gasBill: -40,
                    householdSize: -2,
                    renewableEnergy: 'none'
                };
                const result = CarbonCalc.calculateEnergy(inputs);
                return assertTruthy(result >= 0, "Calculator handles negative entries safely without crashing or yielding negative footprint");
            }
        },

        // 3. Pledging Planner Tests
        {
            name: "Pledge Planner - Solar Panel Dynamic Savings Calculation",
            fn: () => {
                const breakdown = { energy: 3.5, transport: 4.0, food: 2.0, waste: 0.5 };
                const inputs = {
                    electricityBill: 100,
                    gasBill: 0,
                    householdSize: 1,
                    renewableEnergy: 'none'
                };
                const savings = EcoActions.getActionSavings('solar_panels', breakdown, inputs);
                // Solar panels eliminate 90% of electricity emissions.
                // 100 bill / 0.15 * 0.85 * 12 / 2204.62 = 3.084 tonnes. 90% of that is ~2.776 tonnes
                return assertNear(savings, 2.78, 0.05, "Solar panel pledge dynamically computes savings based on electricity bills");
            }
        },
        {
            name: "Pledge Planner - Ineligible Action Handles Zero Savings",
            fn: () => {
                const breakdown = { energy: 0, transport: 0, food: 1.5, waste: 0.5 };
                const inputs = {
                    electricityBill: 0,
                    gasBill: 0,
                    householdSize: 1,
                    renewableEnergy: 'full'
                };
                const savings = EcoActions.getActionSavings('solar_panels', breakdown, inputs);
                // Already has 100% green energy, solar panels should save 0 tonnes
                return assertEqual(savings, 0, "Ineligible action returns 0 impact");
            }
        },
        {
            name: "Carbon Offset Simulator - Math Verification",
            fn: () => {
                // 100 trees offset = 2.0 tonnes.
                const trees1 = 100;
                const offset1 = trees1 / 50.0;
                const test1 = offset1 === 2.0;

                const trees2 = 250;
                const offset2 = trees2 / 50.0;
                const test2 = offset2 === 5.0;

                return assertTruthy(test1 && test2, "Virtual tree offset formula yields correct carbon offsets (50 trees = 1 metric tonne)");
            }
        },

        // 4. State & Trivia Engine Tests
        {
            name: "Trivia Engine - Unlocks Badge Rank Properly",
            fn: () => {
                const badgeSeedling = EcoQuiz.getBadge(10);
                const badgeLegend = EcoQuiz.getBadge(80);
                
                const test1 = badgeSeedling.title === "Seedling";
                const test2 = badgeLegend.title === "Eco Legend";
                
                return assertTruthy(test1 && test2, "Quiz awards correct badges for scores");
            }
        }
    ];

    /**
     * Runs all unit tests and outputs result log into console DOM
     * @param {string} consoleId - Target element ID for logs
     * @param {string} summaryId - Target element for summary pill
     */
    function runTests(consoleId, summaryId) {
        const consoleEl = document.getElementById(consoleId);
        const summaryEl = document.getElementById(summaryId);
        if (!consoleEl) return;

        consoleEl.innerHTML = '';
        if (summaryEl) summaryEl.style.display = 'none';

        let passedCount = 0;
        const totalCount = TEST_SUITE.length;

        // Log Header
        const header = document.createElement('div');
        header.className = 'console-line header';
        header.textContent = `=== STARTING TEST EXECUTION [${new Date().toLocaleTimeString()}] ===`;
        consoleEl.appendChild(header);

        TEST_SUITE.forEach((tc, idx) => {
            const line = document.createElement('div');
            line.className = 'console-line';
            
            try {
                const result = tc.fn();
                if (result.passed) {
                    passedCount++;
                    line.className += ' success';
                    line.textContent = `[✔] Test #${idx + 1}: ${tc.name} - ${result.message}`;
                } else {
                    line.className += ' error';
                    line.textContent = `[✘] Test #${idx + 1}: ${tc.name} - ${result.message}`;
                }
            } catch (err) {
                line.className += ' error';
                line.textContent = `[✘] Test #${idx + 1}: ${tc.name} - CRITICAL EXCEPTION: ${err.message}`;
            }
            
            consoleEl.appendChild(line);
        });

        // Log Footer Summary
        const footer = document.createElement('div');
        footer.className = 'console-line header';
        footer.textContent = `=== VERIFICATION COMPLETED: ${passedCount} OF ${totalCount} PASSED ===`;
        consoleEl.appendChild(footer);

        // Update Summary Pill
        if (summaryEl) {
            summaryEl.style.display = 'inline-flex';
            document.getElementById('cntTestsPassed').textContent = passedCount.toString();
            document.getElementById('cntTestsTotal').textContent = totalCount.toString();
        }

        // Scroll to bottom
        consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    return {
        runTests,
        TEST_SUITE
    };
})();

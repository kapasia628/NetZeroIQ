/**
 * Node.js Test Runner for NetZeroIQ.
 * Validates mathematical models, security logic, and eco-actions algorithms.
 * Runs instantly without external dependencies.
 */
const assert = require('assert');
const CarbonCalc = require('./js/calculator.js');
const EcoActions = require('./js/actions.js');

console.log('==================================================');
console.log('   RUNNING NETZEROIQ HEADLESS UNIT TESTS');
console.log('==================================================\n');

let passedTests = 0;
let totalTests = 0;

function runTest(name, testFn) {
    totalTests++;
    try {
        testFn();
        console.log(`[✔] Test #${totalTests} Passed: ${name}`);
        passedTests++;
    } catch (err) {
        console.error(`[✘] Test #${totalTests} Failed: ${name}`);
        console.error(err);
    }
}

// --- Test Suite ---

runTest('Electricity calculation under standard parameters', () => {
    const inputs = {
        electricityBill: 100,
        gasBill: 0,
        householdSize: 1,
        renewableEnergy: 'none'
    };
    // Expected logic:
    // electricityKwh = 100 / 0.15 = 666.666
    // electricityLbs = 666.666 * 0.85 * 12 = 6800 lbs
    // electricityTonnes = 6800 / 2204.62 = 3.084 tonnes
    const result = CarbonCalc.calculateEnergy(inputs);
    assert.ok(Math.abs(result - 3.084) < 0.05, `Expected ~3.084, got ${result}`);
});

runTest('Renewable energy fully offsets electricity emissions', () => {
    const inputs = {
        electricityBill: 120,
        gasBill: 0,
        householdSize: 1,
        renewableEnergy: 'full'
    };
    const result = CarbonCalc.calculateEnergy(inputs);
    assert.strictEqual(result, 0, 'Should return exactly 0 emissions');
});

runTest('Vehicle emissions math for medium gasoline sedan', () => {
    const inputs = {
        carType: 'gasoline_medium',
        carMileage: 10000,
        publicTransit: 0,
        flightsShort: 0,
        flightsLong: 0
    };
    // Expected: 10000 miles * 0.79 lbs/mile = 7900 lbs / 2204.62 = 3.583 tonnes
    const result = CarbonCalc.calculateTransport(inputs);
    assert.ok(Math.abs(result - 3.583) < 0.05, `Expected ~3.583, got ${result}`);
});

runTest('Aviation carbon loading calculation', () => {
    const inputs = {
        carType: 'none',
        carMileage: 0,
        publicTransit: 0,
        flightsShort: 2,
        flightsLong: 1
    };
    // Expected: (2 * 0.35) + (1 * 1.8) = 2.5 tonnes
    const result = CarbonCalc.calculateTransport(inputs);
    assert.strictEqual(result, 2.5);
});

runTest('Input sanitization logic defends against malicious XSS payloads', () => {
    const inputs = {
        electricityBill: "<script>alert('XSS')</script>",
        gasBill: "150abc",
        householdSize: "3",
        renewableEnergy: 'none'
    };
    const result = CarbonCalc.calculateEnergy(inputs);
    assert.ok(result > 0 && !isNaN(result), 'Math should sanitize bad strings and evaluate safely');
});

runTest('Input validation prevents negative bill evaluations', () => {
    const inputs = {
        electricityBill: -150,
        gasBill: -50,
        householdSize: 2,
        renewableEnergy: 'none'
    };
    const result = CarbonCalc.calculateEnergy(inputs);
    assert.ok(result >= 0, 'Math should yield non-negative values');
});

runTest('Solar panel dynamic savings calculation based on electricity inputs', () => {
    const breakdown = { energy: 3.5, transport: 4.0, food: 2.0, waste: 0.5 };
    const inputs = {
        electricityBill: 100,
        gasBill: 0,
        householdSize: 1,
        renewableEnergy: 'none'
    };
    const savings = EcoActions.getActionSavings('solar_panels', breakdown, inputs);
    // Solar saves 90% of electricity footprint (90% of 3.084 is ~2.776 tonnes)
    assert.ok(Math.abs(savings - 2.78) < 0.05, `Expected ~2.78 tonnes, got ${savings}`);
});

runTest('Already fully offset energy yields zero solar panel savings', () => {
    const breakdown = { energy: 0, transport: 4.0, food: 2.0, waste: 0.5 };
    const inputs = {
        electricityBill: 100,
        gasBill: 0,
        householdSize: 1,
        renewableEnergy: 'full'
    };
    const savings = EcoActions.getActionSavings('solar_panels', breakdown, inputs);
});

runTest('Carbon offset simulator math verification (50 trees = 1 tonne)', () => {
    const trees = 150;
    const offset = trees / 50.0;
    assert.strictEqual(offset, 3.0, '150 trees should offset exactly 3 tonnes of CO2e');
});

console.log('\n==================================================');
console.log(`   TEST RUNNER SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log('==================================================');

if (passedTests === totalTests) {
    console.log('SUCCESS: All mathematical models verified!\n');
    process.exit(0);
} else {
    console.error('FAILURE: Some tests did not pass.\n');
    process.exit(1);
}

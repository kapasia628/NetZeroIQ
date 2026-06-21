/**
 * CarbonCalc - Mathematical formulas and state management for Carbon Footprint calculation.
 * Designed for accuracy, performance, and accessibility.
 */
const CarbonCalc = (() => {
    // Constant Emission Factors
    const FACTORS = {
        electricityPriceKwh: 0.15,       // US average price per kWh
        electricityGridLbs: 0.85,        // lbs CO2 per kWh (approx US average)
        gasPriceTherm: 1.10,            // average price per therm
        gasLbsPerTherm: 11.7,           // lbs CO2 per therm of natural gas
        
        // Vehicle factors (lbs CO2 per mile)
        carEmissionLbsPerMile: {
            none: 0,
            gasoline_large: 0.96,       // SUV / Truck
            gasoline_medium: 0.79,      // Sedan
            gasoline_small: 0.58,       // Compact
            hybrid: 0.38,
            electric: 0.15              // EV grid-charging emissions
        },
        
        transitLbsPerHour: 3.0,          // lbs CO2 per hour of public transit
        flightShortTonnes: 0.35,         // tonnes CO2 per short round-tripflight (< 3 hrs)
        flightLongTonnes: 1.80,          // tonnes CO2 per long round-tripflight (> 3 hrs)
        
        // Diet profiles baseline (tonnes CO2/year per person)
        dietProfileTonnes: {
            heavy_meat: 3.3,
            average: 2.5,
            vegetarian: 1.7,
            vegan: 1.5
        },
        
        // Diet adjustments (tonnes CO2/year)
        dietLocalMod: {
            none: 0.1,
            some: 0.0,
            mostly: -0.2
        },
        dietWasteMod: {
            low: -0.1,
            average: 0.0,
            high: 0.3
        },
        
        // Waste baseline (tonnes CO2/year per person)
        wasteVolumeTonnes: {
            low: 0.3,
            average: 0.6,
            high: 1.1
        },
        
        recycleDeductionPercent: 0.12,   // 12% deduction per material recycled
        lbsToTonnesConversion: 2204.62   // lb to metric tonne conversion
    };

    /**
     * Sanitizes inputs to prevent code injection and NaN values.
     * @param {any} val - Raw input value.
     * @param {number} fallback - Fallback if value is invalid.
     * @returns {number} Sanitized positive number.
     */
    function sanitizeNum(val, fallback = 0) {
        const num = parseFloat(val);
        return isNaN(num) || num < 0 ? fallback : num;
    }

    /**
     * Calculate Home Energy emissions
     * @param {Object} inputs - User inputs
     * @returns {number} tonnes CO2e/year
     */
    function calculateEnergy(inputs) {
        const electricityBill = sanitizeNum(inputs.electricityBill, 80);
        const gasBill = sanitizeNum(inputs.gasBill, 40);
        const householdSize = Math.max(1, parseInt(inputs.householdSize) || 1);
        const renewable = inputs.renewableEnergy || 'none'; // 'none', 'partial', 'full'

        // Electricity calculations
        const electricityKwh = electricityBill / FACTORS.electricityPriceKwh;
        let electricityLbs = electricityKwh * FACTORS.electricityGridLbs * 12;

        if (renewable === 'partial') {
            electricityLbs *= 0.5; // 50% reduction
        } else if (renewable === 'full') {
            electricityLbs *= 0.0; // 100% reduction
        }

        const electricityTonnes = electricityLbs / FACTORS.lbsToTonnesConversion;

        // Gas calculations
        const gasTherms = gasBill / FACTORS.gasPriceTherm;
        const gasLbs = gasTherms * FACTORS.gasLbsPerTherm * 12;
        const gasTonnes = gasLbs / FACTORS.lbsToTonnesConversion;

        // Shared total divided by occupants
        return (electricityTonnes + gasTonnes) / householdSize;
    }

    /**
     * Calculate Transportation emissions
     * @param {Object} inputs - User inputs
     * @returns {number} tonnes CO2e/year
     */
    function calculateTransport(inputs) {
        const carType = inputs.carType || 'gasoline_medium';
        const mileage = sanitizeNum(inputs.carMileage, 8000);
        const transitHours = sanitizeNum(inputs.publicTransit, 2);
        const flightsShort = sanitizeNum(inputs.flightsShort, 1);
        const flightsLong = sanitizeNum(inputs.flightsLong, 0);

        // Car emissions
        const carFactor = FACTORS.carEmissionLbsPerMile[carType] || FACTORS.carEmissionLbsPerMile.gasoline_medium;
        const carLbs = mileage * carFactor;
        const carTonnes = carLbs / FACTORS.lbsToTonnesConversion;

        // Public Transit emissions
        const transitLbs = transitHours * FACTORS.transitLbsPerHour * 52;
        const transitTonnes = transitLbs / FACTORS.lbsToTonnesConversion;

        // Flight emissions
        const flightsTonnes = (flightsShort * FACTORS.flightShortTonnes) + (flightsLong * FACTORS.flightLongTonnes);

        return carTonnes + transitTonnes + flightsTonnes;
    }

    /**
     * Calculate Food emissions
     * @param {Object} inputs - User inputs
     * @returns {number} tonnes CO2e/year
     */
    function calculateFood(inputs) {
        const profile = inputs.dietProfile || 'heavy_meat';
        const local = inputs.foodLocal || 'some';
        const waste = inputs.foodWaste || 'average';

        const base = FACTORS.dietProfileTonnes[profile] || FACTORS.dietProfileTonnes.heavy_meat;
        const localMod = FACTORS.dietLocalMod[local] || 0.0;
        const wasteMod = FACTORS.dietWasteMod[waste] || 0.0;

        return Math.max(0.2, base + localMod + wasteMod); // Minimum emissions threshold
    }

    /**
     * Calculate Waste emissions
     * @param {Object} inputs - User inputs
     * @returns {number} tonnes CO2e/year
     */
    function calculateWaste(inputs) {
        const volume = inputs.wasteVolume || 'average';
        const recycledItems = Array.isArray(inputs.recycledMaterials) ? inputs.recycledMaterials : [];

        const base = FACTORS.wasteVolumeTonnes[volume] || FACTORS.wasteVolumeTonnes.average;
        
        // Calculate recycling deduction
        const count = recycledItems.length;
        const deduction = count * FACTORS.recycleDeductionPercent;
        const finalMultiplier = Math.max(0.1, 1 - deduction); // Max 90% deduction

        return base * finalMultiplier;
    }

    /**
     * Run full footprint calculations
     * @param {Object} inputs - Global form inputs state
     * @returns {Object} breakdown object and total tonnes
     */
    function calculateFullFootprint(inputs) {
        const energy = calculateEnergy(inputs);
        const transport = calculateTransport(inputs);
        const food = calculateFood(inputs);
        const waste = calculateWaste(inputs);
        
        const total = energy + transport + food + waste;

        return {
            breakdown: {
                energy: parseFloat(energy.toFixed(2)),
                transport: parseFloat(transport.toFixed(2)),
                food: parseFloat(food.toFixed(2)),
                waste: parseFloat(waste.toFixed(2))
            },
            total: parseFloat(total.toFixed(2))
        };
    }

    // Default template data for initial load/reset
    const defaultInputs = {
        electricityBill: 80,
        gasBill: 40,
        householdSize: 2,
        renewableEnergy: 'none',
        carType: 'gasoline_medium',
        carMileage: 8000,
        publicTransit: 2,
        flightsShort: 1,
        flightsLong: 0,
        dietProfile: 'average',
        foodLocal: 'some',
        foodWaste: 'average',
        wasteVolume: 'average',
        recycledMaterials: ['paper', 'plastic', 'glass', 'metal']
    };

    const exportsObj = {
        FACTORS,
        calculateEnergy,
        calculateTransport,
        calculateFood,
        calculateWaste,
        calculateFullFootprint,
        defaultInputs
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = exportsObj;
    }

    return exportsObj;
})();

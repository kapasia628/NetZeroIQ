/**
 * Eco-Action Planner - Database and impact calculations for ecological pledges.
 * Supports static savings and dynamic savings linked to calculator inputs.
 */
const EcoActions = (() => {
    // Database of actions
    const ACTIONS = [
        // Energy Actions
        {
            id: 'solar_panels',
            category: 'energy',
            name: 'Install Rooftop Solar Panels',
            desc: 'Generate clean energy locally. This eliminates up to 90% of your remaining household electricity emissions.',
            impactText: 'Up to 2.2 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                // If they already have 100% green energy, solar has no further impact
                if (inputs.renewableEnergy === 'full') return 0;
                // Otherwise, save 90% of electricity emissions
                const electricityBill = parseFloat(inputs.electricityBill) || 0;
                const electricityKwh = electricityBill / CarbonCalc.FACTORS.electricityPriceKwh;
                let electricityLbs = electricityKwh * CarbonCalc.FACTORS.electricityGridLbs * 12;
                if (inputs.renewableEnergy === 'partial') electricityLbs *= 0.5;
                const electricityTonnes = (electricityLbs / CarbonCalc.FACTORS.lbsToTonnesConversion) / (inputs.householdSize || 2);
                return parseFloat((electricityTonnes * 0.9).toFixed(2));
            }
        },
        {
            id: 'smart_thermostat',
            category: 'energy',
            name: 'Install a Smart Thermostat',
            desc: 'Optimize heating and cooling settings automatically. Reduces heating energy use by up to 15%.',
            impactText: 'Avg: 0.35 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                // Reduces gas bill emissions by 15%
                const gasBill = parseFloat(inputs.gasBill) || 0;
                const gasTherms = gasBill / CarbonCalc.FACTORS.gasPriceTherm;
                const gasLbs = gasTherms * CarbonCalc.FACTORS.gasLbsPerTherm * 12;
                const gasTonnes = (gasLbs / CarbonCalc.FACTORS.lbsToTonnesConversion) / (inputs.householdSize || 2);
                return parseFloat((gasTonnes * 0.15).toFixed(2));
            }
        },
        {
            id: 'led_retrofit',
            category: 'energy',
            name: 'Upgrade to LED Lighting',
            desc: 'Replace incandescent bulbs with energy-efficient LEDs. Uses 75% less electricity.',
            impactText: 'Avg: 0.12 tonnes/yr',
            calculateImpact: (breakdown) => Math.min(breakdown.energy * 0.08, 0.15)
        },
        {
            id: 'cold_wash',
            category: 'energy',
            name: 'Wash Laundry in Cold Water',
            desc: 'Heating water accounts for 90% of the energy needed to wash clothes. Cold washes cut this footprint.',
            impactText: 'Avg: 0.08 tonnes/yr',
            calculateImpact: (breakdown) => Math.min(breakdown.energy * 0.05, 0.08)
        },

        // Transport Actions
        {
            id: 'commute_transit',
            category: 'transport',
            name: 'Pledge to Use Public Transit',
            desc: 'Commit to commuting via train, bus, or light rail. Replaces 3,000 miles of driving per year.',
            impactText: 'Avg: 0.90 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.carType === 'none' || inputs.carMileage < 3000) return 0;
                const carFactor = CarbonCalc.FACTORS.carEmissionLbsPerMile[inputs.carType] || 0.79;
                const transitFactor = CarbonCalc.FACTORS.transitLbsPerHour;
                
                // 3000 miles replaced. Assume average transit speed 30mph -> 100 hours transit
                const carLbsSaved = 3000 * carFactor;
                const transitLbsAdded = 100 * transitFactor;
                const netLbs = carLbsSaved - transitLbsAdded;
                return Math.max(0, parseFloat((netLbs / CarbonCalc.FACTORS.lbsToTonnesConversion).toFixed(2)));
            }
        },
        {
            id: 'telecommute',
            category: 'transport',
            name: 'Work from Home 2 Days/Week',
            desc: 'Reduce commute trips. Eliminates 40% of your weekly vehicle commuting mileage.',
            impactText: 'Dynamic savings',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.carType === 'none' || inputs.carMileage < 1000) return 0;
                // Commute is typically 60% of vehicle mileage. WFH 2/5 days cuts WFH commute by 40%.
                const commuteMileage = inputs.carMileage * 0.60;
                const mileageSaved = commuteMileage * 0.40;
                const carFactor = CarbonCalc.FACTORS.carEmissionLbsPerMile[inputs.carType] || 0.79;
                const lbsSaved = mileageSaved * carFactor;
                return parseFloat((lbsSaved / CarbonCalc.FACTORS.lbsToTonnesConversion).toFixed(2));
            }
        },
        {
            id: 'electric_vehicle',
            category: 'transport',
            name: 'Switch to an Electric Vehicle (EV)',
            desc: 'Replace your standard gasoline combustion car with an EV. Charges off the grid.',
            impactText: 'High savings',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.carType === 'none' || inputs.carType === 'electric') return 0;
                // Difference between current car factor and EV factor
                const currentFactor = CarbonCalc.FACTORS.carEmissionLbsPerMile[inputs.carType];
                const evFactor = CarbonCalc.FACTORS.carEmissionLbsPerMile.electric;
                const lbsSaved = inputs.carMileage * (currentFactor - evFactor);
                return parseFloat((lbsSaved / CarbonCalc.FACTORS.lbsToTonnesConversion).toFixed(2));
            }
        },

        // Food Actions
        {
            id: 'meatless_mondays',
            category: 'food',
            name: 'Pledge Meatless Mondays',
            desc: 'Cut out all meat for one day a week. Reduces food emissions by approximately 14%.',
            impactText: 'Avg: 0.35 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.dietProfile === 'vegan' || inputs.dietProfile === 'vegetarian') return 0;
                return parseFloat((breakdown.food * 0.14).toFixed(2));
            }
        },
        {
            id: 'vegan_diet',
            category: 'food',
            name: 'Adopt a Plant-Based (Vegan) Diet',
            desc: 'Eliminate meat, dairy, and eggs. This represents the single largest way to reduce dietary impact.',
            impactText: 'Up to 1.8 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.dietProfile === 'vegan') return 0;
                
                // Baseline diet calculations
                const currentDietBase = CarbonCalc.FACTORS.dietProfileTonnes[inputs.dietProfile];
                const veganDietBase = CarbonCalc.FACTORS.dietProfileTonnes.vegan;
                
                return parseFloat((currentDietBase - veganDietBase).toFixed(2));
            }
        },
        {
            id: 'zero_food_waste',
            category: 'food',
            name: 'Reduce Food Waste to Zero',
            desc: 'Pledge careful shopping and portioning. Lowers your food waste modifier from high/average to minimal.',
            impactText: 'Avg: 0.25 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                if (inputs.foodWaste === 'low') return 0;
                
                let modifierDifference = 0;
                if (inputs.foodWaste === 'high') {
                    // Difference between high (+0.3) and low (-0.1) is 0.4 tonnes
                    modifierDifference = 0.4;
                } else if (inputs.foodWaste === 'average') {
                    // Difference between average (0.0) and low (-0.1) is 0.1 tonnes
                    modifierDifference = 0.1;
                }
                return modifierDifference;
            }
        },

        // Waste Actions
        {
            id: 'backyard_compost',
            category: 'waste',
            name: 'Start Composting Organic Waste',
            desc: 'Redirect food scraps and yard waste from landfills. Reduces organic decomposition methane emissions.',
            impactText: 'Avg: 0.15 tonnes/yr',
            calculateImpact: (breakdown, inputs) => {
                // If they already recycle organics, no new savings
                if (inputs.recycledMaterials.includes('organics')) return 0;
                // Compost represents approx 0.12 tonnes of waste emissions potential
                return 0.12;
            }
        },
        {
            id: 'zero_plastics',
            category: 'waste',
            name: 'Eliminate Single-Use Plastics',
            desc: 'Pledge to buy products with zero plastic packaging, carry reusable bags and bottles.',
            impactText: 'Avg: 0.10 tonnes/yr',
            calculateImpact: (breakdown) => parseFloat((breakdown.waste * 0.15).toFixed(2))
        },
        {
            id: 'clothing_repair',
            category: 'waste',
            name: 'Pledge Repair & Secondhand First',
            desc: 'Repair clothing and electronics instead of buying new, and source secondhand goods.',
            impactText: 'Avg: 0.18 tonnes/yr',
            calculateImpact: (breakdown) => parseFloat((breakdown.waste * 0.20).toFixed(2))
        }
    ];

    /**
     * Calculates the estimated savings of a specific action.
     * @param {string} actionId - Target action
     * @param {Object} breakdown - Breakdown values from calculator
     * @param {Object} inputs - Global form inputs
     * @returns {number} tonnes CO2 saved
     */
    function getActionSavings(actionId, breakdown, inputs) {
        const action = ACTIONS.find(a => a.id === actionId);
        if (!action) return 0;
        return action.calculateImpact(breakdown, inputs);
    }

    const exportsObj = {
        ACTIONS,
        getActionSavings
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = exportsObj;
    }

    return exportsObj;
})();

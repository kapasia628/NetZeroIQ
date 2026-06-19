/**
 * Eco-Trivia Game - Database and state controller for the sustainability trivia quiz.
 */
const EcoQuiz = (() => {
    // 8 trivia questions
    const QUESTIONS = [
        {
            question: "Which of the following activities contributes the most to an average household's carbon footprint?",
            options: [
                "Leaving charger cables plugged in",
                "Heating and cooling the house",
                "Using the dishwasher daily",
                "Washing clothes on cold cycles"
            ],
            correctIndex: 1,
            explanation: "Space heating and cooling account for over 50% of the energy use in an average home, representing the largest single household emission source."
        },
        {
            question: "Approximately what percentage of global greenhouse gas emissions comes from food production?",
            options: [
                "Around 5%",
                "About 12%",
                "Over 25%",
                "Nearly 50%"
            ],
            correctIndex: 2,
            explanation: "Food systems represent approximately 26% of global greenhouse gas emissions. This includes agriculture, land use, transport, and packaging."
        },
        {
            question: "Which type of diet generally results in the lowest annual carbon footprint?",
            options: [
                "Vegan (strictly plant-based)",
                "Vegetarian (no meat/fish)",
                "Flexitarian (mostly plants, occasional meat)",
                "Locavore (all meat/plants sourced locally)"
            ],
            correctIndex: 0,
            explanation: "A strictly vegan plant-based diet has the lowest carbon footprint, saving up to 50% of food emissions compared to a heavy meat-eating diet, because raising livestock is highly carbon-intensive."
        },
        {
            question: "What does the term 'embodied carbon' mean?",
            options: [
                "Carbon dioxide trapped inside soda cans",
                "Emissions generated during the manufacture and transport of a product",
                "Carbon absorbed by human bodies from breathing",
                "Emissions offset by planting trees"
            ],
            correctIndex: 1,
            explanation: "Embodied carbon refers to the greenhouse gases generated during a product's raw material extraction, manufacturing, transportation, and construction before it is ever used."
        },
        {
            question: "How does composting organic waste help combat climate change?",
            options: [
                "It absorbs carbon dioxide directly from the clouds",
                "It prevents organic matter from decomposing into methane gas in anaerobic landfills",
                "It speeds up solar energy capture by garden plants",
                "It cools the average local air temperature"
            ],
            correctIndex: 1,
            explanation: "When organic waste is buried in landfills, it decomposes without oxygen (anaerobically), producing methane—a gas 28x more potent than CO2. Composting decomposes waste aerobically, avoiding methane."
        },
        {
            question: "Which transportation method has the highest carbon emissions per passenger-mile?",
            options: [
                "Riding an electric train",
                "Flying on a commercial flight",
                "Driving a gasoline-powered SUV alone",
                "Taking a hybrid public bus"
            ],
            correctIndex: 2,
            explanation: "Driving a heavy gasoline vehicle (like an SUV) alone emits more CO2 per passenger-mile (~0.96 lbs) than flying, which distributes emissions across hundreds of passengers, though long flights still sum to huge numbers."
        },
        {
            question: "What is the primary target limit for global warming set by the Paris Climate Agreement?",
            options: [
                "0.5°C above pre-industrial levels",
                "1.5°C above pre-industrial levels",
                "3.0°C above pre-industrial levels",
                "5.0°C above pre-industrial levels"
            ],
            correctIndex: 1,
            explanation: "The Paris Agreement aims to limit global warming to well below 2°C, and preferably limit it to 1.5°C above pre-industrial levels, to avoid severe climate tipping points."
        },
        {
            question: "What is the global target carbon footprint per person per year to prevent runaway climate change by 2050?",
            options: [
                "Under 2.0 tonnes CO2e",
                "Exactly 5.0 tonnes CO2e",
                "Around 10.0 tonnes CO2e",
                "Over 15.0 tonnes CO2e"
            ],
            correctIndex: 0,
            explanation: "To reach net-zero emissions by 2050, the average individual carbon footprint needs to drop to under 2.0 tonnes per year. Currently, the US average is about 16 tonnes per person."
        }
    ];

    // Badge rankings based on cumulative score (10 pts per correct answer)
    const BADGES = {
        seedling: { minScore: 0, title: "Seedling", icon: "🌱" },
        guardian: { minScore: 30, title: "Forest Guardian", icon: "🌳" },
        champion: { minScore: 60, title: "Climate Champion", icon: "🏆" },
        legend: { minScore: 80, title: "Eco Legend", icon: "🌟" }
    };

    /**
     * Determines badge based on current score
     * @param {number} score - Trivia points
     * @returns {Object} badge object
     */
    function getBadge(score) {
        if (score >= BADGES.legend.minScore) return BADGES.legend;
        if (score >= BADGES.champion.minScore) return BADGES.champion;
        if (score >= BADGES.guardian.minScore) return BADGES.guardian;
        return BADGES.seedling;
    }

    return {
        QUESTIONS,
        getBadge
    };
})();

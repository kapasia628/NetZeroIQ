/**
 * NetZeroIQ Main Controller - Orchestrates UI, event binding, and state synchronization.
 * Default Light Mode and mobile-responsive layouts.
 */
document.addEventListener('DOMContentLoaded', () => {
    
    // =========================================================================
    // GLOBAL APPLICATION STATE
    // =========================================================================
    let state = {
        inputs: { ...CarbonCalc.defaultInputs },
        pledgedActions: [],
        reductionGoalPct: 15,
        offsetTrees: 0,
        quiz: {
            active: false,
            currentQuestion: 0,
            score: 0,
            answered: false,
            badge: 'Seedling'
        },
        calculations: {
            breakdown: { energy: 0, transport: 0, food: 0, waste: 0 },
            total: 0
        },
        initialSetupFootprint: null // Tracks first calculated footprint to show improvements
    };

    let activeStep = 0; // Calculator tab step index (0-3)

    // =========================================================================
    // DOM CACHING
    // =========================================================================
    const views = {
        dashboard: document.getElementById('dashboardView'),
        calculator: document.getElementById('calculatorView'),
        actions: document.getElementById('actionsView'),
        quiz: document.getElementById('quizView'),
        tests: document.getElementById('testsView')
    };

    const navItems = document.querySelectorAll('.nav-item');
    const sidebar = document.getElementById('sidebar');
    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const mobileCloseBtn = document.getElementById('mobileCloseBtn');
    const contentWrapper = document.getElementById('contentWrapper');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const themeToggleText = document.getElementById('themeToggleText');

    // =========================================================================
    // STATE PERSISTENCE (LOCAL STORAGE)
    // =========================================================================
    function loadState() {
        try {
            const savedState = localStorage.getItem('netzeroiq_state');
            if (savedState) {
                const parsed = JSON.parse(savedState);
                if (parsed.inputs) state.inputs = { ...CarbonCalc.defaultInputs, ...parsed.inputs };
                if (parsed.pledgedActions) state.pledgedActions = parsed.pledgedActions;
                if (parsed.reductionGoalPct !== undefined) state.reductionGoalPct = parsed.reductionGoalPct;
                if (parsed.initialSetupFootprint !== undefined) state.initialSetupFootprint = parsed.initialSetupFootprint;
                if (parsed.quizScore !== undefined) state.quiz.score = parsed.quizScore;
                if (parsed.offsetTrees !== undefined) state.offsetTrees = parsed.offsetTrees;
            }

            // Sync user preference theme
            const savedTheme = localStorage.getItem('netzeroiq_theme');
            if (savedTheme === 'dark') {
                document.body.classList.add('dark-theme');
                themeToggleText.textContent = 'Light Mode';
            } else {
                document.body.classList.remove('dark-theme');
                themeToggleText.textContent = 'Dark Mode';
            }
        } catch (e) {
            console.error('Error loading local state, resetting defaults.', e);
        }
    }

    function saveState() {
        try {
            const stateToSave = {
                inputs: state.inputs,
                pledgedActions: state.pledgedActions,
                reductionGoalPct: state.reductionGoalPct,
                initialSetupFootprint: state.initialSetupFootprint,
                quizScore: state.quiz.score,
                offsetTrees: state.offsetTrees
            };
            localStorage.setItem('netzeroiq_state', JSON.stringify(stateToSave));
        } catch (e) {
            console.error('Error persisting state to localStorage.', e);
        }
    }

    // =========================================================================
    // UI NAVIGATION CONTROLLER
    // =========================================================================
    function switchView(targetViewId) {
        // Toggle active classes on view containers
        Object.keys(views).forEach(key => {
            if (key === targetViewId) {
                views[key].classList.add('active');
            } else {
                views[key].classList.remove('active');
            }
        });

        // Sync sidebar menu highlights
        navItems.forEach(item => {
            if (item.getAttribute('data-target') === targetViewId) {
                item.classList.add('active');
                item.setAttribute('aria-current', 'page');
            } else {
                item.classList.remove('active');
                item.removeAttribute('aria-current');
            }
        });

        // Scroll to top of content wrapper
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Close sidebar if on mobile screen size
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('active');
        }
    }

    // Bind Navigation Click Handlers
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            switchView(target);
        });
    });

    // Mobile Hamburger Toggle
    menuToggleBtn.addEventListener('click', () => {
        sidebar.classList.add('active');
    });

    mobileCloseBtn.addEventListener('click', () => {
        sidebar.classList.remove('active');
    });

    // Close mobile menu if clicked outside sidebar
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && 
            sidebar.classList.contains('active') && 
            !sidebar.contains(e.target) && 
            !menuToggleBtn.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    });

    // Theme Toggle Handler
    themeToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('dark-theme');
        if (isDark) {
            localStorage.setItem('netzeroiq_theme', 'dark');
            themeToggleText.textContent = 'Light Mode';
            showToast('Switched to Dark Mode', 'success');
        } else {
            localStorage.setItem('netzeroiq_theme', 'light');
            themeToggleText.textContent = 'Dark Mode';
            showToast('Switched to Light Mode', 'success');
        }
        // Force charts re-render in case of theme variable updates
        updateAnalytics();
    });

    // Quick Action button redirects
    document.getElementById('btnQuickCalc').addEventListener('click', () => switchView('calculator'));
    document.getElementById('btnManagePledges').addEventListener('click', () => switchView('actions'));

    // =========================================================================
    // FOOTPRINT CALCULATIONS & STATE UPDATE
    // =========================================================================
    function runCalculations() {
        const results = CarbonCalc.calculateFullFootprint(state.inputs);
        state.calculations = results;

        // Set initial baseline footprint if not tracked
        if (state.initialSetupFootprint === null && results.total > 0) {
            state.initialSetupFootprint = results.total;
            saveState();
        }
    }

    function updateAnalytics() {
        runCalculations();

        const baseTotal = state.calculations.total;
        
        // Calculate total savings from active pledges
        let pledgeSavingsTotal = 0;
        state.pledgedActions.forEach(actionId => {
            pledgeSavingsTotal += EcoActions.getActionSavings(actionId, state.calculations.breakdown, state.inputs);
        });
        
        // Ensure savings does not exceed base emissions (cannot go below 0 emissions)
        const adjustedSavings = Math.min(baseTotal, pledgeSavingsTotal);
        const currentFootprint = Math.max(0, baseTotal - adjustedSavings);

        // Update KPIs
        document.getElementById('kpiFootprint').textContent = currentFootprint.toFixed(1);
        document.getElementById('kpiPledges').textContent = state.pledgedActions.length.toString();
        document.getElementById('kpiReductionPotential').textContent = `Pledges save ${adjustedSavings.toFixed(1)} t/yr`;

        // Update Footprint Trend comparison relative to initial setup baseline
        const trendEl = document.getElementById('kpiTrend');
        const trendValEl = document.getElementById('kpiTrendVal');
        
        if (state.initialSetupFootprint && state.initialSetupFootprint > 0) {
            const difference = state.initialSetupFootprint - currentFootprint;
            const pct = Math.round((difference / state.initialSetupFootprint) * 100);
            
            if (difference > 0) {
                trendEl.className = 'kpi-trend trend-up';
                trendValEl.textContent = `-${pct}%`;
                trendEl.childNodes[2].textContent = ' vs. initial setup';
            } else if (difference < 0) {
                trendEl.className = 'kpi-trend trend-down';
                trendValEl.textContent = `+${Math.abs(pct)}%`;
                trendEl.childNodes[2].textContent = ' vs. initial setup';
            } else {
                trendEl.className = 'kpi-trend';
                trendValEl.textContent = '0%';
                trendEl.childNodes[2].textContent = ' change';
            }
        } else {
            trendEl.className = 'kpi-trend';
            trendValEl.textContent = '0%';
            trendEl.childNodes[2].textContent = ' vs. initial';
        }

        // Render custom donut chart
        ChartEngine.renderDonutChart('donutChartSvg', 'chartLegend', state.calculations.breakdown, currentFootprint);

        // Render benchmark comparison bars
        ChartEngine.renderBenchmarkBars('benchmarkBars', currentFootprint);

        // Render Goal Calculations
        const goalPct = state.reductionGoalPct;
        document.getElementById('lblGoalPct').textContent = `${goalPct}%`;
        
        // Calculate goal target values based on baseline emissions (initial state before pledges)
        const goalTotal = baseTotal * (1 - (goalPct / 100));
        const requiredSavings = baseTotal * (goalPct / 100);

        document.getElementById('valGoalFootprint').textContent = `${goalTotal.toFixed(1)} t`;
        document.getElementById('valRequiredSavings').textContent = `${requiredSavings.toFixed(1)} t / yr`;

        // Render active pledges lists on dashboard
        renderActivePledgesList();

        // --- TREE OFFSET SIMULATOR UPDATES ---
        const offsetTonne = state.offsetTrees / 50.0;
        const netFootprint = Math.max(0, currentFootprint - offsetTonne);

        const valRemainingFootprintEl = document.getElementById('valRemainingFootprint');
        if (valRemainingFootprintEl) {
            valRemainingFootprintEl.textContent = `${currentFootprint.toFixed(1)} t`;
        }
        const valNetFootprintEl = document.getElementById('valNetFootprint');
        if (valNetFootprintEl) {
            valNetFootprintEl.textContent = `${netFootprint.toFixed(2)} t`;
        }
        const lblTreesPlantedEl = document.getElementById('lblTreesPlanted');
        if (lblTreesPlantedEl) {
            lblTreesPlantedEl.textContent = `${state.offsetTrees} Trees`;
        }

        const forestDisplay = document.getElementById('treeForestDisplay');
        if (forestDisplay) {
            const treeCount = Math.floor(state.offsetTrees / 5);
            let html = '';
            for (let i = 0; i < treeCount; i++) {
                html += (i % 2 === 0) ? '🌲' : '🌳';
            }
            forestDisplay.innerHTML = html;
        }

        // --- LINKEDIN SHARE GENERATOR UPDATES ---
        const sharePreviewEl = document.getElementById('shareTextPreview');
        if (sharePreviewEl) {
            sharePreviewEl.textContent = 
`🌍 My Net-Zero Journey with NetZeroIQ! 

I just calculated my carbon footprint and here is my sustainability progress:
• Baseline Carbon Footprint: ${baseTotal.toFixed(1)} t CO₂e/year
• Pledged Reductions: ${adjustedSavings.toFixed(1)} t CO₂e/year
• Virtual Trees Planted: ${state.offsetTrees} 🌲 (offsetting ${offsetTonne.toFixed(1)} t CO₂e/year)
• My Current Net Footprint: ${netFootprint.toFixed(2)} t CO₂e/year

Every tree planted and action taken counts towards a cooler planet. Calculate your carbon footprint and join the challenge! 🚀
#NetZeroIQ #Sustainability #CarbonFootprint #ActOnClimate`;
        }

        // --- ECO-CERTIFICATE BUTTON STATUS ---
        const downloadCertBtn = document.getElementById('btnDownloadCert');
        if (downloadCertBtn) {
            if (baseTotal > 0) {
                downloadCertBtn.removeAttribute('disabled');
            } else {
                downloadCertBtn.setAttribute('disabled', 'true');
            }
        }
    }

    // Goal Range Slider handler
    const goalSlider = document.getElementById('sliderReductionGoal');
    goalSlider.value = state.reductionGoalPct;
    goalSlider.addEventListener('input', (e) => {
        state.reductionGoalPct = parseInt(e.target.value) || 0;
        updateAnalytics();
        saveState();
    });

    // Tree Offset Simulator Slider handler
    const offsetSlider = document.getElementById('sliderOffsetTrees');
    if (offsetSlider) {
        offsetSlider.addEventListener('input', (e) => {
            state.offsetTrees = parseInt(e.target.value) || 0;
            updateAnalytics();
            saveState();
        });
    }

    // LinkedIn Share: Copy Text
    const btnCopyShareText = document.getElementById('btnCopyShareText');
    if (btnCopyShareText) {
        btnCopyShareText.addEventListener('click', () => {
            const previewEl = document.getElementById('shareTextPreview');
            if (previewEl) {
                navigator.clipboard.writeText(previewEl.textContent)
                    .then(() => {
                        showToast("Share text copied to clipboard!", "success");
                    })
                    .catch(err => {
                        console.error("Failed to copy text: ", err);
                        showToast("Failed to copy text to clipboard.", "danger");
                    });
            }
        });
    }

    // LinkedIn Share: Share offsite Redirect
    const btnShareLinkedIn = document.getElementById('btnShareLinkedIn');
    if (btnShareLinkedIn) {
        btnShareLinkedIn.addEventListener('click', () => {
            const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://net-zero-iq.vercel.app/')}`;
            window.open(shareUrl, '_blank', 'width=600,height=600');
        });
    }

    // HTML5 Canvas Certificate Generator
    function downloadCertificate() {
        const canvas = document.getElementById('certCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const width = canvas.width;
        const height = canvas.height;

        // 1. Background Fill: Clean, elegant off-white to soft mint gradient
        const bgGrad = ctx.createLinearGradient(0, 0, width, height);
        bgGrad.addColorStop(0, '#f8fafc');
        bgGrad.addColorStop(1, '#ecfdf5');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // 2. Outer Border (Deep Forest Green)
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 10;
        ctx.strokeRect(20, 20, width - 40, height - 40);

        // 3. Inner Border (Accent Emerald)
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.strokeRect(32, 32, width - 64, height - 64);

        // 4. Corner Ornaments (Classic geometric decoration)
        ctx.fillStyle = '#059669';
        // Top-Left Corner
        ctx.beginPath();
        ctx.moveTo(20, 20);
        ctx.lineTo(60, 20);
        ctx.lineTo(20, 60);
        ctx.closePath();
        ctx.fill();

        // Top-Right Corner
        ctx.beginPath();
        ctx.moveTo(width - 20, 20);
        ctx.lineTo(width - 60, 20);
        ctx.lineTo(width - 20, 60);
        ctx.closePath();
        ctx.fill();

        // Bottom-Left Corner
        ctx.beginPath();
        ctx.moveTo(20, height - 20);
        ctx.lineTo(60, height - 20);
        ctx.lineTo(20, height - 60);
        ctx.closePath();
        ctx.fill();

        // Bottom-Right Corner
        ctx.beginPath();
        ctx.moveTo(width - 20, height - 20);
        ctx.lineTo(width - 60, height - 20);
        ctx.lineTo(width - 20, height - 60);
        ctx.closePath();
        ctx.fill();

        // 5. Header Title
        ctx.font = 'bold 12px "DM Sans", sans-serif';
        ctx.fillStyle = '#047857';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NETZEROIQ CARBON AWARENESS PLATFORM', width / 2, 70);

        ctx.font = 'italic 16px "DM Sans", sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText('Certificate of Eco-Commitment', width / 2, 105);

        // 6. Presentation text
        ctx.font = 'normal 14px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('This certificate is proudly awarded to', width / 2, 145);

        // 7. Recipient Name & Badge Title
        const badge = EcoQuiz.getBadge(state.quiz.score);
        ctx.font = 'bold 32px "DM Sans", sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('Eco Explorer', width / 2, 185);

        ctx.font = 'bold 18px "DM Sans", sans-serif';
        ctx.fillStyle = '#059669';
        ctx.fillText(`Rank: ${badge.title} ${badge.icon}`, width / 2, 220);

        // 8. Description
        ctx.font = 'normal 14px "DM Sans", sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText('for exceptional commitment to neutralizing carbon emissions and raising environmental awareness.', width / 2, 260);

        // 9. Key Accomplishments Card (Drawn inside a rounded rectangle)
        const cardX = 100;
        const cardY = 290;
        const cardW = 600;
        const cardH = 150;
        const radius = 12;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.05)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;

        ctx.beginPath();
        ctx.moveTo(cardX + radius, cardY);
        ctx.lineTo(cardX + cardW - radius, cardY);
        ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + radius);
        ctx.lineTo(cardX + cardW, cardY + cardH - radius);
        ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - radius, cardY + cardH);
        ctx.lineTo(cardX + radius, cardY + cardH);
        ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius);
        ctx.lineTo(cardX, cardY + radius);
        ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY);
        ctx.closePath();
        ctx.fill();

        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Calculate actual metrics
        const baseTotal = state.calculations.total;
        let pledgeSavingsTotal = 0;
        state.pledgedActions.forEach(actionId => {
            pledgeSavingsTotal += EcoActions.getActionSavings(actionId, state.calculations.breakdown, state.inputs);
        });
        const adjustedSavings = Math.min(baseTotal, pledgeSavingsTotal);
        const currentFootprint = Math.max(0, baseTotal - adjustedSavings);
        const offsetTonne = state.offsetTrees / 50.0;
        const netFootprint = Math.max(0, currentFootprint - offsetTonne);

        const colW = cardW / 4;
        const colY = cardY + 50;

        ctx.textAlign = 'center';
        
        // Col 1: Baseline
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ef4444';
        ctx.fillText(`${baseTotal.toFixed(1)} t`, cardX + colW * 0.5, colY);
        ctx.font = 'bold 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('BASELINE EMISSIONS', cardX + colW * 0.5, colY + 30);
        ctx.font = 'normal 10px "DM Sans", sans-serif';
        ctx.fillText('(CO₂e / year)', cardX + colW * 0.5, colY + 45);

        // Col 2: Pledges Saved
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#10b981';
        ctx.fillText(`${adjustedSavings.toFixed(1)} t`, cardX + colW * 1.5, colY);
        ctx.font = 'bold 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('PLEDGED SAVINGS', cardX + colW * 1.5, colY + 30);
        ctx.font = 'normal 10px "DM Sans", sans-serif';
        ctx.fillText('(CO₂e / year)', cardX + colW * 1.5, colY + 45);

        // Col 3: Trees Offset
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#059669';
        ctx.fillText(`${state.offsetTrees}`, cardX + colW * 2.5, colY);
        ctx.font = 'bold 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('VIRTUAL TREES', cardX + colW * 2.5, colY + 30);
        ctx.font = 'normal 10px "DM Sans", sans-serif';
        ctx.fillText(`(Offset: ${offsetTonne.toFixed(1)} t)`, cardX + colW * 2.5, colY + 45);

        // Col 4: Net Footprint
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`${netFootprint.toFixed(2)} t`, cardX + colW * 3.5, colY);
        ctx.font = 'bold 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('NET FOOTPRINT', cardX + colW * 3.5, colY + 30);
        ctx.font = 'normal 10px "DM Sans", sans-serif';
        ctx.fillText('(CO₂e / year)', cardX + colW * 3.5, colY + 45);

        // 10. Date and Signatures
        const todayStr = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        ctx.textAlign = 'left';
        ctx.font = 'normal 12px "DM Sans", sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(`Date: ${todayStr}`, 100, 500);

        // Seal / Badge
        const sealX = width / 2;
        const sealY = 500;
        ctx.beginPath();
        ctx.arc(sealX, sealY, 32, 0, 2 * Math.PI);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sealX, sealY, 28, 0, 2 * Math.PI);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px "DM Sans", sans-serif';
        ctx.fillStyle = '#78350f';
        ctx.fillText('★', sealX, sealY);

        // Signature
        ctx.textAlign = 'right';
        ctx.font = 'italic 16px "Georgia", serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('NetZeroIQ Engine', width - 100, 490);
        
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width - 250, 500);
        ctx.lineTo(width - 100, 500);
        ctx.stroke();

        ctx.font = 'normal 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('Authorized Verification Seal', width - 100, 515);

        // 11. Trigger Download
        try {
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = 'netzeroiq-certificate.png';
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast("Certificate downloaded successfully!", "success");
        } catch (err) {
            console.error("Failed to export certificate canvas to PNG: ", err);
            showToast("Failed to download certificate.", "danger");
        }
    }

    const btnDownloadCert = document.getElementById('btnDownloadCert');
    if (btnDownloadCert) {
        btnDownloadCert.addEventListener('click', downloadCertificate);
    }

    // =========================================================================
    // DYNAMIC WIZARD CONTROLLER
    // =========================================================================
    const wizardTabs = document.querySelectorAll('.wizard-tab');
    const wizardPanels = document.querySelectorAll('.wizard-panel');
    const btnPrevTab = document.getElementById('btnPrevTab');
    const btnNextTab = document.getElementById('btnNextTab');
    const btnSubmitCalc = document.getElementById('btnSubmitCalc');

    function switchWizardTab(stepIndex) {
        activeStep = stepIndex;

        // Update Tabs status
        wizardTabs.forEach((tab, idx) => {
            if (idx === stepIndex) {
                tab.classList.add('active');
                tab.setAttribute('aria-selected', 'true');
            } else {
                tab.classList.remove('active');
                tab.setAttribute('aria-selected', 'false');
            }
        });

        // Update panels visibility
        wizardPanels.forEach((panel, idx) => {
            if (idx === stepIndex) {
                panel.classList.add('active');
            } else {
                panel.classList.remove('active');
            }
        });

        // Toggle buttons visibility based on wizard state
        if (activeStep === 0) {
            btnPrevTab.setAttribute('disabled', 'true');
        } else {
            btnPrevTab.removeAttribute('disabled');
        }

        if (activeStep === wizardTabs.length - 1) {
            btnNextTab.style.display = 'none';
            btnSubmitCalc.style.display = 'inline-flex';
        } else {
            btnNextTab.style.display = 'inline-flex';
            btnSubmitCalc.style.display = 'none';
        }
    }

    // Bind Wizard Tab Clicks (Allow navigating by tabs)
    wizardTabs.forEach((tab, idx) => {
        tab.addEventListener('click', () => {
            switchWizardTab(idx);
        });
    });

    // Prev / Next button listeners
    btnPrevTab.addEventListener('click', () => {
        if (activeStep > 0) switchWizardTab(activeStep - 1);
    });

    btnNextTab.addEventListener('click', () => {
        if (activeStep < wizardTabs.length - 1) switchWizardTab(activeStep + 1);
    });

    // Bind Form Inputs to Calculator Running Total Live Update
    const calcInputs = document.querySelectorAll('#calcForm input, #calcForm select');
    calcInputs.forEach(input => {
        input.addEventListener('change', syncFormInputsToState);
        input.addEventListener('input', syncFormInputsToState);
    });

    function syncFormInputsToState() {
        // Collect current values from forms
        const electricity = parseFloat(document.getElementById('inpEnergyElectricity').value);
        const gas = parseFloat(document.getElementById('inpEnergyGas').value);
        const size = parseInt(document.getElementById('inpHouseholdSize').value);
        const renewable = document.querySelector('input[name="renewableEnergy"]:checked').value;

        const carType = document.getElementById('inpCarType').value;
        const carMileage = parseFloat(document.getElementById('inpCarMileage').value);
        const transit = parseFloat(document.getElementById('inpPublicTransit').value);
        const flightS = parseInt(document.getElementById('inpFlightsShort').value);
        const flightL = parseInt(document.getElementById('inpFlightsLong').value);

        const diet = document.querySelector('input[name="dietProfile"]:checked').value;
        const local = document.getElementById('inpFoodLocal').value;
        const wasteFood = document.getElementById('inpFoodWaste').value;

        const wasteVol = document.querySelector('input[name="wasteVolume"]:checked').value;

        // Recycled Checkboxes
        const recycled = [];
        if (document.getElementById('chkRecyclePaper').checked) recycled.push('paper');
        if (document.getElementById('chkRecyclePlastic').checked) recycled.push('plastic');
        if (document.getElementById('chkRecycleGlass').checked) recycled.push('glass');
        if (document.getElementById('chkRecycleMetal').checked) recycled.push('metal');
        if (document.getElementById('chkRecycleOrganics').checked) recycled.push('organics');

        // Dynamic form display adjustments
        const groupMileage = document.getElementById('groupCarMileage');
        if (carType === 'none') {
            groupMileage.style.display = 'none';
        } else {
            groupMileage.style.display = 'flex';
        }

        // Apply to local state inputs
        state.inputs = {
            electricityBill: electricity,
            gasBill: gas,
            householdSize: size,
            renewableEnergy: renewable,
            carType,
            carMileage,
            publicTransit: transit,
            flightsShort: flightS,
            flightsLong: flightL,
            dietProfile: diet,
            foodLocal: local,
            foodWaste: wasteFood,
            wasteVolume: wasteVol,
            recycledMaterials: recycled
        };

        // Update running total pill inside calculator view
        const liveCalc = CarbonCalc.calculateFullFootprint(state.inputs);
        document.getElementById('calcRunningTotal').textContent = liveCalc.total.toFixed(2);
    }

    // Initialize inputs state values into Form fields
    function syncStateToFormFields() {
        document.getElementById('inpEnergyElectricity').value = state.inputs.electricityBill;
        document.getElementById('inpEnergyGas').value = state.inputs.gasBill;
        document.getElementById('inpHouseholdSize').value = state.inputs.householdSize;

        // Radios renewable
        const renewRadio = document.querySelector(`input[name="renewableEnergy"][value="${state.inputs.renewableEnergy}"]`);
        if (renewRadio) renewRadio.checked = true;

        document.getElementById('inpCarType').value = state.inputs.carType;
        document.getElementById('inpCarMileage').value = state.inputs.carMileage;
        document.getElementById('inpPublicTransit').value = state.inputs.publicTransit;
        document.getElementById('inpFlightsShort').value = state.inputs.flightsShort;
        document.getElementById('inpFlightsLong').value = state.inputs.flightsLong;

        if (state.inputs.carType === 'none') {
            document.getElementById('groupCarMileage').style.display = 'none';
        } else {
            document.getElementById('groupCarMileage').style.display = 'flex';
        }

        // Diet radio
        const dietRadio = document.querySelector(`input[name="dietProfile"][value="${state.inputs.dietProfile}"]`);
        if (dietRadio) dietRadio.checked = true;

        document.getElementById('inpFoodLocal').value = state.inputs.foodLocal;
        document.getElementById('inpFoodWaste').value = state.inputs.foodWaste;

        // Waste radio
        const wasteRadio = document.querySelector(`input[name="wasteVolume"][value="${state.inputs.wasteVolume}"]`);
        if (wasteRadio) wasteRadio.checked = true;

        // Recycle checkboxes
        document.getElementById('chkRecyclePaper').checked = state.inputs.recycledMaterials.includes('paper');
        document.getElementById('chkRecyclePlastic').checked = state.inputs.recycledMaterials.includes('plastic');
        document.getElementById('chkRecycleGlass').checked = state.inputs.recycledMaterials.includes('glass');
        document.getElementById('chkRecycleMetal').checked = state.inputs.recycledMaterials.includes('metal');
        document.getElementById('chkRecycleOrganics').checked = state.inputs.recycledMaterials.includes('organics');

        // Initial running total calc
        const liveCalc = CarbonCalc.calculateFullFootprint(state.inputs);
        document.getElementById('calcRunningTotal').textContent = liveCalc.total.toFixed(2);
    }

    // Submit Action for Calculator
    document.getElementById('calcForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Final Sync and calculation
        syncFormInputsToState();
        saveState();
        updateAnalytics();

        showToast("Carbon calculations updated successfully!", "success");
        
        // Redirect back to Overview Dashboard
        switchView('dashboard');
        
        // Reset wizard back to first tab
        switchWizardTab(0);
    });

    // =========================================================================
    // ECO-ACTION PLANNER INTERFACE
    // =========================================================================
    const filterBtns = document.querySelectorAll('.filter-btn');
    const actionsGrid = document.getElementById('actionsGrid');

    function renderActionsPlanner(category = 'all') {
        if (!actionsGrid) return;
        actionsGrid.innerHTML = '';

        let activePledgesSavings = 0;

        const filtered = category === 'all' 
            ? EcoActions.ACTIONS 
            : EcoActions.ACTIONS.filter(act => act.category === category);

        filtered.forEach(action => {
            const isPledged = state.pledgedActions.includes(action.id);
            const savings = EcoActions.getActionSavings(action.id, state.calculations.breakdown, state.inputs);
            
            if (isPledged) {
                activePledgesSavings += savings;
            }

            const card = document.createElement('div');
            card.className = `action-card ${isPledged ? 'pledged' : ''}`;
            card.setAttribute('data-id', action.id);
            card.innerHTML = `
                <div class="action-card-header">
                    <span class="action-badge badge-${action.category}">${action.category}</span>
                    <span class="action-impact-tag">${savings > 0 ? `-${savings.toFixed(2)}` : '0.00'} t CO₂e</span>
                </div>
                <h3 class="action-name">${action.name}</h3>
                <p class="action-desc">${action.desc}</p>
                <div class="action-card-footer">
                    <button class="btn ${isPledged ? 'btn-secondary pledged-state' : 'btn-primary'} action-pledge-btn" aria-pressed="${isPledged}">
                        ${isPledged ? 'Pledge Active (Click to Cancel)' : 'Commit to Pledge'}
                    </button>
                </div>
            `;

            // Bind pledge action triggers
            const pledgeBtn = card.querySelector('.action-pledge-btn');
            pledgeBtn.addEventListener('click', () => toggleActionPledge(action.id, savings));

            actionsGrid.appendChild(card);
        });

        // Sync cumulative simulator savings total
        document.getElementById('simulatedPledgeSavings').textContent = activePledgesSavings.toFixed(1);
    }

    function toggleActionPledge(actionId, savings) {
        const idx = state.pledgedActions.indexOf(actionId);
        
        if (idx > -1) {
            // Remove pledge
            state.pledgedActions.splice(idx, 1);
            showToast("Pledge cancelled.", "error");
        } else {
            // Add pledge
            state.pledgedActions.push(actionId);
            showToast(`Pledged committed! Saved ${savings.toFixed(2)} t CO₂e.`, "success");
        }

        saveState();
        updateAnalytics();
        renderActionsPlanner(document.querySelector('.filter-btn.active').getAttribute('data-category'));
    }

    // Category Filter Button bindings
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const category = btn.getAttribute('data-category');
            renderActionsPlanner(category);
        });
    });

    // Populate active pledges list on overview panel
    function renderActivePledgesList() {
        const listEl = document.getElementById('activePledgesList');
        if (!listEl) return;

        listEl.innerHTML = '';

        if (state.pledgedActions.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <p>No active pledges. Go to the Eco-Action Planner to start making commitments!</p>
                </div>
            `;
            return;
        }

        state.pledgedActions.forEach(actionId => {
            const action = EcoActions.ACTIONS.find(a => a.id === actionId);
            if (!action) return;

            const savings = EcoActions.getActionSavings(actionId, state.calculations.breakdown, state.inputs);

            const pledgeRow = document.createElement('div');
            pledgeRow.className = 'active-pledge-card';
            pledgeRow.innerHTML = `
                <div class="pledge-card-info">
                    <span class="pledge-card-name">${action.name}</span>
                    <span class="pledge-card-savings">Estimated savings: -${savings.toFixed(2)} tonnes CO₂e/yr</span>
                </div>
                <button class="btn btn-secondary btn-danger-hover" aria-label="Cancel pledge ${action.name}">&times;</button>
            `;

            // Close/cancel button trigger
            pledgeRow.querySelector('button').addEventListener('click', () => {
                toggleActionPledge(actionId, savings);
            });

            listEl.appendChild(pledgeRow);
        });
    }

    // =========================================================================
    // ECO-TRIVIA GAME LOOP INTERACTION
    // =========================================================================
    const quizStartPanel = document.getElementById('quizStartPanel');
    const quizActivePanel = document.getElementById('quizActivePanel');
    const quizEndPanel = document.getElementById('quizEndPanel');
    const btnStartQuiz = document.getElementById('btnStartQuiz');
    const btnRestartQuiz = document.getElementById('btnRestartQuiz');
    const btnQuizToDashboard = document.getElementById('btnQuizToDashboard');
    const btnNextQuestion = document.getElementById('btnNextQuestion');
    
    const quizQuestionText = document.getElementById('quizQuestionText');
    const quizOptionsList = document.getElementById('quizOptionsList');
    const quizFeedbackBox = document.getElementById('quizFeedbackBox');
    const feedbackIcon = document.getElementById('feedbackIcon');
    const feedbackTitle = document.getElementById('feedbackTitle');
    const feedbackExplanation = document.getElementById('feedbackExplanation');

    function startQuiz() {
        state.quiz.active = true;
        state.quiz.currentQuestion = 0;
        state.quiz.score = 0;
        state.quiz.answered = false;

        quizStartPanel.classList.remove('active');
        quizEndPanel.classList.remove('active');
        quizActivePanel.classList.add('active');

        loadQuizQuestion();
    }

    function loadQuizQuestion() {
        state.quiz.answered = false;
        quizFeedbackBox.style.display = 'none';

        const q = EcoQuiz.QUESTIONS[state.quiz.currentQuestion];
        
        // Progress bars & numbers
        document.getElementById('quizCurrentNum').textContent = (state.quiz.currentQuestion + 1).toString();
        document.getElementById('quizTotalNum').textContent = EcoQuiz.QUESTIONS.length.toString();
        document.getElementById('quizCurrentScore').textContent = state.quiz.score.toString();
        
        const pct = ((state.quiz.currentQuestion + 1) / EcoQuiz.QUESTIONS.length) * 100;
        document.getElementById('quizProgressFill').style.width = `${pct}%`;

        // Question text
        quizQuestionText.textContent = q.question;

        // Render choices buttons
        quizOptionsList.innerHTML = '';
        q.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'quiz-option-btn';
            btn.textContent = opt;
            btn.addEventListener('click', () => checkQuizAnswer(idx, btn));
            quizOptionsList.appendChild(btn);
        });
    }

    function checkQuizAnswer(selectedIndex, clickedButton) {
        if (state.quiz.answered) return; // Prevent multiple clicks
        state.quiz.answered = true;

        const q = EcoQuiz.QUESTIONS[state.quiz.currentQuestion];
        const buttons = quizOptionsList.querySelectorAll('.quiz-option-btn');

        // Disable options
        buttons.forEach(btn => btn.setAttribute('disabled', 'true'));

        if (selectedIndex === q.correctIndex) {
            // Correct Answer!
            state.quiz.score += 10;
            clickedButton.classList.add('correct');
            feedbackIcon.textContent = '✔';
            feedbackIcon.style.backgroundColor = 'var(--success-color)';
            feedbackTitle.textContent = 'Correct!';
            feedbackTitle.style.color = 'var(--success-text)';
        } else {
            // Incorrect
            clickedButton.classList.add('incorrect');
            buttons[q.correctIndex].classList.add('correct'); // Show correct choice
            feedbackIcon.textContent = '✘';
            feedbackIcon.style.backgroundColor = 'var(--danger-color)';
            feedbackTitle.textContent = 'Incorrect';
            feedbackTitle.style.color = 'var(--danger-text)';
        }

        // Show feedback explanation
        feedbackExplanation.textContent = q.explanation;
        quizFeedbackBox.style.display = 'block';

        // Scroll feedback box into view on smaller displays
        quizFeedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    btnNextQuestion.addEventListener('click', () => {
        state.quiz.currentQuestion++;
        if (state.quiz.currentQuestion < EcoQuiz.QUESTIONS.length) {
            loadQuizQuestion();
        } else {
            finishQuiz();
        }
    });

    function finishQuiz() {
        quizActivePanel.classList.remove('active');
        quizEndPanel.classList.add('active');

        // Sync points KPI
        document.getElementById('kpiQuizScore').textContent = state.quiz.score.toString();

        // Calculate earned badge rank
        const badge = EcoQuiz.getBadge(state.quiz.score);
        state.quiz.badge = badge.title;

        // Update score texts
        document.getElementById('quizFinalScore').textContent = state.quiz.score.toString();
        document.getElementById('quizBadgeAwardText').textContent = `You have earned the title of ${badge.title}!`;
        
        const badgeDisplay = document.getElementById('quizBadgeDisplay');
        badgeDisplay.textContent = `${badge.icon} ${badge.title}`;
        
        // Sync global top navbar pill badge & sidebar text
        document.getElementById('kpiBadgeName').textContent = `Badge: ${badge.title}`;
        
        const globalPill = document.getElementById('globalBadgePill');
        globalPill.querySelector('.badge-icon').textContent = badge.icon;
        globalPill.querySelector('.badge-title').textContent = badge.title;

        const sidebarRole = sidebar.querySelector('.profile-role');
        sidebarRole.textContent = `${badge.title}`;

        saveState();
        updateAnalytics();
    }

    btnStartQuiz.addEventListener('click', startQuiz);
    btnRestartQuiz.addEventListener('click', startQuiz);
    btnQuizToDashboard.addEventListener('click', () => switchView('dashboard'));

    // =========================================================================
    // DEVELOPER VERIFICATION TEST EXECUTOR
    // =========================================================================
    const btnRunTests = document.getElementById('btnRunTests');
    
    btnRunTests.addEventListener('click', () => {
        DeveloperTests.runTests('testConsole', 'testSummaryPill');
    });

    // =========================================================================
    // TOAST NOTIFICATIONS HELPER
    // =========================================================================
    function showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? '🌱' : '⚠️';
        toast.innerHTML = `
            <span>${icon}</span>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        // Auto remove toast from DOM after transition finishes
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    // =========================================================================
    // INITIALIZATION BLOCK
    // =========================================================================
    function init() {
        loadState();
        syncStateToFormFields();
        
        // Sync offset trees slider value
        const offsetSlider = document.getElementById('sliderOffsetTrees');
        if (offsetSlider) {
            offsetSlider.value = state.offsetTrees;
        }

        updateAnalytics();
        renderActionsPlanner('all');

        // Setup badge UI on load from storage
        const badge = EcoQuiz.getBadge(state.quiz.score);
        document.getElementById('kpiQuizScore').textContent = state.quiz.score.toString();
        document.getElementById('kpiBadgeName').textContent = `Badge: ${badge.title}`;
        
        const globalPill = document.getElementById('globalBadgePill');
        globalPill.querySelector('.badge-icon').textContent = badge.icon;
        globalPill.querySelector('.badge-title').textContent = badge.title;
        
        sidebar.querySelector('.profile-role').textContent = badge.title;
    }

    init();
});

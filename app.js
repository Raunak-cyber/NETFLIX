// app.js - Carbon track main application controller

// Global State
let userState = {
    // Current calculator inputs
    carDistance: 100,
    bikeDistance: 20,
    flightsCount: 2,
    publicTransport: 30,
    electricityUsage: 300,
    cleanEnergy: false,
    dietType: 'vegetarian',
    recyclingHabit: 'some',
    plasticUsage: 'high',

    // Calculated metrics
    monthlyEmissions: 320,
    annualEmissions: 3840,
    carbonScore: 84,
    sustainabilityGrade: 'B',

    // Gamification
    points: 25,
    rank: 'Novice Conservationist',
    activeChallenges: [],
    completedChallenges: [],
    unlockedBadges: [],

    // History logs
    history: []
};

// Coefficient factors (kg CO2 per unit)
const FACTORS = {
    carPerKm: 0.17,
    publicTransportPerKm: 0.05,
    flightPerUnit: 400, // Medium haul average
    electricityPerKwh: 0.38,
    renewableEnergyFactor: 0.15, // 85% reduction if solar/wind
    
    // Monthly static loads
    diet: {
        vegetarian: 80,
        mixed: 160,
        'heavy-meat': 280
    },
    recycling: {
        none: 50,
        some: 25,
        heavy: 10
    },
    plastic: {
        high: 40,
        medium: 20,
        none: 5
    }
};

// Charts instances
let pieChart = null;
let lineChart = null;

// DOM Content Loaded Handler
document.addEventListener('DOMContentLoaded', () => {
    // Load state from localStorage
    loadStateFromStorage();

    // Initialize UI Controls & Indicators
    initHeaderScroll();
    initMobileNav();
    initSliderListeners();
    initTabNavigation();
    initCalculatorAction();
    initAIAgreementListener();
    initOffsetPlanner();
    initCarousel();
    initScrollAnimations();

    // Render initial charts
    initCharts();

    // Initial calculations update
    calculateCarbonFootprint();

    // Initialize lucide icons
    lucide.createIcons();
});

// Load state from local storage
function loadStateFromStorage() {
    const savedState = localStorage.getItem('carbontrack_user_state');
    if (savedState) {
        try {
            const parsed = JSON.parse(savedState);
            userState = { ...userState, ...parsed };
        } catch (e) {
            console.error('Failed to parse saved state:', e);
        }
    }
    
    // Sync slider DOM elements with state
    syncSlidersWithState();
    
    // Sync badges & challenges with UI
    updateChallengesUI();
    updateBadgesUI();
    updateRankUI();
}

// Save state to local storage
function saveStateToStorage() {
    localStorage.setItem('carbontrack_user_state', JSON.stringify(userState));
}

// Sync UI elements (sliders/radios) with current state values
function syncSlidersWithState() {
    setValueAndDisplay('car-distance', 'car-val', userState.carDistance, ' km');
    setValueAndDisplay('bike-distance', 'bike-val', userState.bikeDistance, ' km');
    setValueAndDisplay('flights', 'flights-val', userState.flightsCount, ' flights');
    setValueAndDisplay('public-transport', 'public-val', userState.publicTransport, ' km');
    setValueAndDisplay('electricity-usage', 'elec-val', userState.electricityUsage, ' kWh');
    
    document.getElementById('clean-energy-source').checked = userState.cleanEnergy;
    
    // Diet radio
    const dietRadios = document.querySelectorAll('input[name="diet"]');
    dietRadios.forEach(radio => {
        const isChecked = radio.value === userState.dietType;
        radio.checked = isChecked;
        if (isChecked) {
            radio.closest('.radio-card').classList.add('active');
        } else {
            radio.closest('.radio-card').classList.remove('active');
        }
    });

    // Recycling radio
    const recyclingRadios = document.querySelectorAll('input[name="recycling"]');
    recyclingRadios.forEach(radio => {
        const isChecked = radio.value === userState.recyclingHabit;
        radio.checked = isChecked;
        if (isChecked) {
            radio.closest('.btn-check').classList.add('active');
        } else {
            radio.closest('.btn-check').classList.remove('active');
        }
    });

    // Plastic radio
    const plasticRadios = document.querySelectorAll('input[name="plastic"]');
    plasticRadios.forEach(radio => {
        const isChecked = radio.value === userState.plasticUsage;
        radio.checked = isChecked;
        if (isChecked) {
            radio.closest('.btn-check').classList.add('active');
        } else {
            radio.closest('.btn-check').classList.remove('active');
        }
    });
}

function setValueAndDisplay(sliderId, valSpanId, value, suffix = '') {
    const slider = document.getElementById(sliderId);
    const display = document.getElementById(valSpanId);
    if (slider && display) {
        slider.value = value;
        display.textContent = value;
    }
}

// Header scroll color change
function initHeaderScroll() {
    const header = document.querySelector('.glass-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// Mobile Slide out Navigation
function initMobileNav() {
    const toggleBtn = document.querySelector('.mobile-toggle');
    const mobileMenu = document.querySelector('.mobile-menu');
    const links = document.querySelectorAll('.mobile-link');

    if (toggleBtn && mobileMenu) {
        toggleBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('open');
            toggleBtn.classList.toggle('active');
        });

        links.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('open');
                toggleBtn.classList.remove('active');
            });
        });
    }
}

// Tabs Navigation for Calculator
function initTabNavigation() {
    const tabBtns = document.querySelectorAll('.calc-tab-btn');
    const contents = document.querySelectorAll('.calc-tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            
            tabBtns.forEach(b => b.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(`tab-${tabName}`).classList.add('active');
        });
    });
}

// Slider & Selector Event Listeners
function initSliderListeners() {
    // Sliders
    const sliders = [
        { id: 'car-distance', span: 'car-val', key: 'carDistance', suffix: '' },
        { id: 'bike-distance', span: 'bike-val', key: 'bikeDistance', suffix: '' },
        { id: 'flights', span: 'flights-val', key: 'flightsCount', suffix: '' },
        { id: 'public-transport', span: 'public-val', key: 'publicTransport', suffix: '' },
        { id: 'electricity-usage', span: 'elec-val', key: 'electricityUsage', suffix: '' }
    ];

    sliders.forEach(s => {
        const el = document.getElementById(s.id);
        const span = document.getElementById(s.span);
        if (el && span) {
            el.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                span.textContent = val;
                userState[s.key] = val;
                
                // Recalculate and update charts immediately
                calculateCarbonFootprint();
            });
        }
    });

    // Checkbox
    const cleanEnergyBox = document.getElementById('clean-energy-source');
    if (cleanEnergyBox) {
        cleanEnergyBox.addEventListener('change', (e) => {
            userState.cleanEnergy = e.target.checked;
            calculateCarbonFootprint();
        });
    }

    // Diet Radio selectors
    const dietCards = document.querySelectorAll('.radio-card');
    dietCards.forEach(card => {
        card.addEventListener('click', () => {
            dietCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            const radio = card.querySelector('input[type="radio"]');
            if (radio) {
                radio.checked = true;
                userState.dietType = radio.value;
                calculateCarbonFootprint();
            }
        });
    });

    // Recycling and Plastic selectors
    const btnChecks = document.querySelectorAll('.btn-check');
    btnChecks.forEach(btn => {
        btn.addEventListener('click', () => {
            const groupName = btn.querySelector('input').name;
            const groupBtns = document.querySelectorAll(`input[name="${groupName}"]`);
            
            groupBtns.forEach(r => r.closest('.btn-check').classList.remove('active'));
            btn.classList.add('active');
            
            const radio = btn.querySelector('input[type="radio"]');
            if (radio) {
                radio.checked = true;
                if (groupName === 'recycling') {
                    userState.recyclingHabit = radio.value;
                } else if (groupName === 'plastic') {
                    userState.plasticUsage = radio.value;
                }
                calculateCarbonFootprint();
            }
        });
    });
}

// Footprint calculations
function calculateCarbonFootprint() {
    // 1. Travel Emissions
    const carWeeklyCo2 = userState.carDistance * FACTORS.carPerKm;
    const ptWeeklyCo2 = userState.publicTransport * FACTORS.publicTransportPerKm;
    const flightsAnnualCo2 = userState.flightsCount * FACTORS.flightPerUnit;

    const travelMonthlyCo2 = (carWeeklyCo2 * 4.33) + (ptWeeklyCo2 * 4.33) + (flightsAnnualCo2 / 12);
    
    // 2. Electricity
    const gridMultiplier = userState.cleanEnergy ? FACTORS.renewableEnergyFactor : 1.0;
    const electricityMonthlyCo2 = userState.electricityUsage * FACTORS.electricityPerKwh * gridMultiplier;

    // 3. Diet
    const foodMonthlyCo2 = FACTORS.diet[userState.dietType] || 160;

    // 4. Waste & Plastic
    const wasteMonthlyCo2 = FACTORS.recycling[userState.recyclingHabit] + FACTORS.plastic[userState.plasticUsage];

    // Grand Totals
    const monthlySum = travelMonthlyCo2 + electricityMonthlyCo2 + foodMonthlyCo2 + wasteMonthlyCo2;
    const annualSum = monthlySum * 12;

    userState.monthlyEmissions = Math.round(monthlySum);
    userState.annualEmissions = Math.round(annualSum);

    // Calculate Grade and Score
    // Benchmarks: Min possible ~150 kg/mo (Super Green), Max scaled ~1800 kg/mo (Heavy Emitter)
    const maxCo2 = 1800;
    const minCo2 = 150;
    
    let rawScore = 100 - ((monthlySum - minCo2) / (maxCo2 - minCo2)) * 100;
    rawScore = Math.max(1, Math.min(99, Math.round(rawScore))); // Keep range 1-99
    userState.carbonScore = rawScore;

    // Grades
    if (rawScore >= 85) {
        userState.sustainabilityGrade = 'Grade A';
    } else if (rawScore >= 70) {
        userState.sustainabilityGrade = 'Grade B';
    } else if (rawScore >= 55) {
        userState.sustainabilityGrade = 'Grade C';
    } else if (rawScore >= 40) {
        userState.sustainabilityGrade = 'Grade D';
    } else {
        userState.sustainabilityGrade = 'Grade F';
    }

    // Update UI Indicators
    updateResultUI(travelMonthlyCo2, electricityMonthlyCo2, foodMonthlyCo2, wasteMonthlyCo2);
}

// Update Result meters and dashboards
function updateResultUI(travel, elec, food, waste) {
    // Live text
    document.getElementById('calc-score-val').textContent = userState.carbonScore;
    document.getElementById('calc-grade-val').textContent = userState.sustainabilityGrade;
    document.getElementById('header-score-val').textContent = userState.carbonScore;

    document.getElementById('monthly-co2-val').textContent = userState.monthlyEmissions.toLocaleString();
    document.getElementById('annual-co2-val').textContent = userState.annualEmissions.toLocaleString();

    // Adjust Sustainability Score Badge color based on grade
    const badge = document.getElementById('header-score-badge');
    badge.className = 'score-badge glass-card';
    if (userState.carbonScore >= 85) badge.classList.add('border-green');
    else if (userState.carbonScore >= 55) badge.classList.add('border-orange');
    else badge.classList.add('border-red');

    // Circular meter path filling
    const meter = document.getElementById('meter-score-bar');
    if (meter) {
        // Circumference = 2 * PI * 45 = 282.74
        const circ = 282.74;
        const offset = circ - (userState.carbonScore / 100) * circ;
        meter.style.strokeDashoffset = offset;
        
        // Color transition
        if (userState.carbonScore >= 85) meter.style.stroke = '#22C55E';
        else if (userState.carbonScore >= 55) meter.style.stroke = '#F97316';
        else meter.style.stroke = '#EF4444';
    }

    // Dashboard values sync
    const dashAnnual = document.getElementById('dash-annual-val');
    if (dashAnnual) {
        const tons = (userState.annualEmissions / 1000).toFixed(1);
        dashAnnual.textContent = tons;
    }
    
    // User progress bar dashboard (benchmark logic relative to US average 16 tons max)
    const userBar = document.getElementById('bar-user-emissions');
    if (userBar) {
        const pct = Math.min(100, Math.max(10, (userState.annualEmissions / 16000) * 100));
        userBar.style.width = `${pct}%`;
        if (userState.annualEmissions <= 2000) {
            userBar.className = 'progress-bar green-bg';
        } else if (userState.annualEmissions <= 8000) {
            userBar.className = 'progress-bar orange-bg';
        } else {
            userBar.className = 'progress-bar red-bg';
        }
    }

    // Update Offset planner static fields
    document.getElementById('offset-annual-footprint').textContent = `${userState.annualEmissions.toLocaleString()} kg`;
    updateOffsetMath();

    // Update Chart data
    updatePieChart(travel, elec, food, waste);

    // AI Advisor Projected score check
    updateAdvisorProjectedScore();

    // Badges Check
    checkBadgesEligibility();
    
    // Save state changes
    saveStateToStorage();
}

// Initialize Visual Charts (Chart.js)
function initCharts() {
    // Dark mode charts defaults
    Chart.defaults.color = '#94A3B8';
    Chart.defaults.font.family = "'Inter', sans-serif";

    // 1. Pie Chart
    const pieCtx = document.getElementById('emissions-pie-chart').getContext('2d');
    pieChart = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
            labels: ['Travel', 'Energy', 'Food', 'Waste'],
            datasets: [{
                data: [120, 100, 60, 40],
                backgroundColor: [
                    '#3B82F6', // Blue
                    '#F97316', // Orange
                    '#22C55E', // Green
                    '#A855F7'  // Purple
                ],
                borderWidth: 1,
                borderColor: 'rgba(6, 9, 19, 0.8)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#F8FAFC',
                    bodyColor: '#94A3B8',
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    padding: 12
                }
            },
            cutout: '65%'
        }
    });

    // 2. History Trend Line Chart
    const lineCtx = document.getElementById('trend-line-chart').getContext('2d');
    
    // Fallback template data if empty
    let labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    let values = [480, 450, 410, 390, 340, 320];

    if (userState.history && userState.history.length > 0) {
        labels = userState.history.map(h => h.date);
        values = userState.history.map(h => h.monthlyEmissions);
    }

    lineChart = new Chart(lineCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Emissions (Kg CO₂)',
                data: values,
                borderColor: '#22C55E',
                borderWidth: 3,
                backgroundColor: 'rgba(34, 197, 94, 0.05)',
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#22C55E',
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    padding: 12
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.04)'
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.04)'
                    },
                    title: {
                        display: true,
                        text: 'kg CO₂'
                    }
                }
            }
        }
    });

    updateHistoryTable();
}

function updatePieChart(travel, elec, food, waste) {
    if (pieChart) {
        pieChart.data.datasets[0].data = [
            Math.round(travel),
            Math.round(elec),
            Math.round(food),
            Math.round(waste)
        ];
        pieChart.update();
    }
}

// Handle Calculator Actions (Saving Log Data)
function initCalculatorAction() {
    const saveBtn = document.getElementById('save-footprint-btn');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const today = new Date();
            const dateStr = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            
            // Limit history to last 10 entries
            if (userState.history.length >= 10) {
                userState.history.shift();
            }

            userState.history.push({
                date: dateStr,
                score: userState.carbonScore,
                monthlyEmissions: userState.monthlyEmissions
            });

            // Update user stats points for saving
            addPoints(20);

            // Refresh Line Chart & Logs Table
            updateHistoryChart();
            updateHistoryTable();
            
            // Check badges
            checkBadgesEligibility();
            
            saveStateToStorage();

            // Notify user with elegant animation/alert
            showNotification('Success!', 'Emissions recorded in history log. Earned +20 points!');
        });
    }

    const clearBtn = document.getElementById('clear-history-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            userState.history = [];
            updateHistoryChart();
            updateHistoryTable();
            saveStateToStorage();
            showNotification('Logs Cleared', 'Historical emissions data cleared.');
        });
    }
}

function updateHistoryChart() {
    if (lineChart) {
        if (userState.history.length > 0) {
            lineChart.data.labels = userState.history.map(h => h.date);
            lineChart.data.datasets[0].data = userState.history.map(h => h.monthlyEmissions);
        } else {
            // Default blank arrays
            lineChart.data.labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
            lineChart.data.datasets[0].data = [480, 450, 410, 390, 340, 320];
        }
        lineChart.update();
    }
}

function updateHistoryTable() {
    const tbody = document.getElementById('history-rows');
    const clearBtn = document.getElementById('clear-history-btn');
    if (!tbody) return;

    if (userState.history.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-row">
                <td colspan="4">No saved footprint data found. Adjust sliders and click Save.</td>
            </tr>
        `;
        if (clearBtn) clearBtn.style.display = 'none';
    } else {
        tbody.innerHTML = '';
        if (clearBtn) clearBtn.style.display = 'inline-block';
        
        // Reverse array to show newest first
        const reverseHist = [...userState.history].reverse();
        reverseHist.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.date}</td>
                <td><strong class="text-green">${item.score}</strong></td>
                <td>${item.monthlyEmissions.toLocaleString()} kg</td>
                <td>
                    <button class="btn-text text-red" style="margin: 0; font-size: 0.8rem;" onclick="deleteHistoryRow(${userState.history.length - 1 - index})">
                        Delete
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }
}

// Global functions for inline actions
window.deleteHistoryRow = function(index) {
    if (index >= 0 && index < userState.history.length) {
        userState.history.splice(index, 1);
        updateHistoryChart();
        updateHistoryTable();
        saveStateToStorage();
        showNotification('Record Removed', 'History entry deleted.');
    }
};

// AI Advisor Checklist logic
function initAIAgreementListener() {
    const checkboxes = document.querySelectorAll('.advisor-checkbox');
    checkboxes.forEach(box => {
        box.addEventListener('change', () => {
            updateAdvisorProjectedScore();
            
            // Increment/Decrement action points
            const bubble = document.getElementById('ai-bubble-text');
            if (box.checked) {
                addPoints(10);
                bubble.textContent = `"Awesome! Committing to green suggestions builds points and offsets carbon scores."`;
            } else {
                bubble.textContent = `"Adjust recommendations checklist to preview prospective lifestyle optimizations."`;
            }
            saveStateToStorage();
        });
    });
}

function updateAdvisorProjectedScore() {
    const checkboxes = document.querySelectorAll('.advisor-checkbox');
    let totalSavings = 0;

    checkboxes.forEach(box => {
        if (box.checked) {
            const item = box.closest('.checklist-item');
            const saving = parseInt(item.getAttribute('data-saving'));
            totalSavings += saving;
        }
    });

    document.getElementById('ai-savings-value').textContent = `${totalSavings.toLocaleString()} kg`;

    // Projected score
    // Savings reduce annual emissions. Monthly equivalent savings = totalSavings / 12
    const currentMonthly = userState.monthlyEmissions;
    const projectedMonthly = Math.max(150, currentMonthly - (totalSavings / 12));

    const maxCo2 = 1800;
    const minCo2 = 150;
    
    let rawProjected = 100 - ((projectedMonthly - minCo2) / (maxCo2 - minCo2)) * 100;
    rawProjected = Math.max(1, Math.min(99, Math.round(rawProjected)));
    
    const projDisplay = document.getElementById('ai-projected-score');
    if (projDisplay) {
        projDisplay.textContent = rawProjected;
        if (rawProjected >= 85) {
            projDisplay.className = 'metric-value text-green';
        } else if (rawProjected >= 55) {
            projDisplay.className = 'metric-value text-orange';
        } else {
            projDisplay.className = 'metric-value text-red';
        }
    }
}

// Offset Simulation Controls
let selectedOffsetRate = 15; // default $15/unit for tree planting
let selectedOffsetCapacity = 20; // default offsets 20kg CO2/yr

function initOffsetPlanner() {
    const cards = document.querySelectorAll('.offset-card');
    const projDisplay = document.getElementById('selected-project-name');
    const qtySlider = document.getElementById('offset-quantity-slider');
    const qtyVal = document.getElementById('offset-quantity-val');

    cards.forEach(card => {
        card.addEventListener('click', () => {
            cards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            const projName = card.querySelector('h3').textContent;
            projDisplay.textContent = projName;

            selectedOffsetRate = parseInt(card.getAttribute('data-rate'));
            selectedOffsetCapacity = parseInt(card.getAttribute('data-offset'));

            updateOffsetMath();
        });
    });

    if (qtySlider) {
        qtySlider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            qtyVal.textContent = val;
            updateOffsetMath();
        });
    }

    // Fund button
    const fundBtn = document.getElementById('offset-purchase-btn');
    if (fundBtn) {
        fundBtn.addEventListener('click', () => {
            const qty = parseInt(qtySlider.value);
            const cost = qty * selectedOffsetRate;
            const absorbed = qty * selectedOffsetCapacity;

            // Unlock Carbon Neutral Champion badge
            if (qty >= 10 && !userState.unlockedBadges.includes('neutral-champion')) {
                userState.unlockedBadges.push('neutral-champion');
                updateBadgesUI();
            }

            addPoints(100);
            userState.points = Math.min(100, userState.points + 50); // Level bonus
            updateRankUI();

            showNotification('Offset Contribution Funded!', `Thank you! Support verified. Offsetting ${absorbed} kg CO₂ / year. Funded: $${cost}. Earned +100 Points!`);
            
            // Check badges
            checkBadgesEligibility();
            saveStateToStorage();
        });
    }
}

function updateOffsetMath() {
    // Total neutralizing cost
    const totalRequired = Math.ceil(userState.annualEmissions / selectedOffsetCapacity);
    const totalCost = totalRequired * selectedOffsetRate;

    const reqEl = document.getElementById('offset-units-required');
    const costEl = document.getElementById('offset-estimated-cost');
    
    if (reqEl) reqEl.textContent = `${totalRequired.toLocaleString()} units`;
    if (costEl) costEl.textContent = `$${totalCost.toLocaleString()}`;

    // Contribution slider updates
    const qtySlider = document.getElementById('offset-quantity-slider');
    if (qtySlider) {
        const qty = parseInt(qtySlider.value);
        const contribCostVal = qty * selectedOffsetRate;
        const absorbedVal = qty * selectedOffsetCapacity;

        document.getElementById('contrib-cost').textContent = `$${contribCostVal.toLocaleString()}`;
        document.getElementById('contrib-absorbed').textContent = `${absorbedVal.toLocaleString()} kg CO₂ / year`;
    }
}

// Gamified Challenges board
window.toggleChallenge = function(challengeId) {
    const card = document.getElementById(`challenge-${challengeId}`);
    const btn = card.querySelector('.challenge-btn');

    if (userState.completedChallenges.includes(challengeId)) {
        return; // Already done
    }

    if (userState.activeChallenges.includes(challengeId)) {
        // Complete the challenge
        userState.activeChallenges = userState.activeChallenges.filter(id => id !== challengeId);
        userState.completedChallenges.push(challengeId);

        let pts = 50;
        if (challengeId === 'bike') pts = 60;
        else if (challengeId === 'plastic') pts = 75;
        else if (challengeId === 'energy') pts = 40;

        addPoints(pts);
        
        card.className = 'challenge-item glass-card completed';
        btn.textContent = 'Completed';
        btn.disabled = true;

        showNotification('Challenge Complete!', `You earned +${pts} points! Challenge saved to profile.`);
    } else {
        // Start the challenge
        userState.activeChallenges.push(challengeId);
        card.classList.add('active');
        btn.textContent = 'Complete Task';
        
        showNotification('Challenge Started', 'Complete tasks checklist to earn eco points.');
    }

    // Check Badges
    checkBadgesEligibility();
    saveStateToStorage();
};

function updateChallengesUI() {
    const challenges = ['zerowaste', 'bike', 'plastic', 'energy'];
    challenges.forEach(id => {
        const card = document.getElementById(`challenge-${id}`);
        if (!card) return;

        const btn = card.querySelector('.challenge-btn');
        if (userState.completedChallenges.includes(id)) {
            card.className = 'challenge-item glass-card completed';
            btn.textContent = 'Completed';
            btn.disabled = true;
        } else if (userState.activeChallenges.includes(id)) {
            card.className = 'challenge-item glass-card active';
            btn.textContent = 'Complete Task';
        } else {
            card.className = 'challenge-item glass-card';
            btn.textContent = 'Start Challenge';
            btn.disabled = false;
        }
    });
}

// Badge achievements unlocks criteria checks
function checkBadgesEligibility() {
    // 1. Eco Starter: Unlocks when user has saved at least 1 calculation
    if (userState.history.length >= 1 && !userState.unlockedBadges.includes('eco-starter')) {
        userState.unlockedBadges.push('eco-starter');
        addPoints(30);
        showNotification('New Badge Unlocked!', 'Earned "Eco Starter" badge for logging emissions. +30 pts!');
    }

    // 2. Green Explorer: Unlocks when completing any active challenge
    if (userState.completedChallenges.length >= 1 && !userState.unlockedBadges.includes('green-explorer')) {
        userState.unlockedBadges.push('green-explorer');
        addPoints(40);
        showNotification('New Badge Unlocked!', 'Earned "Green Explorer" badge for completing a challenge. +40 pts!');
    }

    // 3. Climate Hero: Unlocks when reaching score above 85
    if (userState.carbonScore >= 85 && !userState.unlockedBadges.includes('climate-hero')) {
        userState.unlockedBadges.push('climate-hero');
        addPoints(50);
        showNotification('New Badge Unlocked!', 'Earned "Climate Hero" badge for Score > 85. +50 pts!');
    }

    updateBadgesUI();
    updateRankUI();
}

function updateBadgesUI() {
    const badgeIds = [
        { key: 'eco-starter', el: 'badge-eco-starter' },
        { key: 'green-explorer', el: 'badge-green-explorer' },
        { key: 'climate-hero', el: 'badge-climate-hero' },
        { key: 'neutral-champion', el: 'badge-neutral-champion' }
    ];

    badgeIds.forEach(badge => {
        const el = document.getElementById(badge.el);
        if (!el) return;

        if (userState.unlockedBadges.includes(badge.key)) {
            el.classList.remove('locked');
            el.querySelector('.badge-status').textContent = 'Unlocked';
        } else {
            el.classList.add('locked');
            el.querySelector('.badge-status').textContent = 'Locked';
        }
    });
}

// Point and rank updates
function addPoints(qty) {
    userState.points += qty;
    updateRankUI();
}

function updateRankUI() {
    // Ranks based on total points
    const pts = userState.points;
    let rank = 'Novice Conservationist';
    let nextMilestone = 100;
    
    if (pts >= 300) {
        rank = 'Carbon Neutral Champion';
        nextMilestone = 500;
    } else if (pts >= 180) {
        rank = 'Climate Guardian';
        nextMilestone = 300;
    } else if (pts >= 80) {
        rank = 'Green Advocate';
        nextMilestone = 180;
    }

    userState.rank = rank;
    document.getElementById('user-rank-val').textContent = rank;
    document.getElementById('user-points-val').textContent = `Points: ${pts} / ${nextMilestone}`;

    // Fill rank progress bar
    const bar = document.getElementById('rank-progress-bar');
    if (bar) {
        const pct = Math.min(100, Math.round((pts / nextMilestone) * 100));
        bar.style.width = `${pct}%`;
    }
}

// Testimonials Sliders / Carousel
let activeSlideIndex = 0;
function initCarousel() {
    const prev = document.getElementById('prev-testimonial');
    const next = document.getElementById('next-testimonial');
    const cards = document.querySelectorAll('.testimonial-card');

    if (!prev || !next || cards.length === 0) return;

    function showSlide(index) {
        cards.forEach(c => c.classList.remove('active'));
        cards[index].classList.add('active');
    }

    prev.addEventListener('click', () => {
        activeSlideIndex--;
        if (activeSlideIndex < 0) activeSlideIndex = cards.length - 1;
        showSlide(activeSlideIndex);
    });

    next.addEventListener('click', () => {
        activeSlideIndex++;
        if (activeSlideIndex >= cards.length) activeSlideIndex = 0;
        showSlide(activeSlideIndex);
    });
}

// Topic Modals content injection
const MODAL_CONTENT = {
    climate: `
        <h2>Climate Change</h2>
        <p>Climate change refers to long-term shifts in temperatures and weather patterns. These shifts may be natural, but since the 1800s, human activities have been the main driver of climate change, primarily due to the burning of fossil fuels (like coal, oil, and gas), which produces heat-trapping gases.</p>
        <h3>Primary Drivers</h3>
        <ul>
            <li><strong>Fossil Fuels:</strong> Coal, oil, and gas account for over 75% of global greenhouse emissions.</li>
            <li><strong>Deforestation:</strong> Cutting down forests reduces the Earth's capacity to absorb CO₂ from the atmosphere.</li>
            <li><strong>Agriculture:</strong> Livestock farming (cows, sheep) releases massive amounts of methane gas.</li>
        </ul>
        <p>Reducing emissions is vital to restrict warming to less than 1.5°C above pre-industrial levels, preventing severe biodiversity loss and ecosystem collapses.</p>
    `,
    pollution: `
        <h2>Air Pollution & Particulates</h2>
        <p>Air pollution represents the release of harmful contaminants into the atmosphere, causing adverse respiratory, cardiovascular, and immunological effects in humans and damaging vegetation.</p>
        <h3>Key Pollutants</h3>
        <ul>
            <li><strong>Particulate Matter (PM2.5 / PM10):</strong> Tiny inhalable particles from engine combustion, smoke, and industrial dust.</li>
            <li><strong>Nitrogen Dioxide (NO₂):</strong> High concentrations from traffic exhausts triggering asthma and lung inflammation.</li>
            <li><strong>Ozone (O₃):</strong> Ground-level smog formed by light chemical reactions of carbon chemicals.</li>
        </ul>
        <p>By transitioning travel to electric transport and cycling, we directly diminish fine particulates, improving regional urban air qualities.</p>
    `,
    sealevels: `
        <h2>Rising Sea Levels</h2>
        <p>Global sea levels are rising due to two main factors connected to climate change: the thermal expansion of seawater as it warms, and the accelerated melting of land-based ice sheets and mountain glaciers.</p>
        <h3>Implications</h3>
        <ul>
            <li><strong>Coastal Flooding:</strong> Low-lying coastal cities and island nations face permanent submersion risks.</li>
            <li><strong>Soil Salinization:</strong> Saltwater intrusion spoils farming soils and municipal drinking water aquifers.</li>
            <li><strong>Extreme Storm Surges:</strong> Rising baselines amplify the destructive range of hurricanes and typhoons.</li>
        </ul>
        <p>Halting carbon production blocks ocean heat absorption, preserving coastal shelf boundaries globally.</p>
    `,
    sustainable: `
        <h2>Sustainable Living</h2>
        <p>Sustainable living represents a lifestyle philosophy seeking to minimize resource extraction, energy use, and carbon output. It calls for shifting from linear consumption (take, make, throw) to circular resource systems.</p>
        <h3>Actionable Daily Pillars</h3>
        <ul>
            <li><strong>Energy Efficiency:</strong> Shift to solar generation, clean heating pumps, and LED lighting.</li>
            <li><strong>Active Transport:</strong> Rely on cycling, electric mass transit, and vehicle sharing schemes.</li>
            <li><strong>Circular Diet:</strong> Transition to local plant-based food networks, diminishing intensive beef demands.</li>
            <li><strong>Zero Waste:</strong> Complete elimination of single-use plastics and packaging items.</li>
        </ul>
    `,
    'carbon-details': `
        <h2>Understanding Carbon Footprints</h2>
        <p>A carbon footprint is the total amount of greenhouse gases (including carbon dioxide and methane) that are generated by our actions. The average carbon footprint for a person in the United States is 16 tons, one of the highest rates in the world. Globally, the average is closer to 4 tons.</p>
        <p>To avoid a 2°C rise in global temperatures, the average global carbon footprint per year needs to drop to under 2 tons by 2050.</p>
        <h3>Calculation Spheres</h3>
        <ul>
            <li><strong>Direct Emissions:</strong> Tailpipe emissions from cars, fuel furnaces, and household stoves.</li>
            <li><strong>Indirect Emissions:</strong> Utilities electricity generation, production lines, and transportation logistics of bought goods.</li>
        </ul>
    `,
    'climate-details': `
        <h2>Climate Science 101</h2>
        <p>Earth's climate is governed by the greenhouse effect. Sun rays pass through the atmosphere, warming the soil. The soil re-radiates heat back towards space, but greenhouse gases (CO₂, CH₄, N₂O, H₂O) trap a percentage of that heat, stabilizing the temperature.</p>
        <p>However, industrial emissions have increased carbon concentrations from 280 ppm in 1850 to over 420 ppm today, causing an artificial rise in temperatures.</p>
        <h3>Consequences</h3>
        <ul>
            <li>Extinction risks for over 1 million species.</li>
            <li>Coral bleaching due to marine heat waves.</li>
            <li>Unstable jet stream behavior resulting in extreme freeze blasts and historic heat domes.</li>
        </ul>
    `,
    'renewable-details': `
        <h2>Renewable Energy Tech</h2>
        <p>Transitioning from coal and gas to renewable energy represents the fastest pathway to zero carbon. Modern grids rely on clean power technologies:</p>
        <h3>Key Technologies</h3>
        <ul>
            <li><strong>Photovoltaics (PV):</strong> Silicon arrays converting sunlight directly into grid voltage.</li>
            <li><strong>Offshore Wind:</strong> Massive turbines capturing steady ocean breezes to yield gigawatt scales.</li>
            <li><strong>Geothermal Energy:</strong> Drilling to tap subterranean heat for continuous steam generation.</li>
            <li><strong>Grid Battery Storage:</strong> Lithium and iron-flow grid scale batteries buffer peak solar/wind capacity.</li>
        </ul>
    `,
    'transport-details': `
        <h2>Sustainable Transportation</h2>
        <p>Transportation accounts for nearly 25% of global carbon emissions. Decarbonizing mobility involves systemic improvements:</p>
        <h3>Pillars of Green Transit</h3>
        <ul>
            <li><strong>Active Mobility:</strong> Custom urban walkways, protected cycling grids, and bike-sharing lanes.</li>
            <li><strong>Electrification:</strong> Shifting fossil fuel cars to electric drivetrains powered by clean energy.</li>
            <li><strong>Mass Transit:</strong> Electric buses, urban light rails, and magnetic high-speed long-distance trains.</li>
            <li><strong>Sustainable Aviation Fuel (SAF):</strong> Biofuels and synthetic synthetic fuels lowering long-haul air trip loads.</li>
        </ul>
    `,
    'lifestyle-details': `
        <h2>Daily Green Habits</h2>
        <p>Individual lifestyle adjustments create massive combined shifts. Implementing these habits systematically redirects industrial demands:</p>
        <h3>Top Eco Habits</h3>
        <ul>
            <li><strong>Compost Organic Scraps:</strong> Prevents food rot in oxygen-starved landfill grids that release methane.</li>
            <li><strong>Buy Local & Seasonal:</strong> Cuts transportation fuel margins of out-of-season cargo flights.</li>
            <li><strong>Conscious Wardrobe:</strong> Avoid short-life polyester garments requiring petro-chemical synthesis.</li>
            <li><strong>Cold Water Washing:</strong> Saves 90% of washing machine energy heating margins.</li>
        </ul>
    `,
    demo: `
        <h2>Carbon track Platform Demo</h2>
        <p>Watch a walkthrough of how our platform aggregates carbon footprints, offers AI-driven advice, and facilitates Gold-Standard certified offsets.</p>
        <div class="video-placeholder glass-card" style="padding: 60px 20px; border-color: var(--accent); margin: 25px 0;">
            <i data-lucide="play-circle" class="text-green" style="width: 64px; height: 64px; margin: 0 auto 15px; display: block;"></i>
            <strong>Platform Walkthrough Video</strong>
            <p style="font-size: 0.8rem; margin: 5px 0 0;">Simulation showcasing real-time calculations and automated badges unlocking.</p>
        </div>
        <button class="btn-primary" onclick="closeTopicModal()">Close Demo</button>
    `
};

window.openTopicModal = function(topicKey) {
    const modal = document.getElementById('topic-modal');
    const content = document.getElementById('modal-content-area');
    
    if (modal && content && MODAL_CONTENT[topicKey]) {
        content.innerHTML = MODAL_CONTENT[topicKey];
        modal.style.display = 'flex';
        setTimeout(() => {
            modal.classList.add('open');
        }, 10);
        
        // Re-run lucide on modal icons
        lucide.createIcons();
    }
};

window.closeTopicModal = function() {
    const modal = document.getElementById('topic-modal');
    if (modal) {
        modal.classList.remove('open');
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
};

// Ambient Audio Controller
let audioPlaying = false;
window.toggleAmbientAudio = function() {
    const audio = document.getElementById('ambient-forest-audio');
    const widget = document.getElementById('ambient-audio-ctrl');
    const icon = document.getElementById('audio-icon');

    if (!audio || !widget || !icon) return;

    if (audioPlaying) {
        audio.pause();
        audioPlaying = false;
        widget.classList.remove('playing');
        icon.setAttribute('data-lucide', 'volume-x');
    } else {
        audio.play().then(() => {
            audioPlaying = true;
            widget.classList.add('playing');
            icon.setAttribute('data-lucide', 'volume-2');
        }).catch(err => {
            console.error('Audio playback blocked:', err);
            alert('Enable sound permissions in your browser to hear the forest ambiance!');
        });
    }
    
    lucide.createIcons();
};

// Custom interactive canvas particle flows (Why Carbon Section Left Column)
function initScrollAnimations() {
    // GSAP ScrollTrigger configuration for text cards
    if (typeof gsap !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        gsap.utils.toArray('.animate-on-scroll').forEach(el => {
            gsap.fromTo(el, 
                { opacity: 0, y: 30 },
                { 
                    opacity: 1, 
                    y: 0, 
                    duration: 1, 
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 85%',
                        toggleActions: 'play none none none'
                    }
                }
            );
        });
    } else {
        // Fallback simple intersection observer if GSAP CDN is down
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    e.target.classList.add('animated');
                }
            });
        }, { threshold: 0.15 });

        document.querySelectorAll('.animate-on-scroll').forEach(el => {
            observer.observe(el);
        });
    }

    // Secondary visual canvas rendering flowing green particles
    const canvas = document.getElementById('particle-flow-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = canvas.width = canvas.offsetWidth;
        let height = canvas.height = canvas.offsetHeight;

        const particles = [];
        const maxParticles = 60;

        class FlowParticle {
            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * 0.8;
                this.vy = -0.5 - Math.random() * 1.2; // Move upwards (rising heat/carbon)
                this.radius = 1 + Math.random() * 3;
                this.color = Math.random() < 0.35 ? '#EF4444' : '#22C55E'; // Red carbon or green oxygen
                this.alpha = 0.2 + Math.random() * 0.6;
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.alpha;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 10;
                ctx.shadowColor = this.color;
                ctx.fill();
                ctx.restore();
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;

                // Reset position if out of bounds
                if (this.y < 0) {
                    this.y = height;
                    this.x = Math.random() * width;
                }
                if (this.x < 0 || this.x > width) {
                    this.vx = -this.vx;
                }
            }
        }

        // Generate initial particles
        for (let i = 0; i < maxParticles; i++) {
            particles.push(new FlowParticle());
        }

        function drawFlow() {
            ctx.clearRect(0, 0, width, height);

            // Draw connecting lines between particles close to each other
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 80) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        // Blend color line based on dominant particle
                        ctx.strokeStyle = particles[i].color === '#EF4444' ? 'rgba(239, 68, 68, 0.04)' : 'rgba(34, 197, 94, 0.04)';
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                }
            }

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            requestAnimationFrame(drawFlow);
        }

        drawFlow();

        window.addEventListener('resize', () => {
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
        });
    }
}

// Custom Notification display helper
function showNotification(title, message) {
    // Check if notification element already exists
    let alertBox = document.getElementById('carbontrack-alert');
    if (!alertBox) {
        alertBox = document.createElement('div');
        alertBox.id = 'carbontrack-alert';
        alertBox.className = 'glass-card';
        
        // Custom styling for notification widget
        Object.assign(alertBox.style, {
            position: 'fixed',
            bottom: '25px',
            right: '25px',
            zIndex: '3000',
            maxWidth: '350px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
            borderLeft: '4px solid var(--accent)',
            boxShadow: '0 15px 30px rgba(0,0,0,0.5)',
            transform: 'translateY(120px)',
            opacity: '0',
            transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.4s ease',
            padding: '20px 25px'
        });
        
        document.body.appendChild(alertBox);
    }

    alertBox.innerHTML = `
        <h4 style="margin: 0; font-size: 1.1rem; color: var(--accent); font-family: var(--font-heading);">${title}</h4>
        <p style="margin: 3px 0 0; font-size: 0.85rem; color: var(--text-secondary); line-height: 1.4;">${message}</p>
    `;

    // Animate in
    alertBox.style.transform = 'translateY(0)';
    alertBox.style.opacity = '1';

    // Auto dismiss after 4 seconds
    setTimeout(() => {
        alertBox.style.transform = 'translateY(120px)';
        alertBox.style.opacity = '0';
    }, 4500);
}

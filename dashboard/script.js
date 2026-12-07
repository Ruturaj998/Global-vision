// ============================================================
// GLOBAL VISION DASHBOARD
// ============================================================


// ============================================================
// GLOBAL VARIABLES
// ============================================================

let globalData = [];
let countryData = [];
let continentData = [];
let seasonalData = [];
let seasonalTsData = [];
let summaryData = {};

let animationTimer = null;
let showingMovingAverage = false;
const appliedChartFilters = new Map();

// ============================================================
// PLOTLY EDITORIAL THEME ENGINE
// ============================================================

function getPlotlyTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        return {
            isDark: true,
            fontColor: '#ebe9e0',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            titleFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            axisColor: '#bcbcaf',
            gridColor: '#373a33',
            zeroLineColor: '#55594e',
            accentPrimary: '#b1c5a8',      // Pale sea glass teal
            accentPrimaryHover: '#c7d5bd',
            accentPrimaryLight: 'rgba(177, 197, 168, 0.15)',
            accentSecondary: '#D47A6A',    // Soft clay terracotta
            accentSecondaryLight: 'rgba(212, 122, 106, 0.15)',
            accentAmber: '#E2B88F',        // Ochre
            accentCooling: '#527E94',      // Slate blue
            accentGreen: '#6E9C85',        // Sage
            hoverBg: '#222420',
            hoverBorder: '#55594e',
            mapOcean: '#1b1c19',
            mapLand: '#222420',
            mapCoast: '#55594e',
            mapCountry: '#373a33',
            divergingColorscale: [
                [0.0, '#527E94'],
                [0.25, '#b1c5a8'],
                [0.5, '#2a2d27'],
                [0.75, '#D47A6A'],
                [1.0, '#E06D58']
            ]
        };
    } else {
        return {
            isDark: false,
            fontColor: '#16243b',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            titleFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            axisColor: '#526582',
            gridColor: '#dde5f0',
            zeroLineColor: '#c5d2e4',
            accentPrimary: '#2552c2',      // Slate teal / ink teal
            accentPrimaryHover: '#1b419f',
            accentPrimaryLight: 'rgba(37, 82, 194, 0.12)',
            accentSecondary: '#A84632',    // Terracotta / warm clay
            accentSecondaryLight: 'rgba(168, 70, 50, 0.12)',
            accentAmber: '#C79F78',        // Ochre
            accentCooling: '#3A5A6B',      // Slate blue
            accentGreen: '#557A68',        // Sage green
            hoverBg: '#ffffff',
            hoverBorder: '#c5d2e4',
            mapOcean: '#f3f6fa',
            mapLand: '#eef3fa',
            mapCoast: '#c5d2e4',
            mapCountry: '#dde5f0',
            // Continuous diverging scale: #3A5A6B -> #7594A3 -> #EAE6E1 -> #D47A6A -> #A84632
            divergingColorscale: [
                [0.0, '#3A5A6B'],
                [0.25, '#7594A3'],
                [0.5, '#EAE6E1'],
                [0.75, '#D47A6A'],
                [1.0, '#A84632']
            ]
        };
    }
}

// ============================================================
// LOAD ALL DATA
// ============================================================

async function loadDashboardData() {
    const loader = document.getElementById("dataStatus");
    if (loader) loader.textContent = "Loading data";

    try {
        const fetches = [
            { key: 'global', url: "climate_data.json", required: true },
            { key: 'country', url: "country_data.json", required: true },
            { key: 'continent', url: "continent_data.json", required: true },
            { key: 'seasonal', url: "seasonal_data.json", required: false },
            { key: 'seasonalTs', url: "seasonal_timeseries.json", required: false },
            { key: 'summary', url: "summary_data.json", required: true }
        ];

        let hasError = false;
        let errorMessage = '';

        const responses = await Promise.all(
            fetches.map(f => fetch(f.url)
                .then(r => ({ ...f, response: r }))
                .catch(e => ({ ...f, error: e }))
            )
        );

        for (let item of responses) {
            if (item.error || !item.response || !item.response.ok) {
                if (item.required) {
                    hasError = true;
                    errorMessage = `Required file ${item.url} failed to load.`;
                    break;
                } else {
                    console.warn(`Optional file ${item.url} failed to load.`);
                }
            } else {
                try {
                    const data = await item.response.json();
                    if (!data || (Array.isArray(data) && data.length === 0 && item.required)) {
                        throw new Error("Empty or invalid JSON");
                    }
                    if (item.key === 'global') globalData = data;
                    if (item.key === 'country') countryData = data;
                    if (item.key === 'continent') continentData = data;
                    if (item.key === 'seasonal') seasonalData = data;
                    if (item.key === 'seasonalTs') seasonalTsData = data;
                    if (item.key === 'summary') summaryData = data;
                } catch (e) {
                    if (item.required) {
                        hasError = true;
                        errorMessage = `Required file ${item.url} has invalid JSON structure.`;
                        break;
                    } else {
                        console.warn(`Optional file ${item.url} has invalid JSON structure.`);
                    }
                }
            }
        }

        if (hasError) {
            throw new Error(errorMessage);
        }

        console.log("Dashboard data loaded.");
        if (loader) loader.textContent = "Preparing charts";
        initializeDashboard();

    } catch (error) {
        console.error("Dashboard data loading failed:", error);
        showError("Unable to load dashboard data: " + error.message);
        if (loader) loader.textContent = "Data unavailable";
    }
}


// ============================================================
// INITIALIZE
// ============================================================


function initializeDashboard() {
    // Safely compute missing metrics if they don't exist
    if (typeof summaryData.warming_acceleration !== 'number') {
        const computeSlope = (pts) => {
            const n = pts.length;
            if (n < 2) return null;
            let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
            pts.forEach(p => { sumX += p.year; sumY += p.anomaly; sumXY += p.year * p.anomaly; sumX2 += p.year * p.year; });
            const denom = (n * sumX2 - sumX * sumX);
            if (denom === 0) return null;
            return (n * sumXY - sumX * sumY) / denom;
        };
        const early = (globalData || []).filter(d => d.year >= 1900 && d.year <= 1956 && d.anomaly != null);
        const recent = (globalData || []).filter(d => d.year >= 1957 && d.year <= 2013 && d.anomaly != null);
        const slopeEarly = computeSlope(early);
        const slopeRecent = computeSlope(recent);
        summaryData.warming_acceleration = (slopeEarly && slopeRecent && slopeEarly !== 0) ? (slopeRecent / slopeEarly) : NaN;
    }

    if (typeof summaryData.warmest_decade_temperature !== 'number' && summaryData.warmest_decade) {
        const targetDecade = summaryData.warmest_decade;
        const decData = (globalData || []).filter(d => Math.floor(d.year / 10) * 10 === targetDecade && d.anomaly != null);
        summaryData.warmest_decade_temperature = decData.length > 0 ? (decData.reduce((acc, d) => acc + d.anomaly, 0) / decData.length) : NaN;
    }

    initializeClimateExplorer();
    initializeCountryCompare();
    initializeWhatChanged();
    initializeDecadeAnalysis();
    initializeAnomalyHeatmap();
    initializeClimateVolatility();
    initializeExtremeAnomalyDetector();
    initializeCountryProfile();
    initializeStatisticalDistribution();
    initializeSeasonalClimateExplorer();
    initializeDataQualityPanel();

    updateKPIs();
    updateDataStatus();
    createGlobalChart();
    createWorldMap();
    populateCountries();
    createCountryChart();
    createContinentChart();
    generateInsights();
    setupTimeline();
    setupNavigation();
}

// ============================================================
// KPI CARDS
// ============================================================

function updateKPIs() {

    const formatKPI = (val, decimals) => (typeof val === 'number' && isFinite(val)) ? val.toFixed(decimals) : "N/A";

    const elWarmingRate = document.getElementById("warmingRate");
    if (elWarmingRate) elWarmingRate.textContent = formatKPI(summaryData.global_warming_rate, 4);

    const elRSquared = document.getElementById("rSquared");
    if (elRSquared) elRSquared.textContent = formatKPI(summaryData.global_r_squared, 4);

    const elAcceleration = document.getElementById("acceleration");
    if (elAcceleration) elAcceleration.textContent = formatKPI(summaryData.warming_acceleration, 2);

    const elCountryCount = document.getElementById("countryCount");
    if (elCountryCount) elCountryCount.textContent = (summaryData.total_countries != null) ? summaryData.total_countries : "N/A";

}

// ============================================================
// DATA STATUS
// ============================================================

function updateDataStatus() {

    const status =
        document.getElementById("dataStatus");

    const dot =
        document.getElementById("statusDot");

    if (!status || !dot) {
        return;
    }

    const globalRecords = globalData.length;
    const countryRecords = countryData.length;

    if (globalRecords > 0 && countryRecords > 0) {

        status.textContent = "Data ready";

        dot.style.background = "#22c55e";
        dot.style.boxShadow =
            "none";

    } else {

        status.textContent = "Data unavailable";

        dot.style.background = "#ef4444";
        dot.style.boxShadow = "none";
    }

}
// ============================================================
// GLOBAL CHART
// ============================================================

function createGlobalChart() {
    if (!document.getElementById('globalChart')) return;

    const years =
        globalData.map(d => d.year);

    const anomaly =
        globalData.map(d => d.anomaly);

    const movingAverage =
        globalData.map(d => d.moving_average);


    const theme = getPlotlyTheme();

    const trace = {
        x: years,
        y: anomaly,
        type: "scatter",
        mode: "lines",
        name: "Temperature Anomaly",
        line: {
            color: theme.accentPrimary,
            width: 1.8
        },
        visible: !showingMovingAverage
    };

    const movingTrace = {
        x: years,
        y: movingAverage,
        type: "scatter",
        mode: "lines",
        name: "5-Year Moving Average",
        line: {
            color: theme.accentPrimary,
            width: 2.4
        },
        visible: showingMovingAverage
    };

    const layout = chartLayout(
        "Temperature Anomaly (°C)"
    );

    Plotly.react(
        "globalChart",
        [trace, movingTrace],
        layout,
        {
            responsive: true,
            displaylogo: false
        }
    );


    const anomalyBtn = document.getElementById("anomalyBtn");
    const movingBtn = document.getElementById("movingBtn");
    const showSeries = (moving) => {
        showingMovingAverage = moving;
        anomalyBtn?.setAttribute('aria-pressed', String(!moving));
        movingBtn?.setAttribute('aria-pressed', String(moving));
        anomalyBtn?.classList.toggle('active', !moving);
        movingBtn?.classList.toggle('active', moving);
        Plotly.restyle("globalChart", { visible: [!moving, moving] });
    };
    if (anomalyBtn) anomalyBtn.onclick = () => showSeries(false);
    if (movingBtn) movingBtn.onclick = () => showSeries(true);

}


// ============================================================
// WORLD MAP
// ============================================================

function createWorldMap() {
    const mapMetric = document.getElementById('mapMetric');
    if (!mapMetric || !document.getElementById('worldMap')) return;
    const yearSlider = document.getElementById('mapYearSlider');
    const yearDisplay = document.getElementById('mapYearDisplay');
    const playPauseBtn = document.getElementById('mapPlayPause');

    let currentYear = parseInt(yearSlider.value);
    let isPlaying = false;
    let playInterval;

    function renderMap() {
        currentYear = parseInt(yearSlider.value);
        yearDisplay.textContent = currentYear;
        const metric = mapMetric.value; // 'anomaly' or 'temperature'

        const yearData = countryData.filter(d => d.year === currentYear);

        const locations = [];
        const values = [];
        const hoverText = [];

        yearData.forEach(d => {
            let val = metric === 'anomaly' ? d.anomaly : d.temperature;
            if (d.country && val !== null && val !== undefined) {
                locations.push(d.country);
                values.push(val);
                let label = metric === 'anomaly' ? 'Anomaly' : 'Temperature';
                hoverText.push(
                    `<b>${d.country}</b><br>` +
                    `${label}: ${val.toFixed(2)} °C<br>` +
                    `Year: ${d.year}`
                );
            }
        });

        if (locations.length === 0) {
            // Handle no data for year
            Plotly.purge('worldMap');
            document.getElementById('worldMap').innerHTML = '<div style="padding: 20px; text-align: center;">No data available for this year.</div>';
            return;
        }

        const theme = getPlotlyTheme();
        const trace = {
            type: "choropleth",
            locationmode: "country names",
            locations: locations,
            z: values,
            text: hoverText,
            hovertemplate: "%{text}<extra></extra>",
            colorscale: metric === 'anomaly' ? theme.divergingColorscale : "Turbo",
            reversescale: false,
            colorbar: {
                title: "°C",
                tickfont: {
                    family: theme.fontFamily,
                    color: theme.fontColor
                },
                titlefont: {
                    family: theme.fontFamily,
                    color: theme.fontColor
                }
            },
            marker: { line: { color: theme.mapCountry, width: 0.5 } }
        };

        if (metric === 'anomaly') {
            trace.zmid = 0; // Center scale at 0 for anomaly
        }

        const layout = {
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)",
            font: { family: theme.fontFamily, color: theme.fontColor },
            hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
            geo: {
                projection: { type: "natural earth" },
                bgcolor: "rgba(0,0,0,0)",
                showframe: false,
                showcoastlines: true,
                coastlinecolor: theme.mapCoast,
                landcolor: theme.mapLand,
                oceancolor: theme.mapOcean,
                showocean: true,
                countrycolor: theme.mapCountry
            },
            margin: { l: 0, r: 0, t: 0, b: 0 }
        };

        Plotly.react("worldMap", [trace], layout, { responsive: true, displaylogo: false });
    }

    window.__renderWorldMap = renderMap;

    mapMetric.addEventListener('change', renderMap);
    yearSlider.addEventListener('input', renderMap);

    playPauseBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        if (isPlaying) {
            setPlaybackButton(playPauseBtn, true, 'temperature map');
            playInterval = setInterval(() => {
                let yr = parseInt(yearSlider.value);
                if (yr >= parseInt(yearSlider.max)) {
                    yr = parseInt(yearSlider.min);
                } else {
                    yr++;
                }
                yearSlider.value = yr;
                renderMap();
            }, 500); // 500ms per year
        } else {
            setPlaybackButton(playPauseBtn, false, 'temperature map');
            clearInterval(playInterval);
        }
    });

    renderMap();
}


// ============================================================
// COUNTRY DROPDOWN
// ============================================================

function populateCountries() {

    const select =
        document.getElementById(
            "countrySelect"
        );
    if (!select) return;


    const countries = [

        ...new Set(

            countryData
                .map(d => d.country)
                .filter(Boolean)

        )

    ].sort();


    countries.forEach(country => {

        const option =
            document.createElement("option");

        option.value = country;

        option.textContent = country;

        select.appendChild(option);

    });


    select.onchange = () => {

        updateCountryChart(
            select.value
        );

    };

}


// ============================================================
// COUNTRY CHART
// ============================================================

function createCountryChart() {
    if (!document.getElementById('countryChart')) return;

    Plotly.newPlot(

        "countryChart",

        [],

        chartLayout(
            "Temperature (°C)"
        ),

        {
            responsive: true,
            displaylogo: false
        }

    );

}


function updateCountryChart(country) {

    if (!country) return;


    const data =
        countryData.filter(
            d =>
                d.country === country &&
                d.temperature !== null
        );


    if (data.length === 0) return;


    data.sort(
        (a, b) => a.year - b.year
    );


    const years =
        data.map(d => d.year);

    const temperatures =
        data.map(d => d.temperature);


    const first =
        temperatures[0];

    const last =
        temperatures[temperatures.length - 1];

    const change =
        last - first;


    document.getElementById(
        "countryStart"
    ).textContent =
        first.toFixed(2);


    document.getElementById(
        "countryEnd"
    ).textContent =
        last.toFixed(2);


    document.getElementById(
        "countryChange"
    ).textContent =
        change.toFixed(2);


    const theme = getPlotlyTheme();
    Plotly.react(

        "countryChart",

        [{

            x: years,

            y: temperatures,

            type: "scatter",

            mode: "lines",

            name: country,

            line: {
                color: theme.accentPrimary,
                width: 2.2
            }

        }],

        chartLayout(
            `${country} — Temperature Trend`
        ),

        {
            responsive: true,
            displaylogo: false
        }

    );

}


// ============================================================
// CONTINENT CHART
// ============================================================

function createContinentChart() {
    if (!document.getElementById('continentChart')) return;

    const excluded = [

        "Baker Island",
        "Kingman Reef",
        "Palmyra Atoll"

    ];


    const data =
        continentData.filter(
            d =>
                !excluded.includes(
                    d.Continent ||
                    d.continent
                )
        );


    const names =
        data.map(
            d =>
                d.Continent ||
                d.continent
        );


    const rates =
        data.map(
            d =>
                d.warming_rate_per_decade ??
                d.Warming_Rate_Per_Decade ??
                d.warming_rate ??
                0
        );


    const theme = getPlotlyTheme();
    Plotly.react(

        "continentChart",

        [{

            x: rates,

            y: names,

            type: "bar",

            orientation: "h",

            marker: {
                color: theme.accentPrimary,
                line: {
                    color: theme.accentPrimaryHover,
                    width: 1
                }
            },

            text:
                rates.map(
                    r =>
                        `${Number(r).toFixed(3)} °C/decade`
                ),

            textposition: "auto"

        }],

        chartLayout(
            "Warming Rate (°C / decade)"
        ),

        {
            responsive: true,
            displaylogo: false
        }

    );

}


// ============================================================
// SEASONAL CHART
// ============================================================





// ============================================================
// TIMELINE
// ============================================================

function setupTimeline() {

    const slider =
        document.getElementById(
            "yearSlider"
        );

    const yearLabel =
        document.getElementById(
            "selectedYear"
        );
    if (!slider || !yearLabel || !document.getElementById('playBtn')) return;


    slider.oninput = () => {

        const year =
            Number(slider.value);

        yearLabel.textContent =
            year;

        updateMapYear(year);

    };


    document
        .getElementById("playBtn")
        .onclick = toggleAnimation;

}


function updateMapYear(year) {

    const data =
        countryData.filter(
            d =>
                d.year === year &&
                d.temperature !== null
        );


    const locations =
        data.map(
            d => d.country
        );


    const values =
        data.map(
            d => d.temperature
        );


    const text =
        data.map(

            d =>
                `<b>${d.country}</b><br>` +
                `Temperature: ` +
                `${d.temperature.toFixed(2)} °C<br>` +
                `Year: ${year}`

        );


    try {
        Plotly.restyle(
            "worldMap",
            {
                locations: [locations],
                z: [values],
                text: [text]
            }
        );
    } catch (e) {
        console.warn("Could not restyle worldMap (may not exist).", e);
    }


}


// ============================================================
// PLAY ANIMATION
// ============================================================

function setPlaybackButton(button, playing, subject) {
    const label = `${playing ? 'Pause' : 'Play'} ${subject}`;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('[data-play-icon]').hidden = playing;
    button.querySelector('[data-pause-icon]').hidden = !playing;
}

function toggleAnimation() {

    const button =
        document.getElementById(
            "playBtn"
        );

    const slider =
        document.getElementById(
            "yearSlider"
        );


    if (animationTimer) {

        clearInterval(
            animationTimer
        );

        animationTimer = null;

        setPlaybackButton(button, false, 'temperature timeline');

        return;

    }


    setPlaybackButton(button, true, 'temperature timeline');


    animationTimer =
        setInterval(() => {

            let year =
                Number(slider.value);


            year++;


            if (
                year >
                Number(slider.max)
            ) {

                year =
                    Number(slider.min);

            }


            slider.value =
                year;


            document
                .getElementById(
                    "selectedYear"
                )
                .textContent =
                year;


            updateMapYear(year);

        }, 180);

}


// ============================================================
// AUTOMATIC INSIGHTS
// ============================================================

function generateInsights() {

    const container =
        document.getElementById(
            "insightsContainer"
        );
    if (!container) return;


    const fastest =
        [...continentData]
            .sort(
                (a, b) =>
                    (
                        b.warming_rate_per_decade ??
                        b.Warming_Rate_Per_Decade ??
                        b.warming_rate ??
                        0
                    )
                    -
                    (
                        a.warming_rate_per_decade ??
                        a.Warming_Rate_Per_Decade ??
                        a.warming_rate ??
                        0
                    )
            )[0];


    const fastestName =
        fastest?.Continent ??
        fastest?.continent ??
        "Antarctica";


    const fastestRate =
        fastest?.warming_rate_per_decade ??
        fastest?.Warming_Rate_Per_Decade ??
        fastest?.warming_rate ??
        0;


    const insights = [

        {

            title:
                "Strong Long-Term Trend",

            text:
                `The global regression has an R² of ` +
                `${(typeof summaryData.global_r_squared === 'number' && isFinite(summaryData.global_r_squared)) ? summaryData.global_r_squared.toFixed(4) : "N/A"}, ` +
                `indicating a strong relationship between ` +
                `time and global temperature.`

        },


        {

            title:
                "Warming Is Accelerating",

            text:
                `The recent warming rate is approximately ` +
                `${(typeof summaryData.warming_acceleration === 'number' && isFinite(summaryData.warming_acceleration)) ? summaryData.warming_acceleration.toFixed(2) : "N/A"}× ` +
                `the early-period rate.`

        },


        {

            title:
                "Warmest Decade",

            text:
                `${summaryData.warmest_decade || "N/A"} recorded the ` +
                `highest decade-average temperature at ` +
                `${(typeof summaryData.warmest_decade_temperature === 'number' && isFinite(summaryData.warmest_decade_temperature)) ? summaryData.warmest_decade_temperature.toFixed(3) : "N/A"} °C.`

        },


        {

            title:
                "Highest Regional Warming Rate",

            text:
                `${fastestName} shows the highest estimated ` +
                `warming rate among the mapped regions at ` +
                `${Number(fastestRate).toFixed(3)} °C per decade.`

        }

    ];


    insights.forEach(
        insight => {

            const div =
                document.createElement(
                    "div"
                );

            div.className =
                "insight";


            div.innerHTML = `

                <h3>
                    ${insight.title}
                </h3>

                <p>
                    ${insight.text}
                </p>

            `;


            container.appendChild(
                div
            );

        }
    );

}


// ============================================================
// CHART STYLE
// ============================================================

function chartLayout(yTitle, customTitle) {
    const theme = getPlotlyTheme();

    const layout = {
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",
        font: {
            family: theme.fontFamily,
            color: theme.fontColor
        },
        hoverlabel: {
            bgcolor: theme.hoverBg,
            bordercolor: theme.hoverBorder,
            font: {
                family: theme.fontFamily,
                color: theme.fontColor
            }
        },
        margin: {
            l: 55,
            r: 25,
            t: customTitle ? 45 : 25,
            b: 45
        },
        xaxis: {
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: {
                family: theme.fontFamily,
                size: 9,
                color: theme.axisColor
            }
        },
        yaxis: {
            title: yTitle,
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            zerolinewidth: 1.2,
            tickfont: {
                family: theme.fontFamily,
                size: 9,
                color: theme.axisColor
            }
        },
        legend: {
            bgcolor: "rgba(0,0,0,0)",
            font: {
                family: theme.fontFamily,
                size: 10,
                color: theme.fontColor
            }
        }
    };

    if (customTitle) {
        layout.title = {
            text: customTitle,
            font: {
                family: theme.titleFontFamily,
                size: 16,
                color: theme.fontColor
            }
        };
    }

    return layout;
}


// ============================================================
// NAVIGATION
// ============================================================

function setupNavigation() {
    const links = document.querySelectorAll('.dashboard-nav a');
    const updateCurrentLink = () => {
        const target = location.hash || '#overview';
        links.forEach(link => {
            if (link.hash === target) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    };

    updateCurrentLink();
    window.addEventListener('hashchange', updateCurrentLink);
}


// ============================================================
// ERROR
// ============================================================

function showError(message) {

    const main =
        document.querySelector(
            ".main"
        ) || document.querySelector("main") || document.body;


    const error =
        document.createElement(
            "div"
        );


    error.style.padding =
        "20px";

    error.style.marginBottom =
        "20px";

    error.style.border =
        "1px solid #713b3b";

    error.style.borderRadius =
        "10px";

    error.style.background =
        "#2a1515";

    error.style.color =
        "#ffb5b5";


    error.textContent =
        message;


    main.prepend(error);

}


// ============================================================

// ============================================================
// CLIMATE EXPLORER (PHASE 1)
// ============================================================

function initializeClimateExplorer() {
    const geoType = document.getElementById('ce-geo-type');
    const geoValueGroup = document.getElementById('ce-geo-value-group');
    const geoValue = document.getElementById('ce-geo-value');
    const applyBtn = document.getElementById('ce-apply-btn');
    if (!geoType || !geoValueGroup || !geoValue || !applyBtn || !document.getElementById('climate-explorer-chart')) return;

    // Populate geography values on type change
    geoType.addEventListener('change', () => {
        geoValue.innerHTML = '';
        const type = geoType.value;
        if (type === 'global') {
            geoValueGroup.style.display = 'none';
        } else if (type === 'continent') {
            geoValueGroup.style.display = 'block';
            const continents = [...new Set(continentData.map(d => d.continent))].sort();
            continents.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c;
                opt.textContent = c;
                geoValue.appendChild(opt);
            });
        } else if (type === 'country') {
            geoValueGroup.style.display = 'block';
            const countries = [...new Set(countryData.map(d => d.country))].sort();
            countries.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c;
                opt.textContent = c;
                geoValue.appendChild(opt);
            });
        }
    });

    // Trigger initial population
    geoType.dispatchEvent(new Event('change'));

    // Apply button click
    applyBtn.addEventListener('click', () => {
        updateClimateExplorerChart();
    });

    // Export button click
    const exportBtn = document.getElementById('ce-export-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            exportClimateExplorerData();
        });
    }

    // Initial render
    updateClimateExplorerChart();
}

function getClimateExplorerYearRange() {
    const startYear = document.getElementById('ce-start-year').value;
    const endYear = document.getElementById('ce-end-year').value;
    return {
        startYear: startYear === '' ? 1750 : Number(startYear),
        endYear: endYear === '' ? 2015 : Number(endYear)
    };
}

function showEmptyChart(id, message) {
    const chart = document.getElementById(id);
    if (chart.data) Plotly.purge(chart);
    const emptyState = document.createElement('div');
    emptyState.style.padding = '20px';
    emptyState.style.textAlign = 'center';
    emptyState.textContent = message;
    chart.replaceChildren(emptyState);
}

function updateClimateExplorerChart(filters) {
    if (!filters) {
        const geoType = document.getElementById('ce-geo-type').value;
        const geoValue = document.getElementById('ce-geo-value').value;
        const metric = document.getElementById('ce-metric').value;
        const { startYear, endYear } = getClimateExplorerYearRange();
        filters = { geoType, geoValue, metric, startYear, endYear };
        appliedChartFilters.set(updateClimateExplorerChart, filters);
    }
    const { geoType, geoValue, metric, startYear, endYear } = filters;

    let dataToPlot = [];
    let title = '';

    if (geoType === 'global') {
        dataToPlot = globalData;
        title = 'Global';
    } else if (geoType === 'continent') {
        dataToPlot = continentData.filter(d => d.continent === geoValue);
        title = geoValue;
    } else if (geoType === 'country') {
        dataToPlot = countryData.filter(d => d.country === geoValue);
        title = geoValue;
    }

    // Filter by year
    dataToPlot = dataToPlot.filter(d => d.year >= startYear && d.year <= endYear);

    // Sort by year
    dataToPlot.sort((a, b) => a.year - b.year);

    if (dataToPlot.length === 0) {
        showEmptyChart('climate-explorer-chart', 'No data available for the selected criteria.');
        generateClimateExplorerInsights([], metric);
        return;
    }

    if (!dataToPlot.some(d => Number.isFinite(d[metric]))) {
        showEmptyChart('climate-explorer-chart', 'No data available for the selected metric.');
        generateClimateExplorerInsights([], metric);
        return;
    }

    const xData = dataToPlot.map(d => d.year);
    const theme = getPlotlyTheme();
    let yData = [];
    let yTitle = '';
    let color = '';

    if (metric === 'anomaly') {
        yData = dataToPlot.map(d => d.anomaly);
        yTitle = 'Temperature Anomaly (°C)';
        color = theme.accentSecondary;
        title += ' — Temperature Anomaly';
    } else if (metric === 'temperature') {
        yData = dataToPlot.map(d => d.temperature);
        yTitle = 'Absolute Temperature (°C)';
        color = theme.accentPrimary;
        title += ' — Absolute Temperature';
    }

    const trace = {
        x: xData,
        y: yData,
        type: 'scatter',
        mode: 'lines+markers',
        name: metric === 'anomaly' ? 'Anomaly' : 'Temperature',
        line: { color: color, width: 2 },
        marker: { size: 4, color: color }
    };

    const layout = {
        title: { text: title, font: { family: theme.titleFontFamily, size: 16, color: theme.fontColor } },
        xaxis: {
            title: 'Year',
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: yTitle,
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            zerolinewidth: 1.2,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.react('climate-explorer-chart', [trace], layout, { responsive: true });
    generateClimateExplorerInsights(dataToPlot, metric);
}


// ============================================================
// COUNTRY COMPARISON (PHASE 3)
// ============================================================

function initializeCountryCompare() {
    const countryA = document.getElementById('cc-country-a');
    const countryB = document.getElementById('cc-country-b');
    const compareBtn = document.getElementById('cc-compare-btn');
    if (!countryA || !countryB || !compareBtn || !document.getElementById('country-compare-chart')) return;

    const countries = [...new Set(countryData.map(d => d.country))].sort();

    countries.forEach(c => {
        const optA = document.createElement('option');
        optA.value = c;
        optA.textContent = c;
        countryA.appendChild(optA);

        const optB = document.createElement('option');
        optB.value = c;
        optB.textContent = c;
        countryB.appendChild(optB);
    });

    if (countries.length > 1) {
        countryB.selectedIndex = 1;
    }

    compareBtn.addEventListener('click', () => updateCountryCompare());

    updateCountryCompare();
}

function updateCountryCompare(filters) {
    if (!filters) {
        const cA = document.getElementById('cc-country-a').value;
        const cB = document.getElementById('cc-country-b').value;
        const metric = document.getElementById('cc-metric').value;
        filters = { cA, cB, metric };
        appliedChartFilters.set(updateCountryCompare, filters);
    }
    const { cA, cB, metric } = filters;

    const dataA = countryData.filter(d => d.country === cA).sort((a, b) => a.year - b.year);
    const dataB = countryData.filter(d => d.country === cB).sort((a, b) => a.year - b.year);

    if (dataA.length === 0 || dataB.length === 0) {
        showEmptyChart('country-compare-chart', 'Insufficient data for comparison.');
        return;
    }

    const yTitle = metric === 'anomaly' ? 'Temperature Anomaly (°C)' : 'Absolute Temperature (°C)';

    const theme = getPlotlyTheme();
    const traceA = {
        x: dataA.map(d => d.year),
        y: dataA.map(d => metric === 'anomaly' ? d.anomaly : d.temperature),
        type: 'scatter',
        mode: 'lines',
        name: cA,
        line: { color: theme.accentPrimary, width: 2 }
    };

    const traceB = {
        x: dataB.map(d => d.year),
        y: dataB.map(d => metric === 'anomaly' ? d.anomaly : d.temperature),
        type: 'scatter',
        mode: 'lines',
        name: cB,
        line: { color: theme.accentSecondary, width: 2 }
    };

    const layout = {
        title: { text: `Comparison: ${cA} vs ${cB}`, font: { family: theme.titleFontFamily, size: 16, color: theme.fontColor } },
        xaxis: {
            title: 'Year',
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: yTitle,
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            zerolinewidth: 1.2,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        margin: { t: 40, r: 20, b: 40, l: 60 },
        legend: { x: 0.01, y: 0.99, bgcolor: 'rgba(0,0,0,0)', font: { family: theme.fontFamily, color: theme.fontColor } }
    };

    Plotly.react('country-compare-chart', [traceA, traceB], layout, { responsive: true });

    // Calculate common overlap years
    const yearsA = new Set(dataA.map(d => d.year));
    const commonYears = dataB.filter(d => yearsA.has(d.year)).map(d => d.year);

    let statsHTML = '';

    function getStats(countryName, data) {
        const obs = data.filter(d => d.temperature !== null).length;
        const years = data.map(d => d.year);
        const minYear = Math.min(...years);
        const maxYear = Math.max(...years);

        // Find matching summary data for warming rate
        const sumItem = (summaryData.top_warming_countries || []).find(c => c.Country === countryName);
        let rate = 'N/A';
        if (sumItem && sumItem.Warming_Rate_Per_Decade) {
            rate = `${parseFloat(sumItem.Warming_Rate_Per_Decade).toFixed(3)} °C/decade`;
        }

        return `
            <div class="stat-card" style="flex: 1; min-width: 240px;">
                <div class="kpi-label">${countryName}</div>
                <div class="kpi-value text-cyan" style="font-size: 1.5rem; margin-bottom: 0.75rem;">${rate}</div>
                <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--text-secondary); line-height: 1.6;">
                    <div>Period: ${minYear} – ${maxYear}</div>
                    <div>Observations: ${obs}</div>
                </div>
            </div>
        `;
    }

    statsHTML += getStats(cA, dataA);
    statsHTML += getStats(cB, dataB);

    document.getElementById('cc-stats-container').innerHTML = statsHTML;
}


// ============================================================
// WHAT CHANGED (PHASE 4)
// ============================================================

function initializeWhatChanged() {
    const btn = document.getElementById('wc-compare-btn');
    if (!btn || !document.getElementById('wc-results')) return;
    btn.addEventListener('click', updateWhatChanged);
    updateWhatChanged();
}

function updateWhatChanged() {
    const aStart = parseInt(document.getElementById('wc-a-start').value);
    const aEnd = parseInt(document.getElementById('wc-a-end').value);
    const bStart = parseInt(document.getElementById('wc-b-start').value);
    const bEnd = parseInt(document.getElementById('wc-b-end').value);

    // Global Data
    const periodA = globalData.filter(d => d.year >= aStart && d.year <= aEnd && d.anomaly !== null);
    const periodB = globalData.filter(d => d.year >= bStart && d.year <= bEnd && d.anomaly !== null);

    if (periodA.length < 2 || periodB.length < 2) {
        document.getElementById('wc-results').innerHTML = '<div style="grid-column: 1/-1;">Not enough data in one or both periods to calculate reliable statistics.</div>';
        return;
    }

    // Helper functions
    const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = (arr, m) => arr.reduce((a, b) => a + Math.pow(b - m, 2), 0) / arr.length;

    const anomA = periodA.map(d => d.anomaly);
    const anomB = periodB.map(d => d.anomaly);

    const meanAnomA = mean(anomA);
    const meanAnomB = mean(anomB);
    const diffAnom = meanAnomB - meanAnomA;

    const varAnomA = variance(anomA, meanAnomA);
    const varAnomB = variance(anomB, meanAnomB);
    const varChange = varAnomB - varAnomA;

    let wcHtml = `
        <div class="stat-card">
            <div class="kpi-label">Period A Mean Anomaly</div>
            <div class="kpi-value text-cyan" style="font-size: 2rem;">${meanAnomA.toFixed(3)}<span class="kpi-unit">°C</span></div>
            <div class="kpi-footer">Variance: ${varAnomA.toFixed(3)}</div>
        </div>
        <div class="stat-card">
            <div class="kpi-label">Period B Mean Anomaly</div>
            <div class="kpi-value text-orange" style="font-size: 2rem;">${meanAnomB.toFixed(3)}<span class="kpi-unit">°C</span></div>
            <div class="kpi-footer">Variance: ${varAnomB.toFixed(3)}</div>
        </div>
        <div class="stat-card" style="border-color: ${diffAnom > 0 ? 'var(--accent-heating)' : 'var(--accent-primary)'};">
            <div class="kpi-label">Difference in Mean</div>
            <div class="kpi-value ${diffAnom > 0 ? 'text-red' : 'text-cyan'}" style="font-size: 2rem;">${diffAnom > 0 ? '+' : ''}${diffAnom.toFixed(3)}<span class="kpi-unit">°C</span></div>
            <div class="kpi-footer">Variance Shift: ${varChange > 0 ? '+' : ''}${varChange.toFixed(3)}</div>
        </div>
    `;
    document.getElementById('wc-results').innerHTML = wcHtml;
}

// ============================================================
// COUNTRY PROFILE (PHASE 8)
// ============================================================

function initializeCountryProfile() {
    const cpCountry = document.getElementById('cp-country');
    if (!cpCountry || !document.getElementById('cp-timeseries-chart')) return;
    const countries = [...new Set(countryData.map(d => d.country))].sort();

    let html = '';
    countries.forEach(c => {
        html += `<option value="${c}">${c}</option>`;
    });
    cpCountry.innerHTML = html;

    cpCountry.addEventListener('change', updateCountryProfile);
    if (countries.length > 0) {
        cpCountry.value = countries[0];
        updateCountryProfile();
    }
}

function updateCountryProfile() {
    const country = document.getElementById('cp-country').value;
    const data = countryData.filter(d => d.country === country);

    if (data.length === 0) return;

    const validData = data.filter(d => d.anomaly !== null && d.anomaly !== undefined);

    // 1. Chart
    const theme = getPlotlyTheme();
    const trace1 = {
        x: data.map(d => d.year),
        y: data.map(d => d.temperature),
        type: 'scatter',
        mode: 'lines',
        name: 'Temperature',
        line: { color: theme.accentPrimary, width: 2 }
    };
    const layout = {
        margin: { t: 20, r: 20, b: 40, l: 40 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        xaxis: {
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: 'Temperature (°C)',
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        }
    };
    Plotly.react('cp-timeseries-chart', [trace1], layout, { responsive: true });

    // 2. Decades
    const decades = {};
    validData.forEach(d => {
        const dec = Math.floor(d.year / 10) * 10;
        if (!decades[dec]) decades[dec] = [];
        decades[dec].push(d);
    });

    const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;

    function calcRateForDecade(pts) {
        const n = pts.length;
        if (n < 2) return null;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        pts.forEach(p => {
            sumX += p.year;
            sumY += p.anomaly;
            sumXY += p.year * p.anomaly;
            sumX2 += p.year * p.year;
        });
        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        return slope * 10;
    }

    let decadeHtml = '';
    Object.keys(decades).sort().reverse().forEach(dec => {
        const decData = decades[dec];
        const mAnom = mean(decData.map(d => d.anomaly)).toFixed(3);
        let rate = 'N/A';
        if (decData.length >= 8) {
            const r = calcRateForDecade(decData);
            if (r !== null) rate = r.toFixed(3);
        }
        decadeHtml += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${dec}s</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: ${mAnom > 0 ? 'var(--accent-heating)' : 'var(--accent-cooling)'};">${mAnom > 0 ? '+' : ''}${mAnom}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${rate}</td>
            </tr>
        `;
    });
    document.getElementById('cp-decade-tbody').innerHTML = decadeHtml || '<tr><td colspan="3">No data.</td></tr>';

    // 3. Top 10 Extremes
    const extremes = [...validData].sort((a, b) => Math.abs(b.anomaly) - Math.abs(a.anomaly)).slice(0, 10);
    let extremeHtml = '';
    extremes.forEach(d => {
        const color = d.anomaly > 0 ? 'var(--accent-heating)' : 'var(--accent-cooling)';
        extremeHtml += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${d.year}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: ${color};">${d.anomaly > 0 ? '+' : ''}${d.anomaly.toFixed(3)}</td>
            </tr>
        `;
    });
    document.getElementById('cp-extremes-tbody').innerHTML = extremeHtml || '<tr><td colspan="2">No data.</td></tr>';

    // 4. Missing Data Profile
    const missingYears = data.filter(d => d.anomaly === null || d.anomaly === undefined).map(d => d.year);
    if (missingYears.length === 0) {
        document.getElementById('cp-missing-summary').textContent = "No missing data in the available range.";
        document.getElementById('cp-missing-list').innerHTML = "";
    } else {
        const total = data.length;
        const missing = missingYears.length;
        const pct = ((missing / total) * 100).toFixed(1);
        document.getElementById('cp-missing-summary').innerHTML = `<strong>${missing}</strong> missing years (${pct}% of period ${data[0].year}-${data[data.length - 1].year}).`;

        const groups = [];
        let start = missingYears[0];
        let end = missingYears[0];
        for (let i = 1; i < missingYears.length; i++) {
            if (missingYears[i] === end + 1) {
                end = missingYears[i];
            } else {
                groups.push(start === end ? `${start}` : `${start}-${end}`);
                start = missingYears[i];
                end = missingYears[i];
            }
        }
        groups.push(start === end ? `${start}` : `${start}-${end}`);

        let missingHtml = '';
        groups.forEach(g => {
            missingHtml += `<li>${g}</li>`;
        });
        document.getElementById('cp-missing-list').innerHTML = missingHtml;
    }
}


// ============================================================
// STATISTICAL DISTRIBUTION (PHASE 10)
// ============================================================

function initializeStatisticalDistribution() {
    const geoType = document.getElementById('sd-geo-type');
    const geoValueGroup = document.getElementById('sd-geo-value-group');
    const geoValue = document.getElementById('sd-geo-value');
    const renderBtn = document.getElementById('sd-render-btn');
    if (!geoType || !geoValueGroup || !geoValue || !renderBtn || !document.getElementById('sd-distribution-chart')) return;

    geoType.addEventListener('change', () => {
        geoValue.innerHTML = '';
        const type = geoType.value;
        if (type === 'global') {
            geoValueGroup.style.display = 'none';
        } else if (type === 'continent') {
            geoValueGroup.style.display = 'block';
            const continents = [...new Set(continentData.map(d => d.continent))].sort();
            continents.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c;
                opt.textContent = c;
                geoValue.appendChild(opt);
            });
        } else if (type === 'country') {
            geoValueGroup.style.display = 'block';
            const countries = [...new Set(countryData.map(d => d.country))].sort();
            countries.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c;
                opt.textContent = c;
                geoValue.appendChild(opt);
            });
        }
    });

    geoType.dispatchEvent(new Event('change'));
    renderBtn.addEventListener('click', () => updateStatisticalDistribution());
    updateStatisticalDistribution();
}

function updateStatisticalDistribution(filters) {
    if (!filters) {
        const geoType = document.getElementById('sd-geo-type').value;
        const geoValue = document.getElementById('sd-geo-value').value;
        const p1Start = parseInt(document.getElementById('sd-period1-start').value);
        const p1End = parseInt(document.getElementById('sd-period1-end').value);
        const p2Start = parseInt(document.getElementById('sd-period2-start').value);
        const p2End = parseInt(document.getElementById('sd-period2-end').value);
        const plotType = document.getElementById('sd-plot-type').value;
        filters = { geoType, geoValue, p1Start, p1End, p2Start, p2End, plotType };
        appliedChartFilters.set(updateStatisticalDistribution, filters);
    }
    const { geoType, geoValue, p1Start, p1End, p2Start, p2End, plotType } = filters;

    let sourceData = [];
    if (geoType === 'global') {
        sourceData = globalData;
    } else if (geoType === 'continent') {
        sourceData = continentData.filter(d => d.continent === geoValue);
    } else if (geoType === 'country') {
        sourceData = countryData.filter(d => d.country === geoValue);
    }

    const validData = sourceData.filter(d => d.anomaly !== null && d.anomaly !== undefined);

    const p1Data = validData.filter(d => d.year >= p1Start && d.year <= p1End).map(d => d.anomaly);
    const p2Data = validData.filter(d => d.year >= p2Start && d.year <= p2End).map(d => d.anomaly);

    const regTbody = document.getElementById('sd-regression-tbody');
    if (p1Data.length === 0 && p2Data.length === 0) {
        regTbody?.replaceChildren();
        showEmptyChart('sd-distribution-chart', 'No anomaly data available for both periods.');
        return;
    }

    const theme = getPlotlyTheme();
    let traces = [];
    if (plotType === 'histogram') {
        if (p1Data.length > 0) {
            traces.push({
                x: p1Data,
                type: 'histogram',
                name: `Period 1 (${p1Start}-${p1End})`,
                opacity: 0.7,
                marker: { color: theme.accentCooling }
            });
        }
        if (p2Data.length > 0) {
            traces.push({
                x: p2Data,
                type: 'histogram',
                name: `Period 2 (${p2Start}-${p2End})`,
                opacity: 0.7,
                marker: { color: theme.accentSecondary }
            });
        }
    } else { // box
        if (p1Data.length > 0) {
            traces.push({
                y: p1Data,
                type: 'box',
                name: `Period 1 (${p1Start}-${p1End})`,
                marker: { color: theme.accentCooling }
            });
        }
        if (p2Data.length > 0) {
            traces.push({
                y: p2Data,
                type: 'box',
                name: `Period 2 (${p2Start}-${p2End})`,
                marker: { color: theme.accentSecondary }
            });
        }
    }

    const barmode = plotType === 'histogram' ? 'overlay' : 'group';
    const xaxisTitle = plotType === 'histogram' ? 'Anomaly (°C)' : '';
    const yaxisTitle = plotType === 'histogram' ? 'Count' : 'Anomaly (°C)';

    const layout = {
        title: { text: `Anomaly Distribution Shift: ${geoType === 'global' ? 'Global' : geoValue}`, font: { family: theme.titleFontFamily, size: 16, color: theme.fontColor } },
        barmode: barmode,
        xaxis: {
            title: xaxisTitle,
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: yaxisTitle,
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.react('sd-distribution-chart', traces, layout, { responsive: true });

    // Populate regression stats table
    const calcRegression = (pts) => {
        const n = pts.length;
        if (n < 2) return { n, slope: 'N/A', rate: 'N/A', r2: 'N/A' };
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
        pts.forEach(p => {
            sumX += p.year;
            sumY += p.anomaly;
            sumXY += p.year * p.anomaly;
            sumX2 += p.year * p.year;
            sumY2 += p.anomaly * p.anomaly;
        });
        const denomX = (n * sumX2 - sumX * sumX);
        const denomY = (n * sumY2 - sumY * sumY);
        if (denomX === 0) return { n, slope: 'N/A', rate: 'N/A', r2: 'N/A' };
        const slope = (n * sumXY - sumX * sumY) / denomX;
        const rate = slope * 10;
        const r2 = (denomY === 0) ? 0 : Math.pow((n * sumXY - sumX * sumY), 2) / (denomX * denomY);
        return {
            n,
            slope: slope.toFixed(5),
            rate: rate.toFixed(4) + ' °C/dec',
            r2: r2.toFixed(4)
        };
    };

    const p1Pts = validData.filter(d => d.year >= p1Start && d.year <= p1End);
    const p2Pts = validData.filter(d => d.year >= p2Start && d.year <= p2End);
    const reg1 = calcRegression(p1Pts);
    const reg2 = calcRegression(p2Pts);

    if (regTbody) {
        regTbody.innerHTML = `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="font-weight: 600; color: var(--accent-primary);">P1 (${p1Start}–${p1End})</td>
                <td>${p1Data.length}</td>
                <td>${reg1.n}</td>
                <td>${reg1.slope}</td>
                <td style="color: var(--accent-primary);">${reg1.rate}</td>
                <td>${reg1.r2}</td>
            </tr>
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="font-weight: 600; color: var(--accent-heating);">P2 (${p2Start}–${p2End})</td>
                <td>${p2Data.length}</td>
                <td>${reg2.n}</td>
                <td>${reg2.slope}</td>
                <td style="color: var(--accent-heating);">${reg2.rate}</td>
                <td>${reg2.r2}</td>
            </tr>
        `;
    }
}


// ============================================================
// SEASONAL CLIMATE EXPLORER (PHASE 11)
// ============================================================

function initializeSeasonalClimateExplorer() {
    const renderBtn = document.getElementById('se-render-btn');
    if (!renderBtn || !document.getElementById('se-seasonal-chart')) return;
    renderBtn.addEventListener('click', () => updateSeasonalClimateExplorer());
    updateSeasonalClimateExplorer();
}

function updateSeasonalClimateExplorer(filters) {
    if (!filters) {
        const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'];
        const selectedSeasons = seasons.filter(s => document.getElementById(`se-chk-${s.toLowerCase()}`).checked);
        filters = { selectedSeasons };
        appliedChartFilters.set(updateSeasonalClimateExplorer, filters);
    }
    const { selectedSeasons } = filters;

    if (selectedSeasons.length === 0) {
        showEmptyChart('se-seasonal-chart', 'Please select at least one season.');
        document.getElementById('se-stats-container').innerHTML = '';
        return;
    }

    if (seasonalTsData.length === 0) {
        showEmptyChart('se-seasonal-chart', 'Seasonal time series data is not available. Please run the data pipeline.');
        return;
    }

    const theme = getPlotlyTheme();
    const traces = [];
    const colors = {
        'Winter': theme.accentCooling,    // Slate blue
        'Spring': theme.accentGreen,      // Sage green
        'Summer': theme.accentSecondary,  // Terracotta / warm clay
        'Autumn': theme.accentAmber       // Ochre
    };

    let statsHtml = '';

    const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    function calcRate(x, y) {
        const xMean = mean(x);
        const yMean = mean(y);
        let num = 0, den = 0;
        for (let i = 0; i < x.length; i++) {
            num += (x[i] - xMean) * (y[i] - yMean);
            den += Math.pow(x[i] - xMean, 2);
        }
        if (den === 0) return null;
        return (num / den) * 10;
    }

    selectedSeasons.forEach(season => {
        const data = seasonalTsData.filter(d => d.season === season && d.anomaly !== null && d.anomaly !== undefined).sort((a, b) => a.year - b.year);

        if (data.length === 0) return;

        const x = data.map(d => d.year);
        const y = data.map(d => d.anomaly);

        traces.push({
            x: x,
            y: y,
            mode: 'lines',
            name: season,
            line: { color: colors[season], width: 2 }
        });

        // Add trendline
        const rate = calcRate(x, y);
        if (rate !== null) {
            const xMean = mean(x);
            const yMean = mean(y);
            const intercept = yMean - (rate / 10) * xMean;
            const yFit = x.map(xi => intercept + (rate / 10) * xi);

            traces.push({
                x: x,
                y: yFit,
                mode: 'lines',
                name: `${season} Trend`,
                line: { color: colors[season], dash: 'dot', width: 1.5 },
                hoverinfo: 'skip'
            });

            statsHtml += `
                <div class="stat-box" style="flex: 1; min-width: 150px; border-left: 3px solid ${colors[season]};">
                    <h4>${season} Warming Rate</h4>
                    <div class="stat-value" style="color: ${rate > 0 ? theme.accentSecondary : theme.accentCooling}; font-size: 1.5rem; font-variant-numeric: tabular-nums;">${rate > 0 ? '+' : ''}${rate.toFixed(3)} <span style="font-size: 0.8rem; font-weight: 400; color: ${theme.axisColor};">°C/dec</span></div>
                </div>
            `;
        }
    });

    const layout = {
        title: { text: `Global Seasonal Temperature Anomalies`, font: { family: theme.titleFontFamily, size: 16, color: theme.fontColor } },
        xaxis: {
            title: { text: 'Year', font: { family: theme.fontFamily, size: 12, color: theme.fontColor } },
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: { text: 'Anomaly (°C)', font: { family: theme.fontFamily, size: 12, color: theme.fontColor } },
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            zerolinewidth: 1.2,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        legend: { font: { family: theme.fontFamily, size: 11, color: theme.fontColor }, bgcolor: 'rgba(0,0,0,0)' },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { family: theme.fontFamily, color: theme.fontColor } },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.react('se-seasonal-chart', traces, layout, { responsive: true, displayModeBar: false });

    document.getElementById('se-stats-container').innerHTML = statsHtml;
}


// ============================================================
// DATA QUALITY PANEL (PHASE 12)
// ============================================================

function initializeDataQualityPanel() {
    const renderBtn = document.getElementById('dq-render-btn');
    if (!renderBtn || !document.getElementById('dq-coverage-chart')) return;
    renderBtn.addEventListener('click', updateDataQualityPanel);
    // Initial run not strictly required but helpful
    updateDataQualityPanel();
}

function updateDataQualityPanel() {
    if (countryData.length === 0) return;

    // 1. Coverage over time (Countries with data per year)
    const yearCoverage = {};
    let minYear = 3000;
    let maxYear = 0;
    countryData.forEach(d => {
        if (d.year < minYear) minYear = d.year;
        if (d.year > maxYear) maxYear = d.year;
        if (!yearCoverage[d.year]) yearCoverage[d.year] = 0;
        if (d.temperature !== null && d.temperature !== undefined) {
            yearCoverage[d.year]++;
        }
    });

    const years = [];
    const counts = [];
    for (let y = minYear; y <= maxYear; y++) {
        years.push(y);
        counts.push(yearCoverage[y] || 0);
    }

    const theme = getPlotlyTheme();
    const trace1 = {
        x: years,
        y: counts,
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        fillcolor: theme.accentPrimaryLight,
        name: 'Countries with Data',
        line: { color: theme.accentPrimary, width: 2 }
    };
    const layout1 = {
        margin: { t: 20, r: 20, b: 40, l: 40 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        xaxis: {
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: 'Reporting Nations',
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        }
    };
    Plotly.react('dq-coverage-chart', [trace1], layout1, { responsive: true });

    // 2. Start Year & Missing Data per Country
    const countryStats = {};
    countryData.forEach(d => {
        if (!countryStats[d.country]) {
            countryStats[d.country] = {
                country: d.country,
                firstYear: null,
                totalYears: 0,
                missingYears: 0
            };
        }
        countryStats[d.country].totalYears++;
        if (d.temperature !== null && d.temperature !== undefined) {
            if (countryStats[d.country].firstYear === null || d.year < countryStats[d.country].firstYear) {
                countryStats[d.country].firstYear = d.year;
            }
        } else {
            countryStats[d.country].missingYears++;
        }
    });

    const statsArray = Object.values(countryStats);

    // Start Year Table
    statsArray.sort((a, b) => (a.firstYear || 0) - (b.firstYear || 0));
    let startHtml = '';
    statsArray.forEach(s => {
        startHtml += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 6px 10px; font-family: var(--font-body);">${s.country}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: var(--accent-primary);">${s.firstYear || 'No Data'}</td>
            </tr>
        `;
    });
    document.getElementById('dq-start-tbody').innerHTML = startHtml;

    // Missing Data Table (sort by % missing descending)
    statsArray.sort((a, b) => {
        const pA = a.missingYears / a.totalYears;
        const pB = b.missingYears / b.totalYears;
        return pB - pA;
    });
    let missingHtml = '';
    statsArray.forEach(s => {
        const pct = ((s.missingYears / s.totalYears) * 100).toFixed(1);
        const color = pct > 20 ? 'var(--accent-heating)' : (pct > 5 ? 'var(--accent-amber)' : 'var(--accent-green)');
        missingHtml += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 6px 10px; font-family: var(--font-body);">${s.country}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${s.totalYears}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${s.missingYears}</td>
                <td style="padding: 6px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: ${color};">${pct}%</td>
            </tr>
        `;
    });
    document.getElementById('dq-missing-tbody').innerHTML = missingHtml;
}


// ============================================================
// DECADE ANALYSIS (PHASE 5)
// ============================================================
function initializeDecadeAnalysis() {
    const geoType = document.getElementById('da-geo-type');
    const geoValueGroup = document.getElementById('da-geo-value-group');
    const geoValue = document.getElementById('da-geo-value');
    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('da-analyze-btn') || !document.getElementById('da-tbody')) return;

    geoType.addEventListener('change', () => {
        geoValue.innerHTML = '';
        if (geoType.value === 'global') {
            geoValueGroup.style.display = 'none';
        } else if (geoType.value === 'continent') {
            geoValueGroup.style.display = 'block';
            const continents = [...new Set(continentData.map(d => d.continent))].sort();
            continents.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        } else if (geoType.value === 'country') {
            geoValueGroup.style.display = 'block';
            const countries = [...new Set(countryData.map(d => d.country))].sort();
            countries.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        }
    });

    document.getElementById('da-analyze-btn').addEventListener('click', updateDecadeAnalysis);

    geoType.dispatchEvent(new Event('change'));
    updateDecadeAnalysis();
}

function updateDecadeAnalysis() {
    const geoType = document.getElementById('da-geo-type').value;
    const geoValue = document.getElementById('da-geo-value').value;

    let data = [];
    if (geoType === 'global') {
        data = globalData;
    } else if (geoType === 'continent') {
        data = continentData.filter(d => d.continent === geoValue);
    } else if (geoType === 'country') {
        data = countryData.filter(d => d.country === geoValue);
    }

    const validData = data.filter(d => d.anomaly !== null && d.anomaly !== undefined);

    const decades = {};
    validData.forEach(d => {
        const dec = Math.floor(d.year / 10) * 10;
        if (!decades[dec]) decades[dec] = [];
        decades[dec].push(d);
    });

    const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = (arr, m) => arr.reduce((a, b) => a + Math.pow(b - m, 2), 0) / arr.length;

    function calcRate(pts) {
        const n = pts.length;
        if (n < 2) return null;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        pts.forEach(p => {
            sumX += p.year;
            sumY += p.anomaly;
            sumXY += p.year * p.anomaly;
            sumX2 += p.year * p.year;
        });
        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        return slope * 10;
    }

    let html = '';
    Object.keys(decades).sort().forEach(dec => {
        const pts = decades[dec];
        const temperatures = pts.map(d => d.temperature).filter(Number.isFinite);
        const mTemp = temperatures.length ? mean(temperatures).toFixed(3) : 'N/A';
        const mAnom = mean(pts.map(d => d.anomaly));
        const vAnom = variance(pts.map(d => d.anomaly), mAnom).toFixed(3);

        let rate = 'N/A';
        if (pts.length >= 8) {
            const r = calcRate(pts);
            if (r !== null) rate = r.toFixed(3);
        }

        html += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${dec}s</td>
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${pts.length}</td>
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${mTemp}</td>
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: ${mAnom > 0 ? 'var(--accent-heating)' : 'var(--accent-cooling)'};">${mAnom > 0 ? '+' : ''}${mAnom.toFixed(3)}</td>
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${rate}</td>
                <td style="padding: 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${vAnom}</td>
            </tr>
        `;
    });

    document.getElementById('da-tbody').innerHTML = html || '<tr><td colspan="6">No data.</td></tr>';
}

// ============================================================
// ANOMALY HEATMAP (PHASE 6)
// ============================================================
function initializeAnomalyHeatmap() {
    const region = document.getElementById('hm-region');
    const btn = document.getElementById('hm-render-btn');
    if (!region || !btn || !document.getElementById('anomaly-heatmap-chart')) return;
    const continents = [...new Set(continentData.map(d => d.continent))].sort();
    continents.forEach(c => {
        region.innerHTML += `<option value="${c}">${c}</option>`;
    });

    document.getElementById('hm-render-btn').addEventListener('click', updateAnomalyHeatmap);
    updateAnomalyHeatmap();
}

function updateAnomalyHeatmap() {
    const region = document.getElementById('hm-region').value;

    let filteredCountries = countryData.filter(d => d.anomaly !== null && d.anomaly !== undefined);

    const years = [...new Set(filteredCountries.map(d => d.year))].sort();
    const countries = [...new Set(filteredCountries.map(d => d.country))].sort();

    const z = [];
    countries.forEach(c => {
        const row = [];
        const cData = filteredCountries.filter(d => d.country === c);
        const map = {};
        cData.forEach(d => map[d.year] = d.anomaly);

        years.forEach(y => {
            row.push(map[y] !== undefined ? map[y] : null);
        });
        z.push(row);
    });

    const theme = getPlotlyTheme();
    const trace = {
        z: z,
        x: years,
        y: countries,
        type: 'heatmap',
        colorscale: theme.divergingColorscale,
        reversescale: false,
        zmin: -2.5,
        zmax: 2.5,
        colorbar: {
            title: "°C",
            tickfont: { family: theme.fontFamily, color: theme.fontColor },
            titlefont: { family: theme.fontFamily, color: theme.fontColor }
        }
    };

    const layout = {
        margin: { t: 20, r: 20, b: 40, l: 150 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        xaxis: {
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            tickfont: { family: theme.fontFamily, size: 10, color: theme.fontColor }
        }
    };

    Plotly.react('anomaly-heatmap-chart', [trace], layout, { responsive: true });
}

// ============================================================
// CLIMATE VOLATILITY (PHASE 11)
// ============================================================
function initializeClimateVolatility() {
    const geoType = document.getElementById('cv-geo-type');
    const geoValueGroup = document.getElementById('cv-geo-value-group');
    const geoValue = document.getElementById('cv-geo-value');
    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('cv-calc-btn') || !document.getElementById('climate-volatility-chart')) return;

    geoType.addEventListener('change', () => {
        geoValue.innerHTML = '';
        if (geoType.value === 'global') {
            geoValueGroup.style.display = 'none';
        } else if (geoType.value === 'continent') {
            geoValueGroup.style.display = 'block';
            const continents = [...new Set(continentData.map(d => d.continent))].sort();
            continents.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        } else if (geoType.value === 'country') {
            geoValueGroup.style.display = 'block';
            const countries = [...new Set(countryData.map(d => d.country))].sort();
            countries.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        }
    });

    document.getElementById('cv-calc-btn').addEventListener('click', () => updateClimateVolatility());

    geoType.dispatchEvent(new Event('change'));
    updateClimateVolatility();
}

function updateClimateVolatility(filters) {
    if (!filters) {
        const geoType = document.getElementById('cv-geo-type').value;
        const geoValue = document.getElementById('cv-geo-value').value;
        const startYear = parseInt(document.getElementById('cv-start-year').value);
        const endYear = parseInt(document.getElementById('cv-end-year').value);
        filters = { geoType, geoValue, startYear, endYear };
        appliedChartFilters.set(updateClimateVolatility, filters);
    }
    const { geoType, geoValue, startYear, endYear } = filters;

    let data = [];
    if (geoType === 'global') data = globalData;
    else if (geoType === 'continent') data = continentData.filter(d => d.continent === geoValue);
    else if (geoType === 'country') data = countryData.filter(d => d.country === geoValue);

    data = data.filter(d => d.year >= startYear && d.year <= endYear && d.anomaly !== null && d.anomaly !== undefined);

    const years = [];
    const volatility = [];
    let sumVol = 0;

    for (let i = 1; i < data.length; i++) {
        if (data[i].year === data[i - 1].year + 1) {
            const v = Math.abs(data[i].anomaly - data[i - 1].anomaly);
            years.push(data[i].year);
            volatility.push(v);
            sumVol += v;
        }
    }

    const theme = getPlotlyTheme();
    const trace = {
        x: years,
        y: volatility,
        type: 'scatter',
        mode: 'lines',
        line: { color: theme.accentSecondary, width: 2 },
        fill: 'tozeroy',
        fillcolor: theme.accentSecondaryLight
    };

    const layout = {
        margin: { t: 20, r: 20, b: 40, l: 40 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: theme.fontFamily, color: theme.fontColor },
        hoverlabel: { bgcolor: theme.hoverBg, bordercolor: theme.hoverBorder, font: { color: theme.fontColor } },
        xaxis: {
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        },
        yaxis: {
            title: 'YoY Absolute Change (°C)',
            gridcolor: theme.gridColor,
            zerolinecolor: theme.zeroLineColor,
            tickfont: { family: theme.fontFamily, size: 9, color: theme.axisColor }
        }
    };

    Plotly.react('climate-volatility-chart', [trace], layout, { responsive: true });

    const avgVol = volatility.length > 0 ? (sumVol / volatility.length).toFixed(3) : 'N/A';
    const maxVol = volatility.length > 0 ? Math.max(...volatility).toFixed(3) : 'N/A';
    document.getElementById('cv-stats-container').innerHTML = `
        <div class="stat-card" style="flex: 1; min-width: 220px;">
            <div class="kpi-label">Average Volatility</div>
            <div class="kpi-value text-orange" style="font-size: 2rem;">${avgVol}<span class="kpi-unit">°C / yr</span></div>
            <div class="kpi-footer">Inter-annual deviation mean</div>
        </div>
        <div class="stat-card" style="flex: 1; min-width: 220px;">
            <div class="kpi-label">Maximum Volatility</div>
            <div class="kpi-value text-red" style="font-size: 2rem;">${maxVol}<span class="kpi-unit">°C / yr</span></div>
            <div class="kpi-footer">Peak year-over-year jump</div>
        </div>
    `;
}

// ============================================================
// EXTREME ANOMALY DETECTOR (PHASE 12)
// ============================================================
function initializeExtremeAnomalyDetector() {
    const geoType = document.getElementById('ea-geo-type');
    const geoValueGroup = document.getElementById('ea-geo-value-group');
    const geoValue = document.getElementById('ea-geo-value');
    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('ea-detect-btn') || !document.getElementById('ea-tbody')) return;

    geoType.addEventListener('change', () => {
        geoValue.innerHTML = '';
        if (geoType.value === 'global') {
            geoValueGroup.style.display = 'none';
        } else if (geoType.value === 'continent') {
            geoValueGroup.style.display = 'block';
            const continents = [...new Set(continentData.map(d => d.continent))].sort();
            continents.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        } else if (geoType.value === 'country') {
            geoValueGroup.style.display = 'block';
            const countries = [...new Set(countryData.map(d => d.country))].sort();
            countries.forEach(c => {
                geoValue.innerHTML += `<option value="${c}">${c}</option>`;
            });
        }
    });

    document.getElementById('ea-detect-btn').addEventListener('click', updateExtremeAnomalyDetector);

    geoType.dispatchEvent(new Event('change'));
    updateExtremeAnomalyDetector();
}

function updateExtremeAnomalyDetector() {
    const geoType = document.getElementById('ea-geo-type').value;
    const geoValue = document.getElementById('ea-geo-value').value;
    const threshold = parseFloat(document.getElementById('ea-threshold').value);
    const direction = document.getElementById('ea-direction').value;

    let data = [];
    if (geoType === 'global') {
        data = globalData.map(d => ({ ...d, location: 'Global' }));
    } else if (geoType === 'continent') {
        data = continentData.filter(d => d.continent === geoValue).map(d => ({ ...d, location: d.continent }));
    } else if (geoType === 'country') {
        data = countryData.filter(d => d.country === geoValue).map(d => ({ ...d, location: d.country }));
    }

    data = data.filter(d => d.anomaly !== null && d.anomaly !== undefined);

    if (direction === 'hot') data = data.filter(d => d.anomaly > threshold);
    else if (direction === 'cold') data = data.filter(d => d.anomaly < -threshold);
    else data = data.filter(d => Math.abs(d.anomaly) > threshold);

    data.sort((a, b) => Math.abs(b.anomaly) - Math.abs(a.anomaly));

    let html = '';
    data.forEach(d => {
        const color = d.anomaly > 0 ? 'var(--accent-heating)' : 'var(--accent-cooling)';
        const temp = d.temperature !== null && d.temperature !== undefined ? d.temperature.toFixed(3) : 'N/A';
        html += `
            <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 8px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${d.year}</td>
                <td style="padding: 8px 10px; font-family: var(--font-body);">${d.location}</td>
                <td style="padding: 8px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums; color: ${color};">${d.anomaly > 0 ? '+' : ''}${d.anomaly.toFixed(3)}</td>
                <td style="padding: 8px 10px; font-family: var(--font-body); font-variant-numeric: tabular-nums;">${temp}</td>
            </tr>
        `;
    });

    document.getElementById('ea-tbody').innerHTML = html || '<tr><td colspan="4">No extreme events detected.</td></tr>';
}

// ============================================================
// DYNAMIC INSIGHTS (PHASE 13)
// ============================================================
function generateClimateExplorerInsights(data, metric) {
    const list = document.getElementById('ce-insights-list');
    if (!data || data.length === 0) {
        list.innerHTML = '<li>No data available for insights.</li>';
        return;
    }

    const metricKey = metric === 'temp' ? 'temperature' : 'anomaly';
    const validData = data.filter(d => d[metricKey] !== null && d[metricKey] !== undefined);

    if (validData.length === 0) {
        list.innerHTML = '<li>Insufficient data for insights.</li>';
        return;
    }

    const insights = [];
    const vals = validData.map(d => d[metricKey]);

    // 1. Min/Max
    const maxVal = Math.max(...vals);
    const minVal = Math.min(...vals);
    const maxYear = validData.find(d => d[metricKey] === maxVal).year;
    const minYear = validData.find(d => d[metricKey] === minVal).year;

    insights.push(`The highest recorded ${metricKey} was <strong>${maxVal.toFixed(3)} °C</strong> in <strong>${maxYear}</strong>.`);
    insights.push(`The lowest recorded ${metricKey} was <strong>${minVal.toFixed(3)} °C</strong> in <strong>${minYear}</strong>.`);

    // 2. Trend (Recent vs Early half)
    if (validData.length >= 20) {
        const midPoint = Math.floor(validData.length / 2);
        const earlyHalf = validData.slice(0, midPoint);
        const recentHalf = validData.slice(midPoint);

        const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
        const earlyMean = mean(earlyHalf.map(d => d[metricKey]));
        const recentMean = mean(recentHalf.map(d => d[metricKey]));

        const diff = recentMean - earlyMean;
        const trendText = diff > 0 ? `warmer` : `cooler`;

        insights.push(`The recent half of the period (since ${recentHalf[0].year}) is on average <strong>${Math.abs(diff).toFixed(3)} °C ${trendText}</strong> than the early half (${earlyHalf[0].year}-${earlyHalf[earlyHalf.length - 1].year}).`);
    }

    // 3. Volatility (YoY max)
    if (validData.length >= 2) {
        let maxYoY = 0;
        let maxYoYYear = 0;
        for (let i = 1; i < validData.length; i++) {
            if (validData[i].year === validData[i - 1].year + 1) {
                const yoy = Math.abs(validData[i][metricKey] - validData[i - 1][metricKey]);
                if (yoy > maxYoY) {
                    maxYoY = yoy;
                    maxYoYYear = validData[i].year;
                }
            }
        }
        if (maxYoY > 0) {
            insights.push(`The largest year-to-year change occurred in <strong>${maxYoYYear}</strong> with a shift of <strong>${maxYoY.toFixed(3)} °C</strong>.`);
        }
    }

    list.innerHTML = insights.map(i => `<li>${i}</li>`).join('');
}


// ============================================================
// EXPORT (PHASE 14)
// ============================================================
function exportClimateExplorerData() {
    const geoType = document.getElementById('ce-geo-type').value;
    const geoValue = document.getElementById('ce-geo-value').value;
    const { startYear, endYear } = getClimateExplorerYearRange();

    let sourceData = [];
    if (geoType === 'global') {
        sourceData = globalData;
    } else if (geoType === 'continent') {
        sourceData = continentData.filter(d => d.continent === geoValue);
    } else if (geoType === 'country') {
        sourceData = countryData.filter(d => d.country === geoValue);
    }

    const validData = sourceData.filter(d => d.year >= startYear && d.year <= endYear);

    if (validData.length === 0) {
        alert("No data to export.");
        return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";

    // Headers
    const headers = Object.keys(validData[0]);
    csvContent += headers.join(",") + "\r\n";

    // Rows
    validData.forEach(row => {
        const r = headers.map(h => row[h] === null ? "" : row[h]);
        csvContent += r.join(",") + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const locName = geoType === 'global' ? 'Global' : geoValue.replace(/\s+/g, '_');
    link.setAttribute("download", `climate_data_${locName}_${startYear}_${endYear}.csv`);
    document.body.appendChild(link); // Required for FF

    link.click();
    document.body.removeChild(link);
}

// ============================================================
// DYNAMIC THEME REFRESH
// ============================================================

function refreshAllCharts() {
    if (!window.Plotly) return;
    try {
        if (globalData && globalData.length > 0 && document.getElementById("globalChart")) {
            createGlobalChart();
        }
        if (window.__renderWorldMap) {
            window.__renderWorldMap();
        }
        const select = document.getElementById("countrySelect");
        if (select && select.value && document.getElementById("countryChart")) {
            updateCountryChart(select.value);
        }
        if (continentData && continentData.length > 0 && document.getElementById("continentChart")) {
            createContinentChart();
        }
        if (document.getElementById('cp-timeseries-chart')) {
            updateCountryProfile();
        }
        if (document.getElementById('dq-coverage-chart')) {
            updateDataQualityPanel();
        }
        for (const [render, filters] of appliedChartFilters) {
            render(filters);
        }
        if (document.getElementById('anomaly-heatmap-chart')) {
            updateAnomalyHeatmap();
        }
    } catch (err) {
        console.warn("[Plotly Theme Sync]", err);
    }
}

window.addEventListener('themeChanged', () => {
    refreshAllCharts();
});

// START
// ============================================================

loadDashboardData();
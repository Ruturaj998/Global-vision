// ============================================================
// CLIMATE INTELLIGENCE DASHBOARD
// STEP 58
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


// ============================================================
// LOAD ALL DATA
// ============================================================

async function loadDashboardData() {

    try {

        const [
            globalResponse,
            countryResponse,
            continentResponse,
            seasonalResponse,
            seasonalTsResponse,
            summaryResponse
        ] = await Promise.all([

            fetch("climate_data.json"),
            fetch("country_data.json"),
            fetch("continent_data.json"),
            fetch("seasonal_data.json"),
            fetch("seasonal_timeseries.json"),
            fetch("summary_data.json")

        ]);


        globalData = await globalResponse.json();

        countryData = await countryResponse.json();

        continentData = await continentResponse.json();

        seasonalData = await seasonalResponse.json();

        seasonalTsData = await seasonalTsResponse.json();

        summaryData = await summaryResponse.json();


        console.log("Dashboard data loaded.");

        initializeDashboard();

    }

    catch (error) {

        console.error(
            "Dashboard data loading failed:",
            error
        );

        showError(
            "Unable to load dashboard data. " +
            "Make sure the dashboard is running through a local server."
        );

    }

}


// ============================================================
// INITIALIZE
// ============================================================

function initializeDashboard() {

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

    createSeasonChart();

    generateInsights();

    setupTimeline();

    setupNavigation();

}

// ============================================================
// KPI CARDS
// ============================================================

function updateKPIs() {

    document.getElementById("warmingRate")
        .textContent =
        summaryData.global_warming_rate.toFixed(4);

    document.getElementById("rSquared")
        .textContent =
        summaryData.global_r_squared.toFixed(4);

    document.getElementById("acceleration")
        .textContent =
        summaryData.warming_acceleration.toFixed(2);

    document.getElementById("countryCount")
        .textContent =
        summaryData.total_countries;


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

        status.textContent = "ANALYSIS READY";

        dot.style.background = "#22c55e";
        dot.style.boxShadow =
            "none";

    } else {

        status.textContent = "DATA ERROR";

        dot.style.background = "#ef4444";
        dot.style.boxShadow ="none";
    }

}
// ============================================================
// GLOBAL CHART
// ============================================================

function createGlobalChart() {

    const years =
        globalData.map(d => d.year);

    const anomaly =
        globalData.map(d => d.anomaly);

    const movingAverage =
        globalData.map(d => d.moving_average);


    const trace = {

        x: years,

        y: anomaly,

        type: "scatter",

        mode: "lines",

        name: "Temperature Anomaly",

        line: {
            width: 2
        }

    };


    const movingTrace = {

        x: years,

        y: movingAverage,

        type: "scatter",

        mode: "lines",

        name: "5-Year Moving Average",

        line: {
            width: 3
        },

        visible: false

    };


    const layout = chartLayout(
        "Temperature Anomaly (°C)"
    );


    Plotly.newPlot(

        "globalChart",

        [trace, movingTrace],

        layout,

        {
            responsive: true,
            displaylogo: false
        }

    );


    document
        .getElementById("anomalyBtn")
        .onclick = () => {

            showingMovingAverage = false;

            Plotly.restyle(
                "globalChart",
                {
                    visible: [true, false]
                }
            );

        };


    document
        .getElementById("movingBtn")
        .onclick = () => {

            showingMovingAverage = true;

            Plotly.restyle(
                "globalChart",
                {
                    visible: [false, true]
                }
            );

        };

}


// ============================================================
// WORLD MAP
// ============================================================

function createWorldMap() {
    const mapMetric = document.getElementById('mapMetric');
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

        const trace = {
            type: "choropleth",
            locationmode: "country names",
            locations: locations,
            z: values,
            text: hoverText,
            hovertemplate: "%{text}<extra></extra>",
            colorscale: metric === 'anomaly' ? "RdBu" : "Turbo",
            reversescale: metric === 'anomaly' ? true : false,
            colorbar: { title: "°C" },
            marker: { line: { width: 0.4 } }
        };

        if (metric === 'anomaly') {
            trace.zmid = 0; // Center scale at 0 for anomaly
        }

        const layout = {
            paper_bgcolor: "#0a1928",
            plot_bgcolor: "#0a1928",
            font: { color: "#dceaf2" },
            geo: {
                projection: { type: "natural earth" },
                bgcolor: "#0a1928",
                showframe: false,
                showcoastlines: true,
                coastlinecolor: "#315367",
                landcolor: "#10283a",
                oceancolor: "#071522",
                showocean: true
            },
            margin: { l: 0, r: 0, t: 0, b: 0 }
        };

        Plotly.react("worldMap", [trace], layout, { responsive: true, displaylogo: false });
    }

    mapMetric.addEventListener('change', renderMap);
    yearSlider.addEventListener('input', renderMap);

    playPauseBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        if (isPlaying) {
            playPauseBtn.textContent = '⏸ Pause';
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
            playPauseBtn.textContent = '▶ Play';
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


    Plotly.react(

        "countryChart",

        [{

            x: years,

            y: temperatures,

            type: "scatter",

            mode: "lines",

            name: country,

            line: {
                width: 2.5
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


    Plotly.newPlot(

        "continentChart",

        [{

            x: rates,

            y: names,

            type: "bar",

            orientation: "h",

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

function createSeasonChart() {

    const seasons =
        seasonalData.map(
            d => d.season
        );


    const temperatures =
        seasonalData.map(
            d => d.temperature
        );


    const anomalies =
        seasonalData.map(
            d => d.anomaly
        );


    const traces = [

        {

            x: seasons,

            y: temperatures,

            type: "bar",

            name: "Temperature"

        },

        {

            x: seasons,

            y: anomalies,

            type: "bar",

            name: "Anomaly"

        }

    ];


    const layout =
        chartLayout(
            "Temperature / Anomaly (°C)"
        );


    layout.barmode = "group";


    Plotly.newPlot(

        "seasonChart",

        traces,

        layout,

        {
            responsive: true,
            displaylogo: false
        }

    );

}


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


    Plotly.restyle(

        "worldMap",

        {

            locations: [locations],

            z: [values],

            text: [text]

        }

    );

}


// ============================================================
// PLAY ANIMATION
// ============================================================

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

        button.textContent =
            "▶ PLAY";

        return;

    }


    button.textContent =
        "⏸ PAUSE";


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

            icon: "📈",

            title:
                "Strong Long-Term Trend",

            text:
                `The global regression has an R² of ` +
                `${summaryData.global_r_squared.toFixed(4)}, ` +
                `indicating a strong relationship between ` +
                `time and global temperature.`

        },


        {

            icon: "⚡",

            title:
                "Warming Is Accelerating",

            text:
                `The recent warming rate is approximately ` +
                `${summaryData.warming_acceleration.toFixed(2)}× ` +
                `the early-period rate.`

        },


        {

            icon: "🔥",

            title:
                "Warmest Decade",

            text:
                `${summaryData.warmest_decade} recorded the ` +
                `highest decade-average temperature at ` +
                `${summaryData.warmest_decade_temperature.toFixed(3)} °C.`

        },


        {

            icon: "🌡",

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

                <div class="insight-icon">
                    ${insight.icon}
                </div>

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

function chartLayout(yTitle) {

    return {

        paper_bgcolor: "#0a1928",

        plot_bgcolor: "#0a1928",

        font: {

            family: "Inter",

            color: "#cfe0e8"

        },

        margin: {

            l: 55,

            r: 25,

            t: 25,

            b: 45

        },

        xaxis: {

            gridcolor: "#173044",

            zerolinecolor: "#284355",

            tickfont: {
                size: 9
            }

        },

        yaxis: {

            title: yTitle,

            gridcolor: "#173044",

            zerolinecolor: "#284355",

            tickfont: {
                size: 9
            }

        },

        legend: {

            bgcolor: "rgba(0,0,0,0)",

            font: {
                size: 9
            }

        }

    };

}


// ============================================================
// NAVIGATION
// ============================================================

function setupNavigation() {

    const links =
        document.querySelectorAll(
            "nav a"
        );


    links.forEach(link => {

        link.addEventListener(
            "click",
            () => {

                links.forEach(
                    l =>
                        l.classList.remove(
                            "active"
                        )
                );


                link.classList.add(
                    "active"
                );

            }
        );

    });

}


// ============================================================
// ERROR
// ============================================================

function showError(message) {

    const main =
        document.querySelector(
            ".main"
        );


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

    // Initial render
    updateClimateExplorerChart();
}

function updateClimateExplorerChart() {
    const geoType = document.getElementById('ce-geo-type').value;
    const geoValue = document.getElementById('ce-geo-value').value;
    const metric = document.getElementById('ce-metric').value;
    const startYear = parseInt(document.getElementById('ce-start-year').value) || 1750;
    const endYear = parseInt(document.getElementById('ce-end-year').value) || 2015;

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
        document.getElementById('climate-explorer-chart').innerHTML = '<div style="padding: 20px; text-align: center;">No data available for the selected criteria.</div>';
        return;
    }

    const xData = dataToPlot.map(d => d.year);
    let yData = [];
    let yTitle = '';
    let color = '';

    if (metric === 'anomaly') {
        yData = dataToPlot.map(d => d.anomaly);
        yTitle = 'Temperature Anomaly (°C)';
        color = '#ff6b6b';
        title += ' - Temperature Anomaly';
    } else if (metric === 'temperature') {
        yData = dataToPlot.map(d => d.temperature);
        yTitle = 'Absolute Temperature (°C)';
        color = '#4ecdc4';
        title += ' - Absolute Temperature';
    }

    const trace = {
        x: xData,
        y: yData,
        type: 'scatter',
        mode: 'lines+markers',
        name: metric,
        line: { color: color, width: 2 },
        marker: { size: 4 }
    };

    const layout = {
        title: title,
        xaxis: { title: 'Year' },
        yaxis: { title: yTitle },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#e0e0e0' },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.newPlot('climate-explorer-chart', [trace], layout, { responsive: true });
}


// ============================================================
// COUNTRY COMPARISON (PHASE 3)
// ============================================================

function initializeCountryCompare() {
    const countryA = document.getElementById('cc-country-a');
    const countryB = document.getElementById('cc-country-b');
    const compareBtn = document.getElementById('cc-compare-btn');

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

    if(countries.length > 1) {
        countryB.selectedIndex = 1;
    }

    compareBtn.addEventListener('click', updateCountryCompare);
    
    updateCountryCompare();
}

function updateCountryCompare() {
    const cA = document.getElementById('cc-country-a').value;
    const cB = document.getElementById('cc-country-b').value;
    const metric = document.getElementById('cc-metric').value;

    const dataA = countryData.filter(d => d.country === cA).sort((a,b) => a.year - b.year);
    const dataB = countryData.filter(d => d.country === cB).sort((a,b) => a.year - b.year);

    if (dataA.length === 0 || dataB.length === 0) {
        document.getElementById('country-compare-chart').innerHTML = '<div style="padding: 20px; text-align: center;">Insufficient data for comparison.</div>';
        return;
    }

    const yTitle = metric === 'anomaly' ? 'Temperature Anomaly (°C)' : 'Absolute Temperature (°C)';
    
    const traceA = {
        x: dataA.map(d => d.year),
        y: dataA.map(d => metric === 'anomaly' ? d.anomaly : d.temperature),
        type: 'scatter',
        mode: 'lines',
        name: cA,
        line: { color: '#ff6b6b' }
    };

    const traceB = {
        x: dataB.map(d => d.year),
        y: dataB.map(d => metric === 'anomaly' ? d.anomaly : d.temperature),
        type: 'scatter',
        mode: 'lines',
        name: cB,
        line: { color: '#4ecdc4' }
    };

    const layout = {
        title: `Comparison: ${cA} vs ${cB}`,
        xaxis: { title: 'Year' },
        yaxis: { title: yTitle },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#e0e0e0' },
        margin: { t: 40, r: 20, b: 40, l: 60 },
        legend: { x: 0.01, y: 0.99 }
    };

    Plotly.newPlot('country-compare-chart', [traceA, traceB], layout, { responsive: true });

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
            <div style="flex: 1; background: #1a2a3a; padding: 15px; border-radius: 8px;">
                <h3>${countryName}</h3>
                <p><strong>Observation Period:</strong> ${minYear} - ${maxYear}</p>
                <p><strong>Observations:</strong> ${obs}</p>
                <p><strong>Warming Rate:</strong> ${rate}</p>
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
    document.getElementById('wc-compare-btn').addEventListener('click', updateWhatChanged);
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
    const mean = arr => arr.reduce((a,b) => a+b, 0) / arr.length;
    const variance = (arr, m) => arr.reduce((a,b) => a + Math.pow(b - m, 2), 0) / arr.length;
    
    // We only have global_annual data mapped (mostly anomaly and moving average)
    // Wait, globalData originally might not have absolute temperature. Let's check.
    // If it only has anomaly, we calculate anomaly differences.
    
    const anomA = periodA.map(d => d.anomaly);
    const anomB = periodB.map(d => d.anomaly);
    
    const meanAnomA = mean(anomA);
    const meanAnomB = mean(anomB);
    const diffAnom = meanAnomB - meanAnomA;
    
    const varAnomA = variance(anomA, meanAnomA);
    const varAnomB = variance(anomB, meanAnomB);
    const varChange = varAnomB - varAnomA;

    // Linear regression for warming rate (slope)

    let decadeHtml = '';
    Object.keys(decades).sort().reverse().forEach(dec => {
        const decData = decades[dec];
        const mAnom = mean(decData.map(d => d.anomaly)).toFixed(3);
        let rate = 'N/A';
        if (decData.length >= 8) {
            const r = calcRate(decData);
            if (r !== null) rate = r.toFixed(3);
        }
        decadeHtml += `
            <tr style="border-bottom: 1px solid #1a2a3a;">
                <td style="padding: 5px;">${dec}s</td>
                <td style="padding: 5px; color: ${mAnom > 0 ? '#ff7c7c' : '#7cb3ff'};">${mAnom > 0 ? '+' : ''}${mAnom}</td>
                <td style="padding: 5px;">${rate}</td>
            </tr>
        `;
    });
    document.getElementById('cp-decade-tbody').innerHTML = decadeHtml || '<tr><td colspan="3">No data.</td></tr>';

    // 3. Top 10 Extremes
    const extremes = [...validData].sort((a, b) => Math.abs(b.anomaly) - Math.abs(a.anomaly)).slice(0, 10);
    let extremeHtml = '';
    extremes.forEach(d => {
        const color = d.anomaly > 0 ? '#ff7c7c' : '#7cb3ff';
        extremeHtml += `
            <tr style="border-bottom: 1px solid #1a2a3a;">
                <td style="padding: 5px;">${d.year}</td>
                <td style="padding: 5px; color: ${color};">${d.anomaly > 0 ? '+' : ''}${d.anomaly.toFixed(3)}</td>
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
        document.getElementById('cp-missing-summary').innerHTML = `<strong>${missing}</strong> missing years (${pct}% of period ${data[0].year}-${data[data.length-1].year}).`;
        
        // Group consecutive missing years
        const groups = [];
        let start = missingYears[0];
        let end = missingYears[0];
        for(let i=1; i<missingYears.length; i++) {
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
    renderBtn.addEventListener('click', updateStatisticalDistribution);
    updateStatisticalDistribution();
}

function updateStatisticalDistribution() {
    const geoType = document.getElementById('sd-geo-type').value;
    const geoValue = document.getElementById('sd-geo-value').value;
    const p1Start = parseInt(document.getElementById('sd-period1-start').value);
    const p1End = parseInt(document.getElementById('sd-period1-end').value);
    const p2Start = parseInt(document.getElementById('sd-period2-start').value);
    const p2End = parseInt(document.getElementById('sd-period2-end').value);
    const plotType = document.getElementById('sd-plot-type').value;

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
    
    if (p1Data.length === 0 && p2Data.length === 0) {
        document.getElementById('sd-distribution-chart').innerHTML = '<div style="padding: 20px; text-align: center;">No anomaly data available for both periods.</div>';
        return;
    }

    let traces = [];
    if (plotType === 'histogram') {
        if (p1Data.length > 0) {
            traces.push({
                x: p1Data,
                type: 'histogram',
                name: `Period 1 (${p1Start}-${p1End})`,
                opacity: 0.7,
                marker: { color: '#7cb3ff' }
            });
        }
        if (p2Data.length > 0) {
            traces.push({
                x: p2Data,
                type: 'histogram',
                name: `Period 2 (${p2Start}-${p2End})`,
                opacity: 0.7,
                marker: { color: '#ff7c7c' }
            });
        }
    } else { // box
        if (p1Data.length > 0) {
            traces.push({
                y: p1Data,
                type: 'box',
                name: `Period 1 (${p1Start}-${p1End})`,
                marker: { color: '#7cb3ff' }
            });
        }
        if (p2Data.length > 0) {
            traces.push({
                y: p2Data,
                type: 'box',
                name: `Period 2 (${p2Start}-${p2End})`,
                marker: { color: '#ff7c7c' }
            });
        }
    }

    const barmode = plotType === 'histogram' ? 'overlay' : 'group';
    const xaxisTitle = plotType === 'histogram' ? 'Anomaly (°C)' : '';
    const yaxisTitle = plotType === 'histogram' ? 'Count' : 'Anomaly (°C)';

    const layout = {
        title: `Anomaly Distribution Shift: ${geoType === 'global' ? 'Global' : geoValue}`,
        barmode: barmode,
        xaxis: { title: xaxisTitle },
        yaxis: { title: yaxisTitle },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#e0e0e0' },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.newPlot('sd-distribution-chart', traces, layout, { responsive: true });
}


// ============================================================
// SEASONAL CLIMATE EXPLORER (PHASE 11)
// ============================================================

function initializeSeasonalClimateExplorer() {
    const renderBtn = document.getElementById('se-render-btn');
    renderBtn.addEventListener('click', updateSeasonalClimateExplorer);
    updateSeasonalClimateExplorer();
}

function updateSeasonalClimateExplorer() {
    const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'];
    const selectedSeasons = seasons.filter(s => document.getElementById(`se-chk-${s.toLowerCase()}`).checked);

    if (selectedSeasons.length === 0) {
        document.getElementById('se-seasonal-chart').innerHTML = '<div style="padding: 20px; text-align: center;">Please select at least one season.</div>';
        document.getElementById('se-stats-container').innerHTML = '';
        return;
    }

    if (!window.seasonalTsData || window.seasonalTsData.length === 0) {
        document.getElementById('se-seasonal-chart').innerHTML = '<div style="padding: 20px; text-align: center;">Seasonal time series data is not available. Please run the data pipeline.</div>';
        return;
    }

    const traces = [];
    const colors = {
        'Winter': '#7cb3ff', // blue
        'Spring': '#81c784', // green
        'Summer': '#ff7c7c', // red
        'Autumn': '#ffb74d'  // orange
    };

    let statsHtml = '';

    const mean = arr => arr.reduce((a,b) => a+b, 0) / arr.length;
    function calcRate(x, y) {
        const xMean = mean(x);
        const yMean = mean(y);
        let num = 0, den = 0;
        for(let i=0; i<x.length; i++){
            num += (x[i] - xMean) * (y[i] - yMean);
            den += Math.pow(x[i] - xMean, 2);
        }
        if (den === 0) return null;
        return (num / den) * 10;
    }

    selectedSeasons.forEach(season => {
        const data = seasonalTsData.filter(d => d.season === season && d.anomaly !== null && d.anomaly !== undefined).sort((a,b) => a.year - b.year);
        
        if (data.length === 0) return;

        const x = data.map(d => d.year);
        const y = data.map(d => d.anomaly);

        traces.push({
            x: x,
            y: y,
            mode: 'lines',
            name: season,
            line: { color: colors[season] }
        });

        // Add trendline
        const rate = calcRate(x, y);
        if (rate !== null) {
            const xMean = mean(x);
            const yMean = mean(y);
            const intercept = yMean - (rate/10) * xMean;
            const yFit = x.map(xi => intercept + (rate/10) * xi);
            
            traces.push({
                x: x,
                y: yFit,
                mode: 'lines',
                name: `${season} Trend`,
                line: { color: colors[season], dash: 'dot', width: 2 },
                hoverinfo: 'skip'
            });

            statsHtml += `
                <div class="stat-box" style="flex: 1; min-width: 150px; border-left: 4px solid ${colors[season]};">
                    <h4>${season} Warming Rate</h4>
                    <div class="stat-value" style="color: ${rate > 0 ? '#ff7c7c' : '#7cb3ff'}">${rate > 0 ? '+' : ''}${rate.toFixed(3)} °C/dec</div>
                </div>
            `;
        }
    });

    const layout = {
        title: `Global Seasonal Temperature Anomalies`,
        xaxis: { title: 'Year' },
        yaxis: { title: 'Anomaly (°C)' },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#e0e0e0' },
        margin: { t: 40, r: 20, b: 40, l: 60 }
    };

    Plotly.newPlot('se-seasonal-chart', traces, layout, { responsive: true });
    
    document.getElementById('se-stats-container').innerHTML = statsHtml;
}


// ============================================================
// DATA QUALITY PANEL (PHASE 12)
// ============================================================

function initializeDataQualityPanel() {
    const renderBtn = document.getElementById('dq-render-btn');
    renderBtn.addEventListener('click', updateDataQualityPanel);
    // Initial run not strictly required but helpful
    updateDataQualityPanel();
}

function updateDataQualityPanel() {
    if (!window.countryData || countryData.length === 0) return;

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
    for(let y=minYear; y<=maxYear; y++) {
        years.push(y);
        counts.push(yearCoverage[y] || 0);
    }

    const trace1 = {
        x: years,
        y: counts,
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        name: 'Countries with Data',
        line: { color: '#81c784' }
    };
    const layout1 = {
        margin: { t: 20, r: 20, b: 40, l: 40 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: '#e0e0e0' },
        yaxis: { title: 'Count' }
    };
    Plotly.newPlot('dq-coverage-chart', [trace1], layout1, { responsive: true });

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
    statsArray.sort((a,b) => (a.firstYear || 0) - (b.firstYear || 0));
    let startHtml = '';
    statsArray.forEach(s => {
        startHtml += `
            <tr style="border-bottom: 1px solid #1a2a3a;">
                <td style="padding: 5px;">${s.country}</td>
                <td style="padding: 5px;">${s.firstYear || 'No Data'}</td>
            </tr>
        `;
    });
    document.getElementById('dq-start-tbody').innerHTML = startHtml;

    // Missing Data Table (sort by % missing descending)
    statsArray.sort((a,b) => {
        const pA = a.missingYears / a.totalYears;
        const pB = b.missingYears / b.totalYears;
        return pB - pA;
    });
    let missingHtml = '';
    statsArray.forEach(s => {
        const pct = ((s.missingYears / s.totalYears) * 100).toFixed(1);
        const color = pct > 20 ? '#ff7c7c' : (pct > 5 ? '#ffb74d' : '#81c784');
        missingHtml += `
            <tr style="border-bottom: 1px solid #1a2a3a;">
                <td style="padding: 5px;">${s.country}</td>
                <td style="padding: 5px;">${s.totalYears}</td>
                <td style="padding: 5px;">${s.missingYears}</td>
                <td style="padding: 5px; color: ${color};">${pct}%</td>
            </tr>
        `;
    });
    document.getElementById('dq-missing-tbody').innerHTML = missingHtml;
}


// ============================================================
// DYNAMIC INSIGHTS (PHASE 13)
// ============================================================
function generateInsights(data, metric) {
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
        
        const mean = arr => arr.reduce((a,b) => a+b, 0) / arr.length;
        const earlyMean = mean(earlyHalf.map(d => d[metricKey]));
        const recentMean = mean(recentHalf.map(d => d[metricKey]));
        
        const diff = recentMean - earlyMean;
        const trendText = diff > 0 ? `warmer` : `cooler`;
        
        insights.push(`The recent half of the period (since ${recentHalf[0].year}) is on average <strong>${Math.abs(diff).toFixed(3)} °C ${trendText}</strong> than the early half (${earlyHalf[0].year}-${earlyHalf[earlyHalf.length-1].year}).`);
    }

    // 3. Volatility (YoY max)
    if (validData.length >= 2) {
        let maxYoY = 0;
        let maxYoYYear = 0;
        for (let i = 1; i < validData.length; i++) {
            if (validData[i].year === validData[i-1].year + 1) {
                const yoy = Math.abs(validData[i][metricKey] - validData[i-1][metricKey]);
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
    const startYear = parseInt(document.getElementById('ce-start-year').value);
    const endYear = parseInt(document.getElementById('ce-end-year').value);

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

// START
// ============================================================

loadDashboardData();
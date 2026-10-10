import re

with open("dashboard/script.js", "r") as f:
    content = f.read()

# 1. Replace loadDashboardData
old_load = """async function loadDashboardData() {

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

}"""

new_load = """async function loadDashboardData() {
    const loader = document.getElementById("dataStatus");
    if (loader) loader.textContent = "FETCHING DATA...";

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
        if (loader) loader.textContent = "INITIALIZING...";
        initializeDashboard();

    } catch (error) {
        console.error("Dashboard data loading failed:", error);
        showError("Unable to load dashboard data: " + error.message);
        if (loader) loader.textContent = "DATA ERROR";
    }
}"""

content = content.replace(old_load, new_load)

# 2. Add safeInit wrapper and replace initializeDashboard
old_init = """function initializeDashboard() {

    // Safely compute missing metrics if they don't exist
    if (typeof summaryData.warming_acceleration !== 'number') {
        const computeSlope = (pts) => {
            const n = pts.length;
            if (n < 2) return null;
            let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
            pts.forEach(p => { sumX += p.year; sumY += p.anomaly; sumXY += p.year * p.anomaly; sumX2 += p.year * p.year; });
            return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        };
        const early = globalData.filter(d => d.year >= 1900 && d.year <= 1956 && d.anomaly != null);
        const recent = globalData.filter(d => d.year >= 1957 && d.year <= 2013 && d.anomaly != null);
        const slopeEarly = computeSlope(early);
        const slopeRecent = computeSlope(recent);
        summaryData.warming_acceleration = (slopeEarly && slopeRecent && slopeEarly !== 0) ? (slopeRecent / slopeEarly) : NaN;
    }

    if (typeof summaryData.warmest_decade_temperature !== 'number' && summaryData.warmest_decade) {
        const targetDecade = summaryData.warmest_decade;
        const decData = globalData.filter(d => Math.floor(d.year / 10) * 10 === targetDecade && d.anomaly != null);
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

    createSeasonChart();

    generateInsights();

    setupTimeline();

    setupNavigation();

}"""

new_init = """function safeInit(name, initFunc) {
    try {
        initFunc();
    } catch (e) {
        console.error(`Error initializing ${name}:`, e);
    }
}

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

    safeInit('ClimateExplorer', initializeClimateExplorer);
    safeInit('CountryCompare', initializeCountryCompare);
    safeInit('WhatChanged', initializeWhatChanged);
    safeInit('DecadeAnalysis', initializeDecadeAnalysis);
    safeInit('AnomalyHeatmap', initializeAnomalyHeatmap);
    safeInit('ClimateVolatility', initializeClimateVolatility);
    safeInit('ExtremeAnomalyDetector', initializeExtremeAnomalyDetector);
    safeInit('CountryProfile', initializeCountryProfile);
    safeInit('StatisticalDistribution', initializeStatisticalDistribution);
    safeInit('SeasonalClimateExplorer', initializeSeasonalClimateExplorer);
    safeInit('DataQualityPanel', initializeDataQualityPanel);

    safeInit('KPIs', updateKPIs);
    safeInit('DataStatus', updateDataStatus);
    safeInit('GlobalChart', createGlobalChart);
    safeInit('WorldMap', createWorldMap);
    safeInit('CountriesDropdown', populateCountries);
    safeInit('CountryChart', createCountryChart);
    safeInit('ContinentChart', createContinentChart);
    
    // Obsolete SeasonChart removed to avoid errors on non-existent DOM elements
    // safeInit('SeasonChart', createSeasonChart);

    safeInit('Insights', generateInsights);
    safeInit('Timeline', setupTimeline);
    safeInit('Navigation', setupNavigation);
}"""

content = content.replace(old_init, new_init)

with open("dashboard/script.js", "w") as f:
    f.write(content)

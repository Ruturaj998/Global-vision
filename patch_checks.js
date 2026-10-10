const fs = require('fs');

let content = fs.readFileSync('dashboard/script.js', 'utf8');

const replacements = [
    {
        search: `function createGlobalChart() {`,
        replace: `function createGlobalChart() {\n    if (!document.getElementById('globalChart')) return;`
    },
    {
        search: `function createWorldMap() {\n    const mapMetric = document.getElementById('mapMetric');`,
        replace: `function createWorldMap() {\n    const mapMetric = document.getElementById('mapMetric');\n    if (!mapMetric || !document.getElementById('worldMap')) return;`
    },
    {
        search: `function populateCountries() {\n\n    const select =\n        document.getElementById(\n            "countrySelect"\n        );`,
        replace: `function populateCountries() {\n\n    const select =\n        document.getElementById(\n            "countrySelect"\n        );\n    if (!select) return;`
    },
    {
        search: `function createCountryChart() {`,
        replace: `function createCountryChart() {\n    if (!document.getElementById('countryChart')) return;`
    },
    {
        search: `function createContinentChart() {`,
        replace: `function createContinentChart() {\n    if (!document.getElementById('continentChart')) return;`
    },
    {
        search: `function setupTimeline() {\n\n    const slider =\n        document.getElementById(\n            "yearSlider"\n        );\n\n    const yearLabel =\n        document.getElementById(\n            "selectedYear"\n        );`,
        replace: `function setupTimeline() {\n\n    const slider =\n        document.getElementById(\n            "yearSlider"\n        );\n\n    const yearLabel =\n        document.getElementById(\n            "selectedYear"\n        );\n    if (!slider || !yearLabel || !document.getElementById('playBtn')) return;`
    },
    {
        search: `function generateInsights() {\n\n    const container =\n        document.getElementById(\n            "insightsContainer"\n        );`,
        replace: `function generateInsights() {\n\n    const container =\n        document.getElementById(\n            "insightsContainer"\n        );\n    if (!container) return;`
    },
    {
        search: `function initializeClimateExplorer() {\n    const geoType = document.getElementById('ce-geo-type');\n    const geoValueGroup = document.getElementById('ce-geo-value-group');\n    const geoValue = document.getElementById('ce-geo-value');\n    const applyBtn = document.getElementById('ce-apply-btn');`,
        replace: `function initializeClimateExplorer() {\n    const geoType = document.getElementById('ce-geo-type');\n    const geoValueGroup = document.getElementById('ce-geo-value-group');\n    const geoValue = document.getElementById('ce-geo-value');\n    const applyBtn = document.getElementById('ce-apply-btn');\n    if (!geoType || !geoValueGroup || !geoValue || !applyBtn || !document.getElementById('climate-explorer-chart')) return;`
    },
    {
        search: `function initializeCountryCompare() {\n    const countryA = document.getElementById('cc-country-a');\n    const countryB = document.getElementById('cc-country-b');\n    const compareBtn = document.getElementById('cc-compare-btn');`,
        replace: `function initializeCountryCompare() {\n    const countryA = document.getElementById('cc-country-a');\n    const countryB = document.getElementById('cc-country-b');\n    const compareBtn = document.getElementById('cc-compare-btn');\n    if (!countryA || !countryB || !compareBtn || !document.getElementById('country-compare-chart')) return;`
    },
    {
        search: `function initializeWhatChanged() {\n    document.getElementById('wc-compare-btn').addEventListener('click', updateWhatChanged);`,
        replace: `function initializeWhatChanged() {\n    const btn = document.getElementById('wc-compare-btn');\n    if (!btn || !document.getElementById('wc-results')) return;\n    btn.addEventListener('click', updateWhatChanged);`
    },
    {
        search: `function initializeDecadeAnalysis() {\n    const geoType = document.getElementById('da-geo-type');\n    const geoValueGroup = document.getElementById('da-geo-value-group');\n    const geoValue = document.getElementById('da-geo-value');`,
        replace: `function initializeDecadeAnalysis() {\n    const geoType = document.getElementById('da-geo-type');\n    const geoValueGroup = document.getElementById('da-geo-value-group');\n    const geoValue = document.getElementById('da-geo-value');\n    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('da-analyze-btn') || !document.getElementById('da-tbody')) return;`
    },
    {
        search: `function initializeAnomalyHeatmap() {\n    const region = document.getElementById('hm-region');`,
        replace: `function initializeAnomalyHeatmap() {\n    const region = document.getElementById('hm-region');\n    const btn = document.getElementById('hm-render-btn');\n    if (!region || !btn || !document.getElementById('anomaly-heatmap-chart')) return;`
    },
    {
        search: `function initializeClimateVolatility() {\n    const geoType = document.getElementById('cv-geo-type');\n    const geoValueGroup = document.getElementById('cv-geo-value-group');\n    const geoValue = document.getElementById('cv-geo-value');`,
        replace: `function initializeClimateVolatility() {\n    const geoType = document.getElementById('cv-geo-type');\n    const geoValueGroup = document.getElementById('cv-geo-value-group');\n    const geoValue = document.getElementById('cv-geo-value');\n    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('cv-calc-btn') || !document.getElementById('climate-volatility-chart')) return;`
    },
    {
        search: `function initializeExtremeAnomalyDetector() {\n    const geoType = document.getElementById('ea-geo-type');\n    const geoValueGroup = document.getElementById('ea-geo-value-group');\n    const geoValue = document.getElementById('ea-geo-value');`,
        replace: `function initializeExtremeAnomalyDetector() {\n    const geoType = document.getElementById('ea-geo-type');\n    const geoValueGroup = document.getElementById('ea-geo-value-group');\n    const geoValue = document.getElementById('ea-geo-value');\n    if (!geoType || !geoValueGroup || !geoValue || !document.getElementById('ea-detect-btn') || !document.getElementById('ea-tbody')) return;`
    },
    {
        search: `function initializeCountryProfile() {\n    const cpCountry = document.getElementById('cp-country');`,
        replace: `function initializeCountryProfile() {\n    const cpCountry = document.getElementById('cp-country');\n    if (!cpCountry || !document.getElementById('cp-timeseries-chart')) return;`
    },
    {
        search: `function initializeStatisticalDistribution() {\n    const geoType = document.getElementById('sd-geo-type');\n    const geoValueGroup = document.getElementById('sd-geo-value-group');\n    const geoValue = document.getElementById('sd-geo-value');\n    const renderBtn = document.getElementById('sd-render-btn');`,
        replace: `function initializeStatisticalDistribution() {\n    const geoType = document.getElementById('sd-geo-type');\n    const geoValueGroup = document.getElementById('sd-geo-value-group');\n    const geoValue = document.getElementById('sd-geo-value');\n    const renderBtn = document.getElementById('sd-render-btn');\n    if (!geoType || !geoValueGroup || !geoValue || !renderBtn || !document.getElementById('sd-distribution-chart')) return;`
    },
    {
        search: `function initializeSeasonalClimateExplorer() {\n    const renderBtn = document.getElementById('se-render-btn');`,
        replace: `function initializeSeasonalClimateExplorer() {\n    const renderBtn = document.getElementById('se-render-btn');\n    if (!renderBtn || !document.getElementById('se-seasonal-chart')) return;`
    },
    {
        search: `function initializeDataQualityPanel() {\n    const renderBtn = document.getElementById('dq-render-btn');`,
        replace: `function initializeDataQualityPanel() {\n    const renderBtn = document.getElementById('dq-render-btn');\n    if (!renderBtn || !document.getElementById('dq-coverage-chart')) return;`
    },
    {
        search: `    createSeasonChart();`,
        replace: `    // createSeasonChart();`
    }
];

let changedCount = 0;
for (const r of replacements) {
    if (content.includes(r.search)) {
        content = content.replace(r.search, r.replace);
        changedCount++;
    } else {
        console.warn('Could not find:', r.search.substring(0, 50));
    }
}

console.log(`Replaced ${changedCount}/${replacements.length} locations`);
fs.writeFileSync('dashboard/script.js', content, 'utf8');

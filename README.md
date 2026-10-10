# Global Vision

An interactive, responsive dashboard and data pipeline for analyzing global land temperature trends, anomalies, and statistical shifts from 1750 to 2015. 

The project consists of a Python-based ETL pipeline that cleans, validates, and models historical climate data, and a static HTML/JS dashboard powered by Plotly that allows interactive exploration without requiring a live backend.

## Features

1. **Climate Explorer**: Interactive line charts of absolute temperatures and anomalies for Global, Continental, and Country levels. Includes interactive trend lines.
2. **Time-Traveling Map**: A choropleth map that animates global temperature anomalies year-by-year or by decade.
3. **Country / Period Comparison**: Side-by-side comparative analysis of two geographies with dynamically calculated temperature differences.
4. **Decade Analysis**: Aggregated warming trends grouped by decade to smooth inter-annual variability and highlight long-term shifts.
5. **Volatility Analysis**: Tracking of the standard deviation and variance of temperatures within decades to measure climate destabilization.
6. **Extreme Anomaly Detector**: Identification and plotting of outlier years (e.g., beyond 2 standard deviations) to highlight extreme weather years.
7. **Country Profiles**: Deep-dive statistical summaries for individual nations, including their warmest/coldest years and overall warming rate.
8. **Statistical Distribution Shift**: Box plots and histograms comparing the distribution of temperature anomalies between two distinct time periods. Dynamically calculates and displays Regression Statistics (Slope, R², P-value approximation).
9. **Seasonal Climate Explorer**: Analysis of warming trends broken down by meteorological seasons (Winter, Spring, Summer, Autumn).
10. **Data Quality Panel**: Transparency into the dataset, highlighting missing data, interpolation impacts, and confidence metrics per country.
11. **CSV Export**: Ability to download the current view's dataset into a CSV file for local scientific use.

## Project Structure

```
├── data/
│   └── raw/
│       └── global_temperature.csv      # Raw Berkeley Earth temperature dataset
├── notebooks/
│   └── climate_eda_cleaned.py          # Master ETL Data Pipeline
├── dashboard/
│   ├── index.html                      # Interactive Plotly Dashboard
│   ├── style.css                       # UI Styling and Layout
│   ├── script.js                       # Frontend UI Logic & Analytics
│   └── *.json                          # Exported structured datasets 
├── outputs/                            # Auto-generated CSV reports & charts
├── requirements.txt                    # Python dependencies
└── README.md
```

## Setup and Execution

### 1. Python Environment (ETL Pipeline)
The data pipeline requires Python 3.9+. Create a virtual environment and install the dependencies:
```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Run the Data Pipeline
To clean the data, generate the JSON datasets, and perform the baseline regressions:
```bash
cd notebooks
python climate_eda_cleaned.py
```
This ensures the `dashboard/*.json` files are freshly generated and statistically valid.

### 3. Run the Dashboard
Since the dashboard fetches local JSON files via the `fetch()` API, you need to serve the directory to prevent CORS errors:
```bash
cd ../dashboard
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your web browser.

## Methodology & Limitations

### Data Cleaning and Validation
- **Duplicate Prevention**: Aggregates average temperatures grouping by strictly unique `(Country, Year)` and `(Country, Year, Season)` tuples.
- **Continent Exclusion**: Ensures geographic aggregate regions (e.g. "Africa", "Asia") present in the raw data's 'Country' column are strictly excluded from country-level datasets to prevent statistical double-counting.
- **Year-over-Year (YoY) Change**: Explicitly calculates differences between *consecutive* observation years only. If there is a gap in data, YoY change is safely omitted rather than comparing disjointed years.
- **Missing Data Handling**: Temperatures are interpolated via linear interpolation limited to 12 months. Any years with less than valid confidence are dropped from aggregations.

### Statistical Validity
- Linear regression models on the backend utilize `scipy.stats.linregress` and frontend dynamic models compute exact Sum of Squares to produce standard R², Sample Size (N), Slope, and Warming Rates per Decade.
- **P-Value Approximations**: Frontend p-values use a student-t distribution approximation via an `erfc` numerical integration polynomial when providing dynamic regression stats. 
- **Causality Warning**: This platform highlights *observational correlations* and *trends*. It does not calculate causal attribution for climate change. All regression models are purely descriptive linear trendlines over time.

## License
MIT License. Dataset derived from the Berkeley Earth Surface Temperature Study.

### 4. Run via Docker
To serve the dashboard using Docker:

Alternatively, use Docker Compose:

Then navigate to  in your web browser.

### 4. Run via Docker
To serve the dashboard using Docker:
```bash
docker build -t global-vision .
docker run -p 8000:80 global-vision
```
Alternatively, use Docker Compose:
```bash
docker-compose up -d
```
Then navigate to `http://localhost:8000` in your web browser.

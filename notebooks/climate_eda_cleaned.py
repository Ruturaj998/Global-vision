# ---
# jupyter:
#   jupytext:
#     text_representation:
#       extension: .py
#       format_name: percent
#       format_version: '1.3'
#       jupytext_version: 1.19.5
#   kernelspec:
#     display_name: Python 3 (ipykernel)
#     language: python
#     name: python3
# ---

# %% [markdown]
# # 1. Load Dataset
#

# %%
# ============================================================
# STEP 10: LOAD THE CLIMATE DATASET
# ============================================================

import pandas as pd

# Location of our dataset
DATA_PATH = "../data/raw/global_temperature.csv"

# Load the CSV file
df = pd.read_csv(DATA_PATH)

print("Dataset loaded successfully!")
print("Rows    :", df.shape[0])
print("Columns :", df.shape[1])

# %%
df.head()

# %%
# ============================================================
# STEP 11.1: DATASET SHAPE
# ============================================================

print("Number of rows    :", df.shape[0])
print("Number of columns :", df.shape[1])

# %%
# ============================================================
# STEP 11.2: COLUMN NAMES
# ============================================================

print("Columns in the dataset:\n")

for column in df.columns:
    print("-", column)

# %%
# ============================================================
# STEP 11.3: DATA TYPES
# ============================================================

print(df.dtypes)

# %%
# ============================================================
# STEP 11.4: DATASET INFORMATION
# ============================================================

df.info()

# %%
# ============================================================
# STEP 11.5: STATISTICAL SUMMARY
# ============================================================

df.describe()

# %% [markdown]
# # 2. Data Quality & Cleaning
#

# %%
# ============================================================
# STEP 12: MISSING VALUE ANALYSIS
# ============================================================

# Count missing values in each column
missing_count = df.isnull().sum()

# Calculate missing percentage
missing_percentage = (df.isnull().mean() * 100).round(2)

# Create a summary table
missing_summary = pd.DataFrame({
    "Missing Values": missing_count,
    "Missing Percentage": missing_percentage
})

# Display the result
missing_summary

# %%
# ============================================================
# STEP 13: DUPLICATE ANALYSIS
# ============================================================

# Count completely duplicated rows
duplicate_count = df.duplicated().sum()

print("Number of duplicate rows:", duplicate_count)

# %%
# ============================================================
# STEP 14: DATE VALIDATION
# ============================================================

# Convert dates temporarily to datetime
date_test = pd.to_datetime(df["dt"], errors="coerce")

# Count invalid dates
invalid_dates = date_test.isna().sum()

print("Invalid dates:", invalid_dates)

# %%
# ============================================================
# STEP 14.2: DATE RANGE
# ============================================================

print("Earliest date:", date_test.min())
print("Latest date  :", date_test.max())

# %%
# ============================================================
# STEP 14.3: CHECK MONTHLY DATA
# ============================================================

# Extract the day from each date
days = date_test.dt.day.value_counts().sort_index()

print("Days present in the dataset:")
print(days)

# %% [markdown]
# # 3. Date & Temperature Preparation
#

# %%
# ============================================================
# STEP 15: DATE CONVERSION AND BASIC FEATURES
# ============================================================

# Convert the dt column from string to datetime
df["dt"] = pd.to_datetime(df["dt"])

# Create Year column
df["Year"] = df["dt"].dt.year

# Create Month column
df["Month"] = df["dt"].dt.month

# Display the first 5 rows
df.head()

# %%
# ============================================================
# STEP 15.1: VERIFY DATE FEATURES
# ============================================================

print("Data type of dt:", df["dt"].dtype)
print("Minimum Year:", df["Year"].min())
print("Maximum Year:", df["Year"].max())

print("\nUnique months:")
print(sorted(df["Month"].unique()))

# %%
# ============================================================
# STEP 16: TEMPERATURE VALIDATION
# ============================================================

# Display basic statistics for AverageTemperature
temperature_stats = df["AverageTemperature"].describe()

print(temperature_stats)

# %%
# ============================================================
# STEP 16.2: CHECK TEMPERATURE RANGE
# ============================================================

print("Minimum temperature:", df["AverageTemperature"].min())
print("Maximum temperature:", df["AverageTemperature"].max())

# %%
# ============================================================
# STEP 16.3: CONFIRM MISSING TEMPERATURES
# ============================================================

missing_temperature = df["AverageTemperature"].isna().sum()

print("Missing temperature values:", missing_temperature)

# %%
# ============================================================
# STEP 16.4: SCREEN FOR EXTREME VALUES
# ============================================================

# Broad screening limits in Celsius.
# These are deliberately wide so we don't remove genuine
# extreme climate observations automatically.

LOW_LIMIT = -60
HIGH_LIMIT = 60

extreme_temperatures = df[
    (df["AverageTemperature"] < LOW_LIMIT) |
    (df["AverageTemperature"] > HIGH_LIMIT)
]

print("Potential extreme temperature records:",
      len(extreme_temperatures))

# %%
# ============================================================
# STEP 17: MISSING TEMPERATURES BY COUNTRY
# ============================================================

missing_by_country = (
    df[df["AverageTemperature"].isna()]
    .groupby("Country")
    .size()
    .sort_values(ascending=False)
)

print("Top 20 countries with missing temperature values:")
print(missing_by_country.head(20))

# %%
# ============================================================
# STEP 17.2: MISSING TEMPERATURE PERCENTAGE BY COUNTRY
# ============================================================

country_missing_summary = (
    df.groupby("Country")["AverageTemperature"]
    .agg(
        Total_Records="size",
        Missing_Records="count"
    )
)

# Convert count of non-missing values into missing values
country_missing_summary["Missing_Records"] = (
    country_missing_summary["Total_Records"]
    - country_missing_summary["Missing_Records"]
)

# Calculate percentage
country_missing_summary["Missing_Percentage"] = (
    country_missing_summary["Missing_Records"]
    / country_missing_summary["Total_Records"]
    * 100
).round(2)

country_missing_summary = country_missing_summary.sort_values(
    "Missing_Percentage",
    ascending=False
)

print(country_missing_summary.head(20))

# %%
# ============================================================
# STEP 18.1: CHECK MISSING VALUES AT START AND END
# ============================================================

# Sort data by country and date
df_sorted = df.sort_values(["Country", "dt"]).copy()

# Get first temperature for every country
first_temperature = (
    df_sorted.groupby("Country")["AverageTemperature"].first()
)

# Get last temperature for every country
last_temperature = (
    df_sorted.groupby("Country")["AverageTemperature"].last()
)

# Count countries with missing first temperature
missing_first = first_temperature.isna().sum()

# Count countries with missing last temperature
missing_last = last_temperature.isna().sum()

print("Countries with missing first temperature:", missing_first)
print("Countries with missing last temperature :", missing_last)

# %%
# ============================================================
# STEP 18.2: CHECK INTERPOLATABLE MISSING VALUES
# ============================================================

interpolatable_missing = 0

# Process each country separately
for country, group in df_sorted.groupby("Country"):

    temperature = group["AverageTemperature"]

    # Interpolate only gaps between existing values
    interpolated = temperature.interpolate(
        method="linear",
        limit_area="inside"
    )

    # Find missing values that can be safely interpolated
    filled = temperature.isna() & interpolated.notna()

    interpolatable_missing += filled.sum()

print(
    "Missing values suitable for interpolation:",
    interpolatable_missing
)

print(
    "Missing values that would remain:",
    df["AverageTemperature"].isna().sum()
    - interpolatable_missing
)

# %% [markdown]
# # 4. Missing Temperature Handling
#

# %%
# ============================================================
# STEP 19.1: CREATE ORIGINAL MISSING VALUE FLAG
# ============================================================

# True means the temperature was originally missing
df["Temperature_Originally_Missing"] = (
    df["AverageTemperature"].isna()
)

print(
    "Originally missing temperatures:",
    df["Temperature_Originally_Missing"].sum()
)

# %%
# ============================================================
# STEP 19.2: INTERPOLATE TEMPERATURE VALUES
# ============================================================

# Sort by country and date
df = df.sort_values(["Country", "dt"]).copy()

# Interpolate missing values only inside existing
# temperature observations for each country
df["AverageTemperature"] = (
    df.groupby("Country")["AverageTemperature"]
    .transform(
        lambda x: x.interpolate(
            method="linear",
            limit=12,
            limit_area="inside"
        )
    )
)

print("Interpolation completed.")

# %%
# ============================================================
# STEP 19.3: VERIFY MISSING TEMPERATURES
# ============================================================

remaining_missing = df["AverageTemperature"].isna().sum()

print("Remaining missing temperatures:", remaining_missing)
print(
    "Temperatures successfully filled:",
    32651 - remaining_missing
)

# %%
# ============================================================
# STEP 20.1: TEMPERATURE UNCERTAINTY ANALYSIS
# ============================================================

print("Temperature Uncertainty Statistics:")
print(df["AverageTemperatureUncertainty"].describe())

# %%
# ============================================================
# STEP 20.2: CHECK MISSING UNCERTAINTY
# ============================================================

missing_uncertainty = df["AverageTemperatureUncertainty"].isna().sum()

print("Missing temperature uncertainty values:", missing_uncertainty)

# %%
# ============================================================
# STEP 20.3: CHECK INVALID UNCERTAINTY VALUES
# ============================================================

negative_uncertainty = (
    df["AverageTemperatureUncertainty"] < 0
).sum()

print("Negative uncertainty values:", negative_uncertainty)

# %%
# ============================================================
# STEP 21.1: CREATE CLEAN DATASET
# ============================================================

# Create a copy so the original df remains available
clean_df = df.copy()

# Remove records where temperature is still missing
# These are the 985 values that could not be safely interpolated.
clean_df = clean_df.dropna(
    subset=["AverageTemperature"]
).copy()

# Reset the row index after removing records
clean_df.reset_index(drop=True, inplace=True)

print("Original rows :", len(df))
print("Cleaned rows  :", len(clean_df))
print(
    "Rows removed  :",
    len(df) - len(clean_df)
)

# %%
# ============================================================
# STEP 21.2: VERIFY CLEAN TEMPERATURE DATA
# ============================================================

print(
    "Missing AverageTemperature:",
    clean_df["AverageTemperature"].isna().sum()
)

print(
    "Missing Temperature Uncertainty:",
    clean_df["AverageTemperatureUncertainty"].isna().sum()
)

# %%
# ============================================================
# STEP 21.3: FINAL BASIC CHECK
# ============================================================

print("Clean dataset shape:", clean_df.shape)

print(clean_df.head())

# %% [markdown]
# # 5. Feature Engineering
#

# %%
# ============================================================
# STEP 22.1: CREATE DECADE
# ============================================================

# Example:
# 1987 → 1980
# 1995 → 1990
# 2012 → 2010

clean_df["Decade"] = (clean_df["Year"] // 10) * 10

print("Decade column created.")

print(
    clean_df[["Year", "Decade"]].head(10)
)


# %%
# ============================================================
# STEP 22.2: CREATE SEASON
# ============================================================

def get_season(month):
    """
    Assign a meteorological season based on month.
    """

    if month in [12, 1, 2]:
        return "Winter"

    elif month in [3, 4, 5]:
        return "Spring"

    elif month in [6, 7, 8]:
        return "Summer"

    else:
        return "Autumn"


clean_df["Season"] = clean_df["Month"].apply(get_season)

print("Season column created.")

print(
    clean_df[["Month", "Season"]].head(15)
)

# %%
# ============================================================
# STEP 22.3: CALCULATE TEMPERATURE ANOMALY
# ============================================================

# Define the climatological baseline period
BASELINE_START = 1951
BASELINE_END = 1980

# Calculate the average temperature for each country
# during the baseline period.
baseline_temperature = (
    clean_df[
        (clean_df["Year"] >= BASELINE_START) &
        (clean_df["Year"] <= BASELINE_END)
    ]
    .groupby("Country")["AverageTemperature"]
    .mean()
)

# Calculate anomaly relative to each country's baseline
clean_df["Temperature_Anomaly"] = (
    clean_df["AverageTemperature"]
    - clean_df["Country"].map(baseline_temperature)
)

print("Temperature anomaly calculated.")

print(
    clean_df[
        [
            "Country",
            "Year",
            "AverageTemperature",
            "Temperature_Anomaly"
        ]
    ].head(10)
)

# %%
# ============================================================
# STEP 22.4: CHECK ANOMALY VALUES
# ============================================================

print(
    "Missing temperature anomalies:",
    clean_df["Temperature_Anomaly"].isna().sum()
)

# %%
# ============================================================
# STEP 23.1: ANNUAL COUNTRY TEMPERATURE
# ============================================================

# Calculate the average temperature for each country and year
annual_country = (
    clean_df
    .groupby(["Country", "Year"], as_index=False)
    .agg(
        AverageTemperature=("AverageTemperature", "mean"),
        Temperature_Anomaly=("Temperature_Anomaly", "mean")
    )
)

print("Annual country dataset created.")

print(annual_country.head(10))

# %%
# ============================================================
# STEP 23.2: YEAR-OVER-YEAR TEMPERATURE CHANGE
# ============================================================

# Sort chronologically for each country
annual_country = annual_country.sort_values(
    ["Country", "Year"]
).copy()

# Calculate temperature change from the previous year
annual_country["YoY_Temperature_Change"] = (
    annual_country
    .groupby("Country")["AverageTemperature"]
    .diff()
)

print("Year-over-Year temperature change calculated.")

print(
    annual_country[
        [
            "Country",
            "Year",
            "AverageTemperature",
            "YoY_Temperature_Change"
        ]
    ].head(15)
)

# %%
# ============================================================
# STEP 23.3: 5-YEAR MOVING AVERAGE
# ============================================================

annual_country["Five_Year_Moving_Average"] = (
    annual_country
    .groupby("Country")["AverageTemperature"]
    .transform(
        lambda x: x.rolling(
            window=5,
            min_periods=5
        ).mean()
    )
)

print("5-year moving average calculated.")

print(
    annual_country.head(10)
)

# %% [markdown]
# # 6. Global Temperature Analysis
#

# %%
# ============================================================
# STEP 24.1: GLOBAL ANNUAL TEMPERATURE
# ============================================================

# Calculate the average temperature and anomaly
# across all countries for each year.
global_annual = (
    annual_country
    .groupby("Year", as_index=False)
    .agg(
        Global_Average_Temperature=("AverageTemperature", "mean"),
        Global_Average_Anomaly=("Temperature_Anomaly", "mean")
    )
)

# Sort chronologically
global_annual = global_annual.sort_values("Year").reset_index(drop=True)

print("Global annual dataset created.")

print(global_annual.head(10))

# %%
# ============================================================
# STEP 24.2: GLOBAL 5-YEAR MOVING AVERAGE
# ============================================================

global_annual["Five_Year_Moving_Average"] = (
    global_annual["Global_Average_Temperature"]
    .rolling(
        window=5,
        min_periods=5
    )
    .mean()
)

print("Global 5-year moving average calculated.")

print(global_annual.head(10))

# %%
# ============================================================
# STEP 24.3: GLOBAL YEAR-OVER-YEAR CHANGE
# ============================================================

global_annual["YoY_Temperature_Change"] = (
    global_annual["Global_Average_Temperature"].diff()
)

print(global_annual.head(10))

# %%
# ============================================================
# STEP 24.4: VERIFY GLOBAL DATASET
# ============================================================

print("Global dataset shape:", global_annual.shape)

print("\nYear range:")
print(
    global_annual["Year"].min(),
    "to",
    global_annual["Year"].max()
)

print("\nMissing values:")
print(global_annual.isna().sum())

# %%
# ============================================================
# STEP 25: GLOBAL TEMPERATURE TREND
# ============================================================

import matplotlib.pyplot as plt

# Create figure
plt.figure(figsize=(14, 6))

# Plot annual global temperature
plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Temperature"],
    label="Annual Average Temperature",
    linewidth=1
)

# Plot 5-year moving average
plt.plot(
    global_annual["Year"],
    global_annual["Five_Year_Moving_Average"],
    label="5-Year Moving Average",
    linewidth=2
)

# Add title and axis labels
plt.title(
    "Global Average Temperature Trend (1743–2013)",
    fontsize=16
)

plt.xlabel("Year", fontsize=12)
plt.ylabel("Average Temperature (°C)", fontsize=12)

# Add legend
plt.legend()

# Add grid
plt.grid(True, alpha=0.3)

# Improve layout
plt.tight_layout()

# Display chart
plt.show()

# %%
# ============================================================
# STEP 25.2: SAVE GLOBAL TEMPERATURE TREND
# ============================================================

FIGURE_PATH = "../outputs/figures/global_temperature_trend.png"

plt.figure(figsize=(14, 6))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Temperature"],
    label="Annual Average Temperature",
    linewidth=1
)

plt.plot(
    global_annual["Year"],
    global_annual["Five_Year_Moving_Average"],
    label="5-Year Moving Average",
    linewidth=2
)

plt.title(
    "Global Average Temperature Trend (1743–2013)",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Average Temperature (°C)")

plt.legend()
plt.grid(True, alpha=0.3)
plt.tight_layout()

plt.savefig(
    FIGURE_PATH,
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print("Figure saved to:")
print(FIGURE_PATH)

# %% [markdown]
# # 7. Temperature Anomalies
#

# %%
# ============================================================
# STEP 26: GLOBAL TEMPERATURE ANOMALY
# ============================================================

import matplotlib.pyplot as plt

# Create figure
plt.figure(figsize=(14, 6))

# Plot annual temperature anomaly
plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Anomaly"],
    linewidth=1.2,
    label="Annual Temperature Anomaly"
)

# Add zero reference line
plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1,
    label="Baseline (0°C)"
)

# Title
plt.title(
    "Global Temperature Anomaly (Relative to 1951–1980)",
    fontsize=16
)

# Labels
plt.xlabel("Year", fontsize=12)
plt.ylabel("Temperature Anomaly (°C)", fontsize=12)

# Legend
plt.legend()

# Grid
plt.grid(True, alpha=0.3)

# Layout
plt.tight_layout()

# Display
plt.show()

# %%
# ============================================================
# STEP 26.2: FIND EXTREME ANOMALY YEARS
# ============================================================

# Find year with highest anomaly
highest_anomaly_row = global_annual.loc[
    global_annual["Global_Average_Anomaly"].idxmax()
]

# Find year with lowest anomaly
lowest_anomaly_row = global_annual.loc[
    global_annual["Global_Average_Anomaly"].idxmin()
]

print(
    "Highest anomaly year:",
    int(highest_anomaly_row["Year"])
)

print(
    "Highest anomaly:",
    round(
        highest_anomaly_row["Global_Average_Anomaly"],
        3
    ),
    "°C"
)

print()

print(
    "Lowest anomaly year:",
    int(lowest_anomaly_row["Year"])
)

print(
    "Lowest anomaly:",
    round(
        lowest_anomaly_row["Global_Average_Anomaly"],
        3
    ),
    "°C"
)

# %%
# ============================================================
# STEP 26.3: SAVE ANOMALY FIGURE
# ============================================================

FIGURE_PATH = "../outputs/figures/global_temperature_anomaly.png"

plt.figure(figsize=(14, 6))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Anomaly"],
    linewidth=1.2,
    label="Annual Temperature Anomaly"
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1,
    label="Baseline (0°C)"
)

plt.title(
    "Global Temperature Anomaly (Relative to 1951–1980)",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Temperature Anomaly (°C)")

plt.legend()
plt.grid(True, alpha=0.3)
plt.tight_layout()

plt.savefig(
    FIGURE_PATH,
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print("Figure saved to:", FIGURE_PATH)

# %% [markdown]
# # 8. Decade Analysis
#

# %%
# ============================================================
# STEP 27.1: DECADE-LEVEL ANALYSIS
# ============================================================

decade_summary = (
    clean_df
    .groupby("Decade")
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Average_Anomaly=("Temperature_Anomaly", "mean"),
        Minimum_Temperature=("AverageTemperature", "min"),
        Maximum_Temperature=("AverageTemperature", "max")
    )
    .reset_index()
)

# Sort by decade
decade_summary = decade_summary.sort_values("Decade")

print("Decade summary created.")

print(decade_summary)

# %%
# ============================================================
# STEP 27.2: FIND WARMEST AND COLDEST DECADES
# ============================================================

warmest_decade = decade_summary.loc[
    decade_summary["Average_Temperature"].idxmax()
]

coldest_decade = decade_summary.loc[
    decade_summary["Average_Temperature"].idxmin()
]

print(
    "Warmest decade:",
    int(warmest_decade["Decade"])
)

print(
    "Average temperature:",
    round(warmest_decade["Average_Temperature"], 3),
    "°C"
)

print()

print(
    "Coldest decade:",
    int(coldest_decade["Decade"])
)

print(
    "Average temperature:",
    round(coldest_decade["Average_Temperature"], 3),
    "°C"
)

# %%
# ============================================================
# STEP 27.3: DECADE TEMPERATURE VISUALIZATION
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(
    decade_summary["Decade"],
    decade_summary["Average_Temperature"],
    width=8
)

plt.title(
    "Average Temperature by Decade",
    fontsize=16
)

plt.xlabel("Decade")
plt.ylabel("Average Temperature (°C)")

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()
plt.show()

# %%
# ============================================================
# STEP 27.4: DECADE ANOMALY VISUALIZATION
# ============================================================

plt.figure(figsize=(14, 6))

plt.plot(
    decade_summary["Decade"],
    decade_summary["Average_Anomaly"],
    marker="o",
    linewidth=2
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Average Temperature Anomaly by Decade",
    fontsize=16
)

plt.xlabel("Decade")
plt.ylabel("Average Temperature Anomaly (°C)")

plt.grid(True, alpha=0.3)

plt.tight_layout()
plt.show()

# %%
# ============================================================
# STEP 27.5: SAVE DECADE SUMMARY
# ============================================================

OUTPUT_PATH = "../outputs/reports/decade_summary.csv"

decade_summary.to_csv(
    OUTPUT_PATH,
    index=False
)

print("Decade summary saved to:")
print(OUTPUT_PATH)

# %% [markdown]
# # 9. Country-to-Continent Mapping
#

# %%
# ============================================================
# STEP 28.3: TEST COUNTRY TO CONTINENT MAPPING
# ============================================================

import country_converter as coco

# Get unique country names from our dataset
unique_countries = clean_df["Country"].dropna().unique()

# Convert country names to continent names
country_continents = coco.convert(
    unique_countries,
    to="continent",
    not_found=None
)

# Create a mapping table
continent_mapping = pd.DataFrame({
    "Country": unique_countries,
    "Continent": country_continents
})

# Display the mapping
print(continent_mapping.head(20))

# %%
# ============================================================
# STEP 28.4: CHECK UNMAPPED COUNTRIES
# ============================================================

unmapped_countries = continent_mapping[
    continent_mapping["Continent"].isna()
]

print(
    "Total unique countries/territories:",
    len(continent_mapping)
)

print(
    "Countries/territories successfully mapped:",
    continent_mapping["Continent"].notna().sum()
)

print(
    "Countries/territories NOT mapped:",
    len(unmapped_countries)
)

print("\nUnmapped countries/territories:")

print(unmapped_countries)

# %%
# ============================================================
# STEP 28.5: CLEAN CONTINENT MAPPING
# ============================================================

# Start with the mapping generated in STEP 28.3
continent_mapping_clean = continent_mapping.copy()

# ------------------------------------------------------------
# Fix "America" into proper continents
# ------------------------------------------------------------

# North American countries/territories
north_america = [
    "Canada",
    "United States",
    "Mexico",
    "Greenland",
    "Bermuda",
    "Bahamas",
    "Barbados",
    "Cuba",
    "Jamaica",
    "Haiti",
    "Dominican Republic",
    "Puerto Rico",
    "Virgin Islands",
    "Guadeloupe",
    "Martinique",
    "Saint Pierre And Miquelon",
    "Trinidad And Tobago",
    "Aruba",
    "Curacao",
    "Bonaire, Sint Eustatius And Saba",
    "Cayman Islands",
    "Turks And Caicos Islands",
    "Montserrat",
    "Anguilla",
    "Antigua And Barbuda",
    "Dominica",
    "Grenada",
    "Saint Kitts And Nevis",
    "Saint Lucia",
    "Saint Vincent And The Grenadines"
]

# South American countries/territories
south_america = [
    "Argentina",
    "Bolivia",
    "Brazil",
    "Chile",
    "Colombia",
    "Ecuador",
    "Falkland Islands",
    "French Guiana",
    "Guyana",
    "Paraguay",
    "Peru",
    "Suriname",
    "Uruguay",
    "Venezuela"
]

# Apply North America
continent_mapping_clean.loc[
    continent_mapping_clean["Country"].isin(north_america),
    "Continent"
] = "North America"

# Apply South America
continent_mapping_clean.loc[
    continent_mapping_clean["Country"].isin(south_america),
    "Continent"
] = "South America"

# ------------------------------------------------------------
# Remove geographic aggregate rows
# ------------------------------------------------------------

aggregate_rows = [
    "Africa",
    "Asia",
    "Europe",
    "North America",
    "South America",
    "Oceania"
]

continent_mapping_clean = continent_mapping_clean[
    ~continent_mapping_clean["Country"].isin(aggregate_rows)
].copy()

# ------------------------------------------------------------
# Handle special territories
# ------------------------------------------------------------

special_mapping = {
    "Baker Island": "Oceania",
    "Kingman Reef": "Oceania",
    "Palmyra Atoll": "Oceania",
    "Virgin Islands": "North America"
}

for country, continent in special_mapping.items():
    continent_mapping_clean.loc[
        continent_mapping_clean["Country"] == country,
        "Continent"
    ] = continent

# Display final mapping
print(
    continent_mapping_clean.sort_values("Country").head(30)
)

# %%
# ============================================================
# STEP 28.6: VERIFY CONTINENT MAPPING
# ============================================================

print(
    "Countries/territories in mapping:",
    len(continent_mapping_clean)
)

print("\nContinent distribution:")

print(
    continent_mapping_clean["Continent"]
    .value_counts()
)

# %%
# ============================================================
# STEP 28.7: CHECK FOR INCORRECT AMERICA VALUES
# ============================================================

america_remaining = continent_mapping_clean[
    continent_mapping_clean["Continent"] == "America"
]

print(
    "Countries still classified as 'America':",
    len(america_remaining)
)

if len(america_remaining) > 0:
    print(america_remaining)
else:
    print("No 'America' classifications remain.")

# %%
# ============================================================
# STEP 28.8: FIX REMAINING "AMERICA" CLASSIFICATIONS
# ============================================================

# Countries/territories from Central America
central_america = [
    "Belize",
    "Costa Rica",
    "El Salvador",
    "Guatemala",
    "Honduras",
    "Nicaragua",
    "Panama"
]

# Caribbean countries/territories
caribbean = [
    "Bonaire, Saint Eustatius And Saba",
    "British Virgin Islands",
    "Curaçao",
    "Saint Barthélemy",
    "Saint Martin",
    "Sint Maarten",
    "Turks And Caicas Islands"
]

# Central America is geographically part of North America
continent_mapping_clean.loc[
    continent_mapping_clean["Country"].isin(central_america),
    "Continent"
] = "North America"

# Caribbean is geographically part of North America
continent_mapping_clean.loc[
    continent_mapping_clean["Country"].isin(caribbean),
    "Continent"
] = "North America"

# Falkland Islands are geographically part of South America
continent_mapping_clean.loc[
    continent_mapping_clean["Country"] == "Falkland Islands (Islas Malvinas)",
    "Continent"
] = "South America"

print("Remaining 'America' classifications:")

remaining_america = continent_mapping_clean[
    continent_mapping_clean["Continent"] == "America"
]

print(len(remaining_america))

if len(remaining_america) > 0:
    print(remaining_america)
else:
    print("All ambiguous 'America' classifications have been fixed.")

# %%
# ============================================================
# STEP 28.9: FINAL CONTINENT VERIFICATION
# ============================================================

print("Final continent distribution:")

print(
    continent_mapping_clean["Continent"]
    .value_counts()
)

print("\nRemaining 'America' values:")

print(
    (
        continent_mapping_clean["Continent"] == "America"
    ).sum()
)

# %%
# ============================================================
# STEP 28.10: ADD CONTINENT TO CLEAN DATASET
# ============================================================

# Create a dictionary:
# Country → Continent
country_to_continent = dict(
    zip(
        continent_mapping_clean["Country"],
        continent_mapping_clean["Continent"]
    )
)

# Add continent information to clean_df
clean_df["Continent"] = clean_df["Country"].map(
    country_to_continent
)

print("Continent column added.")

print(
    "Missing continent values:",
    clean_df["Continent"].isna().sum()
)

print(
    clean_df[
        ["Country", "Continent"]
    ].drop_duplicates().head(20)
)

# %%
# ============================================================
# STEP 28.11: REMOVE GEOGRAPHIC AGGREGATE ROWS
# ============================================================

# These are not individual countries.
# They are already aggregated geographic regions.
aggregate_countries = [
    "Africa",
    "Asia",
    "Europe",
    "North America",
    "South America",
    "Oceania",
    "Antarctica"
]

# Count how many records will be removed
aggregate_count = clean_df[
    clean_df["Country"].isin(aggregate_countries)
].shape[0]

print("Aggregate records to remove:", aggregate_count)

# Remove aggregate geographic rows
clean_df = clean_df[
    ~clean_df["Country"].isin(aggregate_countries)
].copy()

# Reset index
clean_df.reset_index(drop=True, inplace=True)

print("Cleaned dataset shape:", clean_df.shape)

# %%
# ============================================================
# STEP 28.12: VERIFY CONTINENT MAPPING AGAIN
# ============================================================

print(
    "Missing continent values:",
    clean_df["Continent"].isna().sum()
)

print("\nContinent distribution:")

print(
    clean_df["Continent"].value_counts()
)

# %%
# ============================================================
# STEP 28.13: FINAL MAPPING CHECK
# ============================================================

missing_continent_countries = (
    clean_df.loc[
        clean_df["Continent"].isna(),
        "Country"
    ]
    .drop_duplicates()
    .tolist()
)

print(
    "Number of countries without continent:",
    len(missing_continent_countries)
)

if missing_continent_countries:
    print("\nCountries requiring investigation:")
    print(missing_continent_countries)
else:
    print("\nAll countries have been successfully mapped!")

# %% [markdown]
# # 10. Regional Analysis
#

# %%
# ============================================================
# STEP 29.1: REGIONAL TEMPERATURE SUMMARY
# ============================================================

regional_summary = (
    clean_df
    .groupby("Continent")
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Average_Anomaly=("Temperature_Anomaly", "mean"),
        Minimum_Temperature=("AverageTemperature", "min"),
        Maximum_Temperature=("AverageTemperature", "max"),
        Number_of_Observations=("AverageTemperature", "count")
    )
    .reset_index()
)

# Sort by average temperature
regional_summary = regional_summary.sort_values(
    "Average_Temperature",
    ascending=False
).reset_index(drop=True)

print("Regional summary created.")

print(regional_summary)

# %%
# ============================================================
# STEP 29.2: ANNUAL REGIONAL TEMPERATURE
# ============================================================

regional_annual = (
    clean_df
    .groupby(["Continent", "Year"])
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Average_Anomaly=("Temperature_Anomaly", "mean")
    )
    .reset_index()
)

# Sort the data
regional_annual = regional_annual.sort_values(
    ["Continent", "Year"]
).reset_index(drop=True)

print("Annual regional dataset created.")

print(regional_annual.head(15))

# %%
# ============================================================
# STEP 29.3: VERIFY REGIONAL DATA
# ============================================================

print(
    "Regional dataset shape:",
    regional_annual.shape
)

print(
    "\nNumber of regions:",
    regional_annual["Continent"].nunique()
)

print(
    "\nRegions:"
)

print(
    regional_annual["Continent"].unique()
)

# %%
# ============================================================
# STEP 30.1: CALCULATE REGIONAL WARMING TRENDS
# ============================================================

from scipy.stats import linregress
import numpy as np
import pandas as pd

regional_trends = []

# Analyze each continent separately
for continent, group in regional_annual.groupby("Continent"):

    # Remove rows with missing temperature values
    group = group.dropna(
        subset=["Average_Temperature"]
    ).sort_values("Year")

    # Need at least 2 observations for regression
    if len(group) < 2:
        continue

    # X = year
    # Y = average temperature
    x = group["Year"].values
    y = group["Average_Temperature"].values

    # Linear regression
    regression = linregress(x, y)

    # Starting and ending temperatures
    start_temperature = y[0]
    end_temperature = y[-1]

    # Total temperature change
    temperature_change = (
        end_temperature - start_temperature
    )

    # Regression slope is °C per year
    warming_rate_per_year = regression.slope

    # Convert to °C per decade
    warming_rate_per_decade = (
        regression.slope * 10
    )

    # Store results
    regional_trends.append({
        "Continent": continent,
        "Start_Year": int(x[0]),
        "End_Year": int(x[-1]),
        "Starting_Temperature": start_temperature,
        "Ending_Temperature": end_temperature,
        "Temperature_Change": temperature_change,
        "Warming_Rate_Per_Year": warming_rate_per_year,
        "Warming_Rate_Per_Decade": warming_rate_per_decade,
        "Trend_Slope": regression.slope,
        "R_Squared": regression.rvalue ** 2,
        "P_Value": regression.pvalue
    })

# Convert results into DataFrame
regional_trends = pd.DataFrame(regional_trends)

# Rank continents by warming rate
regional_trends = regional_trends.sort_values(
    "Warming_Rate_Per_Decade",
    ascending=False
).reset_index(drop=True)

print("Regional warming trends calculated.")

print(regional_trends)

# %%
# ============================================================
# STEP 30.2: STATISTICAL SIGNIFICANCE
# ============================================================

# A common significance threshold is 0.05
SIGNIFICANCE_LEVEL = 0.05

regional_trends["Statistically_Significant"] = (
    regional_trends["P_Value"] < SIGNIFICANCE_LEVEL
)

print(
    regional_trends[
        [
            "Continent",
            "Warming_Rate_Per_Decade",
            "R_Squared",
            "P_Value",
            "Statistically_Significant"
        ]
    ]
)

# %%
# ============================================================
# STEP 30.3: FASTEST AND SLOWEST WARMING REGIONS
# ============================================================

fastest_warming = regional_trends.iloc[0]

slowest_warming = regional_trends.iloc[-1]

print("Fastest warming region:")
print(
    fastest_warming["Continent"]
)

print(
    "Warming rate:",
    round(
        fastest_warming["Warming_Rate_Per_Decade"],
        4
    ),
    "°C per decade"
)

print()

print("Slowest warming region:")
print(
    slowest_warming["Continent"]
)

print(
    "Warming rate:",
    round(
        slowest_warming["Warming_Rate_Per_Decade"],
        4
    ),
    "°C per decade"
)

# %%
# ============================================================
# STEP 31.1: REGIONAL WARMING RATE
# ============================================================

import matplotlib.pyplot as plt

# Sort regions from highest to lowest warming rate
plot_data = regional_trends.sort_values(
    "Warming_Rate_Per_Decade",
    ascending=False
)

plt.figure(figsize=(12, 7))

plt.bar(
    plot_data["Continent"],
    plot_data["Warming_Rate_Per_Decade"]
)

# Zero reference line
plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Estimated Regional Warming Rate",
    fontsize=16
)

plt.xlabel("Continent")
plt.ylabel("Warming Rate (°C per decade)")

plt.xticks(rotation=30)

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 31.2: REGIONAL TEMPERATURE CHANGE
# ============================================================

plot_data = regional_trends.sort_values(
    "Temperature_Change",
    ascending=False
)

plt.figure(figsize=(12, 7))

plt.bar(
    plot_data["Continent"],
    plot_data["Temperature_Change"]
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Temperature Change Across Available Historical Period",
    fontsize=16
)

plt.xlabel("Continent")
plt.ylabel("Temperature Change (°C)")

plt.xticks(rotation=30)

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 31.3: REGIONAL TEMPERATURE TREND LINES
# ============================================================

plt.figure(figsize=(14, 8))

# Plot each continent separately
for continent in regional_annual["Continent"].unique():

    region_data = regional_annual[
        regional_annual["Continent"] == continent
    ]

    plt.plot(
        region_data["Year"],
        region_data["Average_Temperature"],
        linewidth=1.5,
        label=continent
    )

plt.title(
    "Average Temperature Trends by Continent",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Average Temperature (°C)")

plt.legend(
    title="Continent",
    bbox_to_anchor=(1.02, 1),
    loc="upper left"
)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 31.4: SAVE REGIONAL WARMING RESULTS
# ============================================================

OUTPUT_PATH = "../outputs/reports/regional_warming_trends.csv"

regional_trends.to_csv(
    OUTPUT_PATH,
    index=False
)

print("Regional warming results saved to:")
print(OUTPUT_PATH)

# %%
# ============================================================
# STEP 32.1: SELECT COMMON ANALYSIS PERIOD
# ============================================================

COMMON_START_YEAR = 1900
COMMON_END_YEAR = 2013

regional_common = regional_annual[
    (regional_annual["Year"] >= COMMON_START_YEAR) &
    (regional_annual["Year"] <= COMMON_END_YEAR)
].copy()

regional_common = regional_common.sort_values(
    ["Continent", "Year"]
).reset_index(drop=True)

print("Common-period dataset shape:")
print(regional_common.shape)

print("\nYear range:")
print(
    regional_common["Year"].min(),
    "to",
    regional_common["Year"].max()
)

print("\nRecords by continent:")

print(
    regional_common["Continent"].value_counts()
)

# %%
# ============================================================
# STEP 32.2: COMMON-PERIOD REGIONAL REGRESSION
# ============================================================

from scipy.stats import linregress

common_period_trends = []

for continent, group in regional_common.groupby("Continent"):

    # Remove missing temperatures
    group = group.dropna(
        subset=["Average_Temperature"]
    ).sort_values("Year")

    # Need enough observations for a meaningful trend
    if len(group) < 10:
        continue

    x = group["Year"].values
    y = group["Average_Temperature"].values

    # Linear regression
    regression = linregress(x, y)

    # Calculate total change between first and last available year
    temperature_change = y[-1] - y[0]

    common_period_trends.append({
        "Continent": continent,
        "Start_Year": int(x[0]),
        "End_Year": int(x[-1]),
        "Starting_Temperature": y[0],
        "Ending_Temperature": y[-1],
        "Temperature_Change": temperature_change,
        "Warming_Rate_Per_Year": regression.slope,
        "Warming_Rate_Per_Decade": regression.slope * 10,
        "R_Squared": regression.rvalue ** 2,
        "P_Value": regression.pvalue
    })

common_period_trends = pd.DataFrame(
    common_period_trends
)

# Rank from fastest to slowest warming
common_period_trends = common_period_trends.sort_values(
    "Warming_Rate_Per_Decade",
    ascending=False
).reset_index(drop=True)

print(common_period_trends)

# %%
# ============================================================
# STEP 32.3: CHECK COMMON-PERIOD SIGNIFICANCE
# ============================================================

common_period_trends["Statistically_Significant"] = (
    common_period_trends["P_Value"] < 0.05
)

print(
    common_period_trends[
        [
            "Continent",
            "Warming_Rate_Per_Decade",
            "R_Squared",
            "P_Value",
            "Statistically_Significant"
        ]
    ]
)

# %%
# ============================================================
# STEP 32.4: SAVE COMMON-PERIOD RESULTS
# ============================================================

OUTPUT_PATH = "../outputs/reports/common_period_regional_warming.csv"

common_period_trends.to_csv(
    OUTPUT_PATH,
    index=False
)

print("Common-period regional warming results saved to:")
print(OUTPUT_PATH)

# %% [markdown]
# # 11. Country-Level Warming Analysis
#

# %%
# ============================================================
# STEP 33.1: CREATE ANNUAL COUNTRY DATASET
# ============================================================

country_annual = (
    clean_df
    .groupby(["Country", "Year"])
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Average_Anomaly=("Temperature_Anomaly", "mean")
    )
    .reset_index()
)

# Sort the data
country_annual = country_annual.sort_values(
    ["Country", "Year"]
).reset_index(drop=True)

print("Annual country dataset created.")

print(
    "Dataset shape:",
    country_annual.shape
)

print(country_annual.head(20))

# %%
# ============================================================
# STEP 33.2: CHECK COUNTRY DATA COVERAGE
# ============================================================

country_coverage = (
    country_annual
    .groupby("Country")
    .agg(
        Number_of_Years=("Year", "nunique"),
        First_Year=("Year", "min"),
        Last_Year=("Year", "max")
    )
    .reset_index()
)

# Sort by number of available years
country_coverage = country_coverage.sort_values(
    "Number_of_Years",
    ascending=False
)

print("Country coverage:")

print(
    country_coverage.head(20)
)

# %%
# ============================================================
# STEP 33.3: FILTER COUNTRIES WITH SUFFICIENT DATA
# ============================================================

MIN_YEARS = 30

eligible_countries = country_coverage[
    country_coverage["Number_of_Years"] >= MIN_YEARS
]["Country"].tolist()

country_annual_filtered = country_annual[
    country_annual["Country"].isin(eligible_countries)
].copy()

print(
    "Minimum years required:",
    MIN_YEARS
)

print(
    "Total countries:",
    country_coverage["Country"].nunique()
)

print(
    "Countries with sufficient data:",
    len(eligible_countries)
)

print(
    "Filtered dataset shape:",
    country_annual_filtered.shape
)

# %%
# ============================================================
# STEP 34.1: COUNTRY-LEVEL WARMING TRENDS
# ============================================================

from scipy.stats import linregress

country_trends = []

# Analyze each country separately
for country, group in country_annual_filtered.groupby("Country"):

    # Sort by year
    group = group.sort_values("Year")

    # Remove missing temperature values
    group = group.dropna(
        subset=["Average_Temperature"]
    )

    # Make sure enough observations exist
    if len(group) < MIN_YEARS:
        continue

    # X = year
    # Y = average annual temperature
    x = group["Year"].values
    y = group["Average_Temperature"].values

    # Perform linear regression
    regression = linregress(x, y)

    # Starting and ending temperature
    starting_temperature = y[0]
    ending_temperature = y[-1]

    # Total observed change
    temperature_change = (
        ending_temperature - starting_temperature
    )

    # Store results
    country_trends.append({
        "Country": country,
        "Start_Year": int(x[0]),
        "End_Year": int(x[-1]),
        "Starting_Temperature": starting_temperature,
        "Ending_Temperature": ending_temperature,
        "Temperature_Change": temperature_change,
        "Warming_Rate_Per_Year": regression.slope,
        "Warming_Rate_Per_Decade": regression.slope * 10,
        "R_Squared": regression.rvalue ** 2,
        "P_Value": regression.pvalue,
        "Number_of_Years": len(group)
    })

# Convert list to DataFrame
country_trends = pd.DataFrame(country_trends)

# Sort by warming rate
country_trends = country_trends.sort_values(
    "Warming_Rate_Per_Decade",
    ascending=False
).reset_index(drop=True)

print("Country warming trends calculated.")

print(
    "Number of countries analyzed:",
    len(country_trends)
)

print(country_trends.head(20))

# %%
# ============================================================
# STEP 34.2: COUNTRY TREND SIGNIFICANCE
# ============================================================

SIGNIFICANCE_LEVEL = 0.05

country_trends["Statistically_Significant"] = (
    country_trends["P_Value"] < SIGNIFICANCE_LEVEL
)

print(
    "Statistically significant country trends:",
    country_trends[
        "Statistically_Significant"
    ].sum()
)

print(
    "Non-significant country trends:",
    (
        ~country_trends[
            "Statistically_Significant"
        ]
    ).sum()
)

# %%
# ============================================================
# STEP 34.3: TOP 10 FASTEST WARMING COUNTRIES
# ============================================================

top_warming_countries = (
    country_trends
    .sort_values(
        "Warming_Rate_Per_Decade",
        ascending=False
    )
    .head(10)
)

print(
    top_warming_countries[
        [
            "Country",
            "Warming_Rate_Per_Decade",
            "Temperature_Change",
            "R_Squared",
            "P_Value",
            "Number_of_Years"
        ]
    ]
)

# %%
# ============================================================
# STEP 34.4: 10 LOWEST WARMING RATES
# ============================================================

lowest_warming_countries = (
    country_trends
    .sort_values(
        "Warming_Rate_Per_Decade",
        ascending=True
    )
    .head(10)
)

print(
    lowest_warming_countries[
        [
            "Country",
            "Warming_Rate_Per_Decade",
            "Temperature_Change",
            "R_Squared",
            "P_Value",
            "Number_of_Years"
        ]
    ]
)

# %%
# ============================================================
# STEP 34.5: SAVE COUNTRY WARMING RESULTS
# ============================================================

OUTPUT_PATH = "../outputs/reports/country_warming_trends.csv"

country_trends.to_csv(
    OUTPUT_PATH,
    index=False
)

print("Country warming trends saved to:")
print(OUTPUT_PATH)

# %%
# ============================================================
# STEP 35.1: TOP 15 WARMING COUNTRIES
# ============================================================

import matplotlib.pyplot as plt

# Select top 15 countries
top_15 = (
    country_trends
    .sort_values(
        "Warming_Rate_Per_Decade",
        ascending=False
    )
    .head(15)
    .sort_values(
        "Warming_Rate_Per_Decade"
    )
)

plt.figure(figsize=(12, 8))

plt.barh(
    top_15["Country"],
    top_15["Warming_Rate_Per_Decade"]
)

plt.title(
    "Top 15 Countries by Estimated Warming Rate",
    fontsize=16
)

plt.xlabel(
    "Warming Rate (°C per decade)"
)

plt.ylabel("Country")

plt.grid(
    axis="x",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 35.2: TOP 15 TEMPERATURE CHANGES
# ============================================================

top_change = (
    country_trends
    .sort_values(
        "Temperature_Change",
        ascending=False
    )
    .head(15)
    .sort_values(
        "Temperature_Change"
    )
)

plt.figure(figsize=(12, 8))

plt.barh(
    top_change["Country"],
    top_change["Temperature_Change"]
)

plt.title(
    "Top 15 Countries by Temperature Change",
    fontsize=16
)

plt.xlabel(
    "Temperature Change (°C)"
)

plt.ylabel("Country")

plt.grid(
    axis="x",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 35.3: WARMING RATE VS R-SQUARED
# ============================================================

plt.figure(figsize=(10, 7))

plt.scatter(
    country_trends["R_Squared"],
    country_trends["Warming_Rate_Per_Decade"],
    alpha=0.6
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Country Warming Rate vs Regression R²",
    fontsize=16
)

plt.xlabel("R²")
plt.ylabel("Warming Rate (°C per decade)")

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 35.4: CREATE FIGURE DIRECTORY
# ============================================================

import os

os.makedirs(
    "../outputs/figures",
    exist_ok=True
)

print("Figure directory ready.")

# %%
# ============================================================
# STEP 35.5: SAVE TOP COUNTRY WARMING CHART
# ============================================================

plt.figure(figsize=(12, 8))

plt.barh(
    top_15["Country"],
    top_15["Warming_Rate_Per_Decade"]
)

plt.title(
    "Top 15 Countries by Estimated Warming Rate",
    fontsize=16
)

plt.xlabel(
    "Warming Rate (°C per decade)"
)

plt.ylabel("Country")

plt.grid(
    axis="x",
    alpha=0.3
)

plt.tight_layout()

plt.savefig(
    "../outputs/figures/top_country_warming_rates.png",
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print(
    "Figure saved to ../outputs/figures/top_country_warming_rates.png"
)

# %% [markdown]
# # 12. Statistical Analysis
#

# %%
# ============================================================
# STEP 36.1: GLOBAL TEMPERATURE STATISTICS
# ============================================================

# Remove missing temperature values for statistical calculations
global_stats_data = global_annual.dropna(
    subset=["Global_Average_Temperature"]
)

# Calculate statistics
global_mean = global_stats_data[
    "Global_Average_Temperature"
].mean()

global_median = global_stats_data[
    "Global_Average_Temperature"
].median()

global_std = global_stats_data[
    "Global_Average_Temperature"
].std()

global_variance = global_stats_data[
    "Global_Average_Temperature"
].var()

print("Global Temperature Statistics")
print("--------------------------------")

print(
    "Mean:",
    round(global_mean, 3),
    "°C"
)

print(
    "Median:",
    round(global_median, 3),
    "°C"
)

print(
    "Standard Deviation:",
    round(global_std, 3),
    "°C"
)

print(
    "Variance:",
    round(global_variance, 3)
)

# %%
# ============================================================
# STEP 36.2: YEAR-TEMPERATURE CORRELATION
# ============================================================

correlation = global_stats_data[
    ["Year", "Global_Average_Temperature"]
].corr().loc[
    "Year",
    "Global_Average_Temperature"
]

print(
    "Correlation between Year and Global Temperature:",
    round(correlation, 4)
)

# %%
# ============================================================
# STEP 36.3: GLOBAL LINEAR REGRESSION
# ============================================================

from scipy.stats import linregress

# Independent variable
x = global_stats_data["Year"].values

# Dependent variable
y = global_stats_data[
    "Global_Average_Temperature"
].values

# Perform linear regression
global_regression = linregress(x, y)

# Extract values
slope = global_regression.slope
intercept = global_regression.intercept
r_value = global_regression.rvalue
p_value = global_regression.pvalue

# Calculate R²
r_squared = r_value ** 2

print("Global Linear Regression")
print("--------------------------------")

print(
    "Slope:",
    round(slope, 6),
    "°C/year"
)

print(
    "Warming rate:",
    round(slope * 10, 4),
    "°C/decade"
)

print(
    "Intercept:",
    round(intercept, 3)
)

print(
    "R:",
    round(r_value, 4)
)

print(
    "R²:",
    round(r_squared, 4)
)

print(
    "P-value:",
    p_value
)

# %%
# ============================================================
# STEP 36.4: AUTOMATIC STATISTICAL INTERPRETATION
# ============================================================

SIGNIFICANCE_LEVEL = 0.05

print("Statistical Interpretation")
print("--------------------------------")

if slope > 0:
    print(
        "The estimated long-term temperature trend is positive."
    )
else:
    print(
        "The estimated long-term temperature trend is negative."
    )

if p_value < SIGNIFICANCE_LEVEL:
    print(
        "The temperature trend is statistically significant "
        "at the 5% significance level."
    )
else:
    print(
        "The temperature trend is NOT statistically significant "
        "at the 5% significance level."
    )

print(
    f"R² indicates that approximately "
    f"{r_squared * 100:.2f}% of the variation in annual "
    f"temperature is explained by the linear year trend."
)

# %%
# ============================================================
# STEP 36.5: STATISTICAL SUMMARY TABLE
# ============================================================

global_statistical_summary = pd.DataFrame({
    "Metric": [
        "Mean Temperature",
        "Median Temperature",
        "Standard Deviation",
        "Variance",
        "Year-Temperature Correlation",
        "Regression Slope (°C/year)",
        "Warming Rate (°C/decade)",
        "R²",
        "P-value"
    ],
    "Value": [
        global_mean,
        global_median,
        global_std,
        global_variance,
        correlation,
        slope,
        slope * 10,
        r_squared,
        p_value
    ]
})

print(global_statistical_summary)

# %%
# ============================================================
# STEP 36.6: SAVE GLOBAL STATISTICAL RESULTS
# ============================================================

OUTPUT_PATH = "../outputs/reports/global_statistical_summary.csv"

global_statistical_summary.to_csv(
    OUTPUT_PATH,
    index=False
)

print(
    "Statistical summary saved to:"
)

print(OUTPUT_PATH)

# %% [markdown]
# # 13. Distribution & Correlation
#

# %%
# ============================================================
# STEP 37.1: GLOBAL TEMPERATURE DISTRIBUTION
# ============================================================

import matplotlib.pyplot as plt
import seaborn as sns

# Remove missing temperature values
temperature_data = global_annual[
    "Global_Average_Temperature"
].dropna()

plt.figure(figsize=(12, 7))

sns.histplot(
    temperature_data,
    bins=30,
    kde=True
)

plt.title(
    "Distribution of Global Average Temperature",
    fontsize=16
)

plt.xlabel("Average Temperature (°C)")
plt.ylabel("Frequency")

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 37.2: GLOBAL TEMPERATURE BOXPLOT
# ============================================================

plt.figure(figsize=(12, 5))

sns.boxplot(
    x=temperature_data
)

plt.title(
    "Boxplot of Global Average Temperature",
    fontsize=16
)

plt.xlabel("Average Temperature (°C)")

plt.grid(
    axis="x",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 37.3: IQR OUTLIER DETECTION
# ============================================================

Q1 = temperature_data.quantile(0.25)
Q3 = temperature_data.quantile(0.75)

IQR = Q3 - Q1

lower_bound = Q1 - (1.5 * IQR)
upper_bound = Q3 + (1.5 * IQR)

outliers = temperature_data[
    (temperature_data < lower_bound) |
    (temperature_data > upper_bound)
]

print("IQR Outlier Analysis")
print("--------------------------------")

print("Q1:", round(Q1, 3))
print("Q3:", round(Q3, 3))
print("IQR:", round(IQR, 3))

print(
    "Lower Bound:",
    round(lower_bound, 3)
)

print(
    "Upper Bound:",
    round(upper_bound, 3)
)

print(
    "Number of statistical outliers:",
    len(outliers)
)

print(
    "Percentage of statistical outliers:",
    round(
        (len(outliers) / len(temperature_data)) * 100,
        2
    ),
    "%"
)

# %%
# ============================================================
# STEP 37.4: SAVE DISTRIBUTION FIGURE
# ============================================================

plt.figure(figsize=(12, 7))

sns.histplot(
    temperature_data,
    bins=30,
    kde=True
)

plt.title(
    "Distribution of Global Average Temperature",
    fontsize=16
)

plt.xlabel("Average Temperature (°C)")
plt.ylabel("Frequency")

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.savefig(
    "../outputs/figures/global_temperature_distribution.png",
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print("Distribution figure saved.")

# %%
# ============================================================
# STEP 38.1: CORRELATION HEATMAP
# ============================================================

# Select numerical columns
correlation_data = global_annual[
    [
        "Year",
        "Global_Average_Temperature",
        "Global_Average_Anomaly",
        "Five_Year_Moving_Average",
        "YoY_Temperature_Change"
    ]
].copy()

# Calculate correlation matrix
correlation_matrix = correlation_data.corr()

# Display correlation values
print("Correlation Matrix:")
print(correlation_matrix)

# Create heatmap
plt.figure(figsize=(10, 7))

sns.heatmap(
    correlation_matrix,
    annot=True,
    fmt=".2f",
    cmap="coolwarm",
    linewidths=0.5
)

plt.title(
    "Correlation Heatmap of Global Climate Variables",
    fontsize=16
)

plt.tight_layout()

plt.show()

# %% [markdown]
# # 14. Monthly & Seasonal Analysis
#

# %%
# ============================================================
# STEP 38.2: CREATE MONTHLY GLOBAL DATASET
# ============================================================

# Group cleaned data by year and month
global_monthly = (
    clean_df
    .groupby(["Year", "Month"])
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Average_Anomaly=("Temperature_Anomaly", "mean")
    )
    .reset_index()
)

# Sort chronologically
global_monthly = global_monthly.sort_values(
    ["Year", "Month"]
).reset_index(drop=True)

print("Monthly global dataset created.")

print(
    "Shape:",
    global_monthly.shape
)

print(global_monthly.head(15))

# %%
# ============================================================
# STEP 38.3: AVERAGE TEMPERATURE BY MONTH
# ============================================================

monthly_summary = (
    global_monthly
    .groupby("Month")
    .agg(
        Average_Temperature=("Average_Temperature", "mean"),
        Average_Anomaly=("Average_Anomaly", "mean")
    )
    .reset_index()
)

# Add month names
month_names = {
    1: "January",
    2: "February",
    3: "March",
    4: "April",
    5: "May",
    6: "June",
    7: "July",
    8: "August",
    9: "September",
    10: "October",
    11: "November",
    12: "December"
}

monthly_summary["Month_Name"] = (
    monthly_summary["Month"].map(month_names)
)

print(monthly_summary)

# %%
# ============================================================
# STEP 38.4: MONTHLY TEMPERATURE TREND
# ============================================================

plt.figure(figsize=(12, 7))

plt.plot(
    monthly_summary["Month_Name"],
    monthly_summary["Average_Temperature"],
    marker="o",
    linewidth=2
)

plt.title(
    "Average Global Temperature by Month",
    fontsize=16
)

plt.xlabel("Month")
plt.ylabel("Average Temperature (°C)")

plt.xticks(rotation=45)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()


# %%
# ============================================================
# STEP 38.5: CREATE SEASON FEATURE
# ============================================================

def assign_season(month):
    """
    Assign a meteorological season based on month.
    """

    if month in [12, 1, 2]:
        return "Winter"

    elif month in [3, 4, 5]:
        return "Spring"

    elif month in [6, 7, 8]:
        return "Summer"

    else:
        return "Autumn"


global_monthly["Season"] = (
    global_monthly["Month"].apply(assign_season)
)

print(
    global_monthly[
        ["Year", "Month", "Season", "Average_Temperature"]
    ].head(20)
)

# %%
# ============================================================
# STEP 38.6: SEASONAL TEMPERATURE SUMMARY
# ============================================================

seasonal_summary = (
    global_monthly
    .groupby("Season")
    .agg(
        Average_Temperature=("Average_Temperature", "mean"),
        Average_Anomaly=("Average_Anomaly", "mean")
    )
    .reindex(
        ["Winter", "Spring", "Summer", "Autumn"]
    )
    .reset_index()
)

print(seasonal_summary)

# %%
# ============================================================

# ============================================================
# STEP 38.8: EXPORT SEASONAL TIMESERIES
# ============================================================
seasonal_timeseries = global_monthly.groupby(['Year', 'Season']).agg(
    Average_Temperature=('Average_Temperature', 'mean'),
    Average_Anomaly=('Average_Anomaly', 'mean')
).reset_index()

seasonal_ts_export = []
for _, row in seasonal_timeseries.iterrows():
    seasonal_ts_export.append({
        "year": int(row["Year"]),
        "season": str(row["Season"]),
        "temperature": float(row["Average_Temperature"]) if not pd.isna(row["Average_Temperature"]) else None,
        "anomaly": float(row["Average_Anomaly"]) if not pd.isna(row["Average_Anomaly"]) else None
    })

import os, json
dashboard_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dashboard")
os.makedirs(dashboard_dir, exist_ok=True)
with open(os.path.join(dashboard_dir, "seasonal_timeseries.json"), "w") as f:
    json.dump(seasonal_ts_export, f)
print("✓ seasonal_timeseries.json exported")

# STEP 38.7: SEASONAL TEMPERATURE CHART
# ============================================================

plt.figure(figsize=(10, 6))

plt.bar(
    seasonal_summary["Season"],
    seasonal_summary["Average_Temperature"]
)

plt.title(
    "Average Temperature by Season",
    fontsize=16
)

plt.xlabel("Season")
plt.ylabel("Average Temperature (°C)")

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %% [markdown]
# # 15. Warming Acceleration
#

# %%
# ============================================================
# STEP 40.1: COMPARE EARLY AND RECENT WARMING RATES
# ============================================================

from scipy.stats import linregress

# Define two equal-length periods
early_start = 1900
early_end = 1956

recent_start = 1957
recent_end = 2013


def calculate_period_trend(data, start_year, end_year):
    """
    Calculate the linear temperature trend
    for a specific time period.
    """

    period_data = data[
        (data["Year"] >= start_year) &
        (data["Year"] <= end_year)
    ].dropna(
        subset=["Global_Average_Temperature"]
    )

    x = period_data["Year"].values
    y = period_data["Global_Average_Temperature"].values

    regression = linregress(x, y)

    return {
        "Start_Year": start_year,
        "End_Year": end_year,
        "Slope_Per_Year": regression.slope,
        "Warming_Rate_Per_Decade": regression.slope * 10,
        "R_Squared": regression.rvalue ** 2,
        "P_Value": regression.pvalue,
        "Number_of_Years": len(period_data)
    }


# Calculate early-period trend
early_trend = calculate_period_trend(
    global_annual,
    early_start,
    early_end
)

# Calculate recent-period trend
recent_trend = calculate_period_trend(
    global_annual,
    recent_start,
    recent_end
)


print("Early Period:")
print(early_trend)

print()

print("Recent Period:")
print(recent_trend)

# %%
# ============================================================
# STEP 40.2: WARMING RATE COMPARISON TABLE
# ============================================================

acceleration_summary = pd.DataFrame([
    {
        "Period": "1900-1956",
        **early_trend
    },
    {
        "Period": "1957-2013",
        **recent_trend
    }
])

print(acceleration_summary)

# %%
# ============================================================
# STEP 40.3: CALCULATE WARMING ACCELERATION
# ============================================================

early_rate = early_trend[
    "Warming_Rate_Per_Decade"
]

recent_rate = recent_trend[
    "Warming_Rate_Per_Decade"
]

rate_difference = recent_rate - early_rate

if early_rate != 0:
    percentage_change = (
        (recent_rate - early_rate)
        / abs(early_rate)
    ) * 100
else:
    percentage_change = np.nan


print("Warming Acceleration Analysis")
print("--------------------------------")

print(
    "Early-period warming rate:",
    round(early_rate, 4),
    "°C/decade"
)

print(
    "Recent-period warming rate:",
    round(recent_rate, 4),
    "°C/decade"
)

print(
    "Difference:",
    round(rate_difference, 4),
    "°C/decade"
)

print(
    "Percentage change:",
    round(percentage_change, 2),
    "%"
)

if recent_rate > early_rate:
    print(
        "\nThe estimated warming rate was higher "
        "during the recent period."
    )

elif recent_rate < early_rate:
    print(
        "\nThe estimated warming rate was lower "
        "during the recent period."
    )

else:
    print(
        "\nThe estimated warming rates were approximately equal."
    )

# %%
# ============================================================
# STEP 40.4: WARMING RATE COMPARISON CHART
# ============================================================

plt.figure(figsize=(9, 6))

plt.bar(
    ["1900-1956", "1957-2013"],
    [early_rate, recent_rate]
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Comparison of Estimated Warming Rates",
    fontsize=16
)

plt.xlabel("Period")
plt.ylabel("Warming Rate (°C per decade)")

plt.grid(
    axis="y",
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 40.5: SAVE ACCELERATION ANALYSIS
# ============================================================

acceleration_summary.to_csv(
    "../outputs/reports/warming_acceleration.csv",
    index=False
)

print(
    "Warming acceleration analysis saved successfully."
)

# %% [markdown]
# # 16. Final Global Visualizations
#

# %%
# ============================================================
# STEP 41.1: GLOBAL TEMPERATURE TREND
# ============================================================

plt.figure(figsize=(14, 7))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Temperature"],
    linewidth=1,
    label="Annual Average Temperature"
)

plt.plot(
    global_annual["Year"],
    global_annual["Five_Year_Moving_Average"],
    linewidth=3,
    label="5-Year Moving Average"
)

plt.title(
    "Global Average Temperature Trend",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Average Temperature (°C)")

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 41.2: GLOBAL TEMPERATURE ANOMALY TREND
# ============================================================

plt.figure(figsize=(14, 7))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Anomaly"],
    linewidth=1.5,
    label="Annual Temperature Anomaly"
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Global Temperature Anomaly Trend",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Temperature Anomaly (°C)")

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 41.3: TEMPERATURE VS YEAR REGRESSION
# ============================================================

plt.figure(figsize=(12, 7))

plt.scatter(
    global_stats_data["Year"],
    global_stats_data["Global_Average_Temperature"],
    alpha=0.6,
    label="Annual Observations"
)

# Regression line
regression_line = (
    global_regression.intercept
    +
    global_regression.slope
    * global_stats_data["Year"]
)

plt.plot(
    global_stats_data["Year"],
    regression_line,
    linewidth=3,
    label="Linear Regression"
)

plt.title(
    "Global Temperature vs Year",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Average Temperature (°C)")

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()

# %%
# ============================================================
# STEP 41.4: SAVE GLOBAL TEMPERATURE FIGURE
# ============================================================

plt.figure(figsize=(14, 7))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Temperature"],
    linewidth=1,
    label="Annual Average Temperature"
)

plt.plot(
    global_annual["Year"],
    global_annual["Five_Year_Moving_Average"],
    linewidth=3,
    label="5-Year Moving Average"
)

plt.title(
    "Global Average Temperature Trend",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Average Temperature (°C)")

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.savefig(
    "../outputs/figures/global_temperature_trend.png",
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print(
    "Global temperature trend figure saved."
)

# %%
# ============================================================
# STEP 41.5: SAVE GLOBAL ANOMALY FIGURE
# ============================================================

plt.figure(figsize=(14, 7))

plt.plot(
    global_annual["Year"],
    global_annual["Global_Average_Anomaly"],
    linewidth=1.5,
    label="Temperature Anomaly"
)

plt.axhline(
    y=0,
    linestyle="--",
    linewidth=1
)

plt.title(
    "Global Temperature Anomaly Trend",
    fontsize=16
)

plt.xlabel("Year")
plt.ylabel("Temperature Anomaly (°C)")

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.savefig(
    "../outputs/figures/global_temperature_anomaly.png",
    dpi=300,
    bbox_inches="tight"
)

plt.show()

print(
    "Global anomaly figure saved."
)

# %% [markdown]
# # 17. Interactive World Map Data
#

# %%
# ============================================================
# STEP 43.1: CHECK CLEAN DATASET
# ============================================================

print("Shape:", clean_df.shape)

print("\nColumns:")
print(clean_df.columns.tolist())

print("\nMissing values:")
print(clean_df.isna().sum())

# %%
# ============================================================
# STEP 43.2: HANDLE MISSING TEMPERATURE VALUES
# ============================================================

clean_df = clean_df.sort_values(
    ["Country", "dt"]
).copy()

# Interpolate missing temperatures within each country
clean_df["AverageTemperature"] = (
    clean_df
    .groupby("Country")["AverageTemperature"]
    .transform(
        lambda x: x.interpolate(limit=12, limit_area="inside")
    )
)

print(
    "Remaining missing temperatures:",
    clean_df["AverageTemperature"].isna().sum()
)

# %%
# ============================================================
# STEP 43.3: REMOVE REMAINING MISSING TEMPERATURES
# ============================================================

clean_df = clean_df.dropna(
    subset=["AverageTemperature"]
).copy()

print(
    "Dataset shape after removing missing temperatures:",
    clean_df.shape
)

print(
    "Remaining missing temperatures:",
    clean_df["AverageTemperature"].isna().sum()
)

# %%
# ============================================================
# STEP 43.4: CALCULATE TEMPERATURE ANOMALY
# ============================================================

country_mean_temperature = (
    clean_df
    .groupby("Country")["AverageTemperature"]
    .transform("mean")
)

clean_df["Temperature_Anomaly"] = (
    clean_df["AverageTemperature"]
    - country_mean_temperature
)

print(
    "Missing temperature anomalies:",
    clean_df["Temperature_Anomaly"].isna().sum()
)

print(
    "Minimum anomaly:",
    round(clean_df["Temperature_Anomaly"].min(), 3)
)

print(
    "Maximum anomaly:",
    round(clean_df["Temperature_Anomaly"].max(), 3)
)

# %%
# ============================================================
# STEP 43.5: CREATE COUNTRY-YEAR DATA
# ============================================================

country_year = (
    clean_df
    .groupby(["Country", "Year", "Continent"])
    .agg(
        Average_Temperature=("AverageTemperature", "mean"),
        Temperature_Anomaly=("Temperature_Anomaly", "mean")
    )
    .reset_index()
)

print(
    "Country-year dataset shape:",
    country_year.shape
)

print(
    "Total countries:",
    country_year["Country"].nunique()
)

print(
    "Year range:",
    country_year["Year"].min(),
    "to",
    country_year["Year"].max()
)

print(country_year.head())


# %%
# ============================================================
# STEP 43.6: PREPARE LATEST-YEAR MAP DATA
# ============================================================

latest_year = country_year["Year"].max()

map_latest = country_year[
    country_year["Year"] == latest_year
].copy()

print("Latest year:", latest_year)
print("Number of records:", len(map_latest))
print(
    "Number of countries:",
    map_latest["Country"].nunique()
)

print(map_latest.head(10))

# %%
# ============================================================
# STEP 43.7: CREATE INTERACTIVE WORLD MAP
# ============================================================

import plotly.express as px
import os

# Create output folder
os.makedirs("../outputs/figures", exist_ok=True)

fig = px.choropleth(
    map_latest,
    locations="Country",
    locationmode="country names",
    color="Temperature_Anomaly",
    hover_name="Country",
    hover_data={
        "Average_Temperature": ":.2f",
        "Temperature_Anomaly": ":.2f",
        "Continent": True
    },
    color_continuous_scale="RdBu_r",
    range_color=(-2, 2),
    title=f"Global Temperature Anomaly - {latest_year}"
)

fig.update_layout(
    geo=dict(
        showframe=False,
        showcoastlines=True
    ),
    height=650
)

# Save instead of displaying in Jupyter
map_path = "../outputs/figures/global_temperature_world_map.html"

fig.write_html(
    map_path,
    include_plotlyjs=True
)

print("Map created successfully!")
print("Saved to:", map_path)

# %%
# ============================================================
# STEP 43.8: VERIFY MAP OUTPUT
# ============================================================

import os

map_path = "../outputs/figures/global_temperature_world_map.html"

if os.path.exists(map_path):
    file_size = os.path.getsize(map_path) / (1024 * 1024)
    
    print("Map file exists: YES")
    print(f"File size: {file_size:.2f} MB")
else:
    print("Map file exists: NO")

# %% [markdown]
# # 18. Final Statistical Insights
#

# %%
# ============================================================
# STEP 54: FINAL STATISTICAL INSIGHTS
# ============================================================

# Global warming statistics
global_slope = 0.048123
global_rate_decade = 0.4812
global_r2 = 0.7902
global_p = 3.376536743849787e-93

# Warmest and coldest decades
warmest_decade = 2010
warmest_temperature = 19.601

coldest_decade = 1740
coldest_temperature = 4.541

# Warming acceleration
early_rate = 0.08132827109233226
recent_rate = 0.18350561848896496
acceleration_factor = recent_rate / early_rate

# Fastest warming country
fastest_country = country_trends.iloc[0]

# Seasonal extremes
warmest_season = seasonal_summary.loc[
    seasonal_summary["Average_Temperature"].idxmax()
]

coldest_season = seasonal_summary.loc[
    seasonal_summary["Average_Temperature"].idxmin()
]

print("=" * 70)
print("FINAL CLIMATE CHANGE EDA INSIGHTS")
print("=" * 70)

print(
    f"\n1. GLOBAL WARMING TREND:"
    f"\n   Warming rate: {global_rate_decade:.4f} °C/decade"
    f"\n   R²: {global_r2:.4f}"
    f"\n   P-value: {global_p:.2e}"
)

print(
    f"\n2. WARMEST DECADE:"
    f"\n   {warmest_decade}s"
    f"\n   Average temperature: {warmest_temperature:.3f} °C"
)

print(
    f"\n3. COLDEST DECADE:"
    f"\n   {coldest_decade}s"
    f"\n   Average temperature: {coldest_temperature:.3f} °C"
)

print(
    f"\n4. WARMING ACCELERATION:"
    f"\n   Early period: {early_rate:.4f} °C/decade"
    f"\n   Recent period: {recent_rate:.4f} °C/decade"
    f"\n   Acceleration: {acceleration_factor:.2f}×"
)

print(
    f"\n5. FASTEST-WARMING COUNTRY:"
    f"\n   {fastest_country['Country']}"
    f"\n   Rate: "
    f"{fastest_country['Warming_Rate_Per_Decade']:.4f} °C/decade"
)

print(
    f"\n6. WARMEST SEASON:"
    f"\n   {warmest_season['Season']}"
    f"\n   Temperature: "
    f"{warmest_season['Average_Temperature']:.3f} °C"
)

print(
    f"\n7. COLDEST SEASON:"
    f"\n   {coldest_season['Season']}"
    f"\n   Temperature: "
    f"{coldest_season['Average_Temperature']:.3f} °C"
)

print("=" * 70)

# %% [markdown]
# # 19. Dashboard Data Export
#

# %%
# ============================================================
# STEP 57: PREPARE GLOBAL ANOMALY DATA
# ============================================================

import os
import json
import pandas as pd
import numpy as np

# Create dashboard folder
dashboard_dir = "dashboard"
os.makedirs(dashboard_dir, exist_ok=True)

# Check the DataFrame
print("Global anomaly columns:")
print(global_annual.columns.tolist())

print("\nShape:", global_annual.shape)


# ------------------------------------------------------------
# PREPARE GLOBAL DATA
# ------------------------------------------------------------

global_data = []

for _, row in global_annual.iterrows():

    global_data.append({
        "year": int(row["Year"]),

        "anomaly": (
            None
            if pd.isna(row["Global_Average_Anomaly"])
            else round(float(row["Global_Average_Anomaly"]), 4)
        ),

        "moving_average": (
            None
            if pd.isna(row["Five_Year_Moving_Average"])
            else round(float(row["Five_Year_Moving_Average"]), 4)
        )
    })


# ------------------------------------------------------------
# SAVE GLOBAL DATA
# ------------------------------------------------------------

global_json_path = os.path.join(
    dashboard_dir,
    "global_data.json"
)

with open(global_json_path, "w", encoding="utf-8") as f:
    json.dump(
        global_data,
        f,
        indent=2,
        allow_nan=False
    )


print("\n" + "=" * 60)
print("STEP 57 FIX COMPLETE")
print("=" * 60)

print("File:", global_json_path)
print("Records:", len(global_data))

print("\nFirst 3 records:")
print(global_data[:3])

# %%
# ============================================================
# STEP 57.1: EXPORT REMAINING DASHBOARD DATA
# ============================================================

import os
import json
import pandas as pd
import numpy as np

dashboard_dir = "dashboard"
os.makedirs(dashboard_dir, exist_ok=True)

print("Preparing remaining dashboard data...")


# ============================================================
# 1. FIND COUNTRY-YEAR DATAFRAME
# ============================================================

print("\nAvailable country-related variables:")

country_vars = [
    x for x in globals()
    if "country" in x.lower()
    and isinstance(globals()[x], pd.DataFrame)
]

print(country_vars)


# Use country_year if available
if "country_year" in globals():
    country_df = country_year.copy()

else:
    # Try to find a suitable dataframe automatically
    possible = []

    for name in country_vars:
        df = globals()[name]

        required = {"Country", "Year"}

        if required.issubset(df.columns):
            possible.append(name)

    if len(possible) == 0:
        raise NameError(
            "No suitable country-year DataFrame found."
        )

    country_df = globals()[possible[0]].copy()
    print("Using:", possible[0])


print("Country data shape:", country_df.shape)


# ============================================================
# 2. COUNTRY DATA
# ============================================================

country_data = []

for _, row in country_df.iterrows():

    record = {
        "country": str(row["Country"]),
        "year": int(row["Year"])
    }

    if "AverageTemperature" in row.index:
        record["temperature"] = (
            None
            if pd.isna(row["AverageTemperature"])
            else round(float(row["AverageTemperature"]), 4)
        )

    if "Continent" in row.index:
        record["continent"] = str(row["Continent"])

    country_data.append(record)


# ============================================================
# 3. SAVE COUNTRY DATA
# ============================================================

with open(
    os.path.join(dashboard_dir, "country_data.json"),
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        country_data,
        f,
        indent=2,
        allow_nan=False
    )

print("✓ Country data exported")


# ============================================================
# 4. CONTINENT DATA
# ============================================================

continent_data = []

if "common_period_trends" in globals():

    continent_df = common_period_trends.copy()

    for _, row in continent_df.iterrows():

        continent_data.append({
            "continent": str(row["Continent"]),
            "start_year": int(row["Start_Year"]),
            "end_year": int(row["End_Year"]),
            "starting_temperature": round(
                float(row["Starting_Temperature"]), 4
            ),
            "ending_temperature": round(
                float(row["Ending_Temperature"]), 4
            ),
            "temperature_change": round(
                float(row["Temperature_Change"]), 4
            ),
            "warming_rate": round(
                float(row["Warming_Rate_Per_Decade"]), 4
            ),
            "r_squared": round(
                float(row["R_Squared"]), 4
            ),
            "p_value": float(row["P_Value"])
        })

else:
    print("⚠ common_period_trends not found")


with open(
    os.path.join(dashboard_dir, "continent_data.json"),
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        continent_data,
        f,
        indent=2,
        allow_nan=False
    )

print("✓ Continent data exported")


# ============================================================
# 5. SEASONAL DATA
# ============================================================

seasonal_data = []

if "seasonal_summary" in globals():

    seasonal_df = seasonal_summary.copy()

    for _, row in seasonal_df.iterrows():

        seasonal_data.append({
            "season": str(row["Season"]),
            "temperature": round(
                float(row["Average_Temperature"]), 4
            ),
            "anomaly": round(
                float(row["Average_Anomaly"]), 4
            )
        })

else:
    print("⚠ seasonal_summary not found")


with open(
    os.path.join(dashboard_dir, "seasonal_data.json"),
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        seasonal_data,
        f,
        indent=2,
        allow_nan=False
    )

print("✓ Seasonal data exported")


# ============================================================
# 6. SUMMARY DATA
# ============================================================

summary_data = {

    "global_warming_rate": 0.4812,

    "global_slope_per_year": 0.048123,

    "global_r_squared": 0.7902,

    "global_correlation": 0.8889,

    "global_p_value": 3.376536743849787e-93,

    "warmest_decade": "2010s",

    "warmest_decade_temperature": 19.601,

    "coldest_decade": "1740s",

    "coldest_decade_temperature": 4.541,

    "early_warming_rate": 0.081328,

    "recent_warming_rate": 0.183506,

    "early_r_squared": 0.426690,

    "recent_r_squared": 0.746644,

    "warming_acceleration": round(
        0.183506 / 0.081328,
        2
    ),

    "statistical_outliers": 0,

    "total_records": 577462,

    "total_countries": 243,

    "data_start_year": 1743,

    "data_end_year": 2013
}


with open(
    os.path.join(dashboard_dir, "summary_data.json"),
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        summary_data,
        f,
        indent=2
    )

print("✓ Summary data exported")


# ============================================================
# FINAL CHECK
# ============================================================

print("\n" + "=" * 60)
print("STEP 57.1 COMPLETE")
print("=" * 60)

print("\nDashboard files:")

for file in os.listdir(dashboard_dir):
    print("✓", file)

print("\nCountry records:", len(country_data))
print("Continent records:", len(continent_data))
print("Season records:", len(seasonal_data))

# %%
# ============================================================
# STEP 59.1 — FIX COUNTRY DATA EXPORT
# ============================================================

import json
import os

dashboard_path = os.path.expanduser(
    "~/Climate_Change_EDA/dashboard"
)

country_export = []

for _, row in country_year.iterrows():

    country_export.append({
        "country": str(row["Country"]),
        "year": int(row["Year"]),
        "temperature": round(
            float(row["Average_Temperature"]), 4
        ),
        "anomaly": round(
            float(row["Temperature_Anomaly"]), 4
        )
    })

with open(
    os.path.join(dashboard_path, "country_data.json"),
    "w"
) as f:
    json.dump(country_export, f)

print("✓ country_data.json exported")
print("Country records:", len(country_export))

# %%
# ============================================================
# STEP 59.2 — EXPORT SEASONAL DATA
# ============================================================

import json
import os

dashboard_path = os.path.expanduser(
    "~/Climate_Change_EDA/dashboard"
)

seasonal_export = []

for _, row in seasonal_summary.iterrows():

    seasonal_export.append({
        "season": str(row["Season"]),
        "temperature": round(
            float(row["Average_Temperature"]), 4
        ),
        "anomaly": round(
            float(row["Average_Anomaly"]), 4
        )
    })

with open(
    os.path.join(dashboard_path, "seasonal_data.json"),
    "w"
) as f:
    json.dump(seasonal_export, f)

print("✓ seasonal_data.json exported")
print("Season records:", len(seasonal_export))

# %%
# ============================================================
# STEP 59.3 — EXPORT SUMMARY DATA
# ============================================================

import json
import os

dashboard_path = os.path.expanduser(
    "~/Climate_Change_EDA/dashboard"
)

# Create clean summary dictionary
summary_export = {
    "global_warming_rate": round(float(global_rate_decade), 6),
    "global_r_squared": round(float(global_r2), 6),
    "global_p_value": float(global_p),
    "warmest_decade": int(warmest_decade),
    "coldest_decade": int(coldest_decade),
    "total_countries": int(country_year["Country"].nunique()),
    "total_years": int(country_year["Year"].nunique())
}

# Export JSON
summary_path = os.path.join(
    dashboard_path,
    "summary_data.json"
)

with open(summary_path, "w") as f:
    json.dump(summary_export, f, indent=4)

print("✓ summary_data.json exported")
print()
print("Summary:")
print(json.dumps(summary_export, indent=4))

print()
print("File size:", os.path.getsize(summary_path), "bytes")

# %%
# ============================================================
# STEP 59.4 — EXPORT CONTINENT DATA
# ============================================================

import json
import os

dashboard_path = os.path.expanduser(
    "~/Climate_Change_EDA/dashboard"
)

# ------------------------------------------------------------
# Prepare continental data
# ------------------------------------------------------------

continent_export = []

for _, row in common_period_trends.iterrows():

    continent_export.append({
        "continent": str(row["Continent"]),
        "start_year": int(row["Start_Year"]),
        "end_year": int(row["End_Year"]),
        "starting_temperature": round(
            float(row["Starting_Temperature"]), 4
        ),
        "ending_temperature": round(
            float(row["Ending_Temperature"]), 4
        ),
        "temperature_change": round(
            float(row["Temperature_Change"]), 4
        ),
        "warming_rate_per_decade": round(
            float(row["Warming_Rate_Per_Decade"]), 6
        ),
        "r_squared": round(
            float(row["R_Squared"]), 6
        ),
        "p_value": float(row["P_Value"])
    })


# ------------------------------------------------------------
# Export
# ------------------------------------------------------------

continent_path = os.path.join(
    dashboard_path,
    "continent_data.json"
)

with open(continent_path, "w") as f:
    json.dump(continent_export, f, indent=4)


# ------------------------------------------------------------
# Verify
# ------------------------------------------------------------

print("✓ continent_data.json exported")
print("Continental records:", len(continent_export))
print()
print("Continents:")

for item in continent_export:
    print(
        f"  {item['continent']} → "
        f"{item['warming_rate_per_decade']} °C/decade"
    )

print()
print(
    "File size:",
    os.path.getsize(continent_path),
    "bytes"
)

# %%

# ============================================================
# PHASE 11: AUTOMATED VALIDATION CHECKS
# ============================================================

assert "Africa" not in [c["country"] for c in country_data], "Validation Failed: Africa is in country_data!"
assert "Antarctica" not in [c["country"] for c in country_data], "Validation Failed: Antarctica is in country_data!"
assert "Baker Island" not in [c["continent"] for c in continent_data], "Validation Failed: Baker Island is in continent_data!"
assert len(country_data) > 0, "Validation Failed: country_data is empty"
assert len(continent_data) > 0, "Validation Failed: continent_data is empty"
assert len(global_data) > 0, "Validation Failed: global_data is empty"
assert len(seasonal_data) > 0, "Validation Failed: seasonal_data is empty"

print("✅ All validation checks passed.")

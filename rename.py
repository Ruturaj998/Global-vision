import os

def replace_in_file(filepath, replacements):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    for old, new in replacements:
        content = content.replace(old, new)
        
    if content != original_content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated {filepath}")
    else:
        print(f"No changes in {filepath}")

# dashboard/index.html
replace_in_file('dashboard/index.html', [
    ('The Warming Earth | Climate Intelligence', 'Global Vision'),
    ('Climate<span>.</span>Intelligence', 'Global<span>.</span>Vision'),
    ('A Global Climate Report', 'Global Vision'),
    ('<p style="font-family: var(--font-serif); font-size: 1.25rem; margin-bottom: 0.5rem; color: var(--text-primary);">Climate<span style="color: var(--accent-cyan);">.</span>Intelligence</p>', '<p style="font-family: var(--font-serif); font-size: 1.25rem; margin-bottom: 0.5rem; color: var(--text-primary);">Global<span style="color: var(--accent-cyan);">.</span>Vision</p>')
])

# dashboard/script.js
replace_in_file('dashboard/script.js', [
    ('CLIMATE INTELLIGENCE DASHBOARD', 'GLOBAL VISION DASHBOARD'),
])

# notebooks/climate_eda_cleaned.ipynb
replace_in_file('notebooks/climate_eda_cleaned.ipynb', [
    ('Climate_Change_EDA', 'Global-Vision'),
    ('CLIMATE CHANGE EDA INSIGHTS', 'GLOBAL VISION INSIGHTS'),
    ('Climate Change EDA', 'Global Vision')
])

# notebooks/climate_eda_cleaned.py
replace_in_file('notebooks/climate_eda_cleaned.py', [
    ('Climate_Change_EDA', 'Global-Vision'),
    ('CLIMATE CHANGE EDA INSIGHTS', 'GLOBAL VISION INSIGHTS'),
    ('Climate Change EDA', 'Global Vision')
])

# README.md
replace_in_file('README.md', [
    ('# Interactive Climate Data Exploration Platform', '# Global Vision'),
    ('Climate_Change_EDA', 'Global-Vision'),
    ('Climate Change EDA', 'Global Vision')
])

print("Replacements done.")

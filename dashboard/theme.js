/**
 * Global Vision — Editorial Theme Controller
 *
 * Manages Light (Editorial Paper) and Dark (Editorial Night) themes.
 * Supports:
 * - Immediate zero-reload theme switching
 * - localStorage persistence
 * - System prefers-color-scheme fallback
 * - WAI-ARIA accessible states (aria-pressed, aria-label, visible focus)
 * - Custom 'themeChanged' event for Plotly and dynamic visual synchronization
 */

const THEME_STORAGE_KEY = 'global_vision_theme';
let manualTheme;

const MOON_ICON = `
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
</svg>`;

const SUN_ICON = `
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="5"></circle>
  <line x1="12" y1="1" x2="12" y2="3"></line>
  <line x1="12" y1="21" x2="12" y2="23"></line>
  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
  <line x1="1" y1="12" x2="3" y2="12"></line>
  <line x1="21" y1="12" x2="23" y2="12"></line>
  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
</svg>`;

export function getPreferredTheme() {
    return getManualTheme() || systemTheme();
}

function getManualTheme() {
    if (manualTheme) return manualTheme;
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
            return stored;
        }
    } catch (e) {
        // LocalStorage access may be restricted in some sandbox environments
    }

}

function systemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
    }

    return 'light'; // Default to Editorial Paper Light Mode
}

export function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') || getPreferredTheme();
}

export function setTheme(theme, persist = true) {
    const validTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', validTheme);

    if (persist) {
        manualTheme = validTheme;
        try {
            localStorage.setItem(THEME_STORAGE_KEY, validTheme);
        } catch (e) {
            // Ignore storage write errors
        }
    }

    updateToggleButtons(validTheme);

    // Notify listeners (e.g., Plotly chart engine)
    window.dispatchEvent(new CustomEvent('themeChanged', {
        detail: { theme: validTheme }
    }));
}

export function toggleTheme() {
    const current = getCurrentTheme();
    const nextTheme = current === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme, true);
    return nextTheme;
}

export function updateToggleButtons(currentTheme) {
    const buttons = document.querySelectorAll('.theme-toggle, #themeToggle');
    buttons.forEach(btn => {
        const isDark = currentTheme === 'dark';
        btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
        btn.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');

        const iconContainer = btn.querySelector('.theme-toggle-icon');
        if (iconContainer) {
            iconContainer.innerHTML = isDark ? SUN_ICON : MOON_ICON;
        } else {
            btn.innerHTML = `<span class="theme-toggle-icon">${isDark ? SUN_ICON : MOON_ICON}</span><span class="theme-toggle-label">${isDark ? 'Light' : 'Dark'}</span>`;
        }

        const label = btn.querySelector('.theme-toggle-label');
        if (label) {
            label.textContent = isDark ? 'Light' : 'Dark';
        }
    });
}

export function initTheme() {
    const initialTheme = getPreferredTheme();
    setTheme(initialTheme, false);

    // Wire up all toggle buttons
    const attachHandlers = () => {
        const buttons = document.querySelectorAll('.theme-toggle, #themeToggle');
        buttons.forEach(btn => {
            btn.removeEventListener('click', toggleTheme);
            btn.addEventListener('click', toggleTheme);
        });
        updateToggleButtons(getCurrentTheme());
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attachHandlers);
    } else {
        attachHandlers();
    }

    // Listen to OS prefers-color-scheme changes if user hasn't explicitly set a preference
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!getManualTheme()) {
                setTheme(e.matches ? 'dark' : 'light', false);
            }
        });
    }
}

// Auto-run on module load
if (typeof window !== 'undefined') {
    initTheme();
}

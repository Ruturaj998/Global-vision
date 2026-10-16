/**
 * Global Vision - Google Analytics 4 Integration
 *
 * Secure, production-only GA4 integration using official gtag.js.
 * Reads Measurement ID from import.meta.env.VITE_GA_MEASUREMENT_ID.
 * Respects user privacy, never sends form input/PII, and avoids duplicate event tracking.
 */

export function initAnalytics() {
    const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
    const isProd = import.meta.env.PROD;

    // Safety checks: Only initialize in production when a valid, non-placeholder ID is configured
    if (!isProd) {
        // Dev mode notice
        if (measurementId && measurementId !== 'G-XXXXXXXXXX') {
            console.info(`[Analytics] Dev mode: GA4 tracking suppressed (${measurementId})`);
        }
        return;
    }

    if (!measurementId || measurementId === 'G-XXXXXXXXXX' || !/^G-[A-Z0-9]+$/i.test(measurementId.trim())) {
        // No valid ID configured; gracefully exit without error
        return;
    }

    const cleanId = measurementId.trim();

    // Prevent duplicate script injection
    if (document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${cleanId}"]`)) {
        return;
    }

    // Load gtag.js asynchronously
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${cleanId}`;
    document.head.appendChild(script);

    // Initialize dataLayer
    window.dataLayer = window.dataLayer || [];
    function gtag() {
        window.dataLayer.push(arguments);
    }
    window.gtag = gtag;

    gtag('js', new Date());
    gtag('config', cleanId, {
        send_page_view: true,
        anonymize_ip: true,
        cookie_flags: 'SameSite=None;Secure'
    });
}

// Auto-run when module is loaded
if (typeof window !== 'undefined') {
    initAnalytics();
}

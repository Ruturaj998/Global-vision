/**
 * Global Vision - Contact Form Controller
 *
 * Secure static form handling with Formspree integration.
 * Includes client-side validation, honeypot spam protection,
 * duplicate submission locking, accessible status alerts,
 * and conditional redirect only upon verified HTTP success.
 */

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const submitBtn = document.getElementById('submitBtn');
    const alertBox = document.getElementById('formAlert');
    const nameInput = document.getElementById('senderName');
    const emailInput = document.getElementById('senderEmail');
    const subjectInput = document.getElementById('messageSubject');
    const messageInput = document.getElementById('messageBody');
    const honeypotInput = document.getElementById('gotchaField');

    // Endpoint resolution: environment variable or form action fallback
    const configuredEndpoint = import.meta.env?.VITE_FORMSPREE_ENDPOINT;
    const formAction = form.getAttribute('action');
    const endpoint = (configuredEndpoint && configuredEndpoint !== 'https://formspree.io/f/YOUR_FORM_ID')
        ? configuredEndpoint
        : formAction;

    function showAlert(message, type = 'error') {
        if (!alertBox) return;
        alertBox.textContent = message;
        alertBox.className = `form-alert alert-${type}`;
        alertBox.style.display = 'block';
        alertBox.focus();
    }

    function setSending(sending) {
        submitBtn.disabled = sending;
        submitBtn.setAttribute('aria-busy', String(sending));
        const label = sending ? 'Sending message' : 'Send message';
        submitBtn.setAttribute('aria-label', label);
        submitBtn.title = label;
        submitBtn.querySelector('[data-send-icon]').hidden = sending;
        submitBtn.querySelector('[data-sending-icon]').hidden = !sending;
    }

    function clearAlert() {
        if (!alertBox) return;
        alertBox.textContent = '';
        alertBox.style.display = 'none';
        alertBox.className = 'form-alert';
    }

    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert();

        // 1. Spam check: Honeypot trap
        if (honeypotInput && honeypotInput.value.trim().length > 0) {
            console.warn('Spam submission suppressed via honeypot.');
            // Simulate artificial delay and fail silently for bots
            return;
        }

        // 2. Client-side field validation
        const nameVal = nameInput ? nameInput.value.trim() : '';
        const emailVal = emailInput ? emailInput.value.trim() : '';
        const subjectVal = subjectInput ? subjectInput.value.trim() : 'General Inquiry';
        const messageVal = messageInput ? messageInput.value.trim() : '';

        if (!nameVal || nameVal.length < 2) {
            showAlert('Please provide your full name (minimum 2 characters).');
            nameInput?.focus();
            return;
        }

        if (!emailVal || !validateEmail(emailVal)) {
            showAlert('Please provide a valid email address so we can reply.');
            emailInput?.focus();
            return;
        }

        if (!messageVal || messageVal.length < 10) {
            showAlert('Please enter a message of at least 10 characters.');
            messageInput?.focus();
            return;
        }

        // 3. Check for placeholder endpoint
        if (!endpoint || endpoint.includes('YOUR_FORM_ID')) {
            showAlert('The contact form is currently unavailable.');
            return;
        }

        // 4. Lock UI to prevent duplicate submission
        setSending(true);

        try {
            const payload = {
                name: nameVal,
                email: emailVal,
                subject: subjectVal,
                message: messageVal,
                _source: 'Global Vision Website Contact Form',
                _timestamp: new Date().toISOString()
            };

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                // Verified successful delivery: redirect to dedicated thank-you page
                window.location.href = 'thank-you.html';
            } else {
                let errorMsg = 'Failed to deliver message. The form service encountered an error.';
                try {
                    const data = await response.json();
                    if (data && data.errors && data.errors.length > 0) {
                        errorMsg = data.errors.map(err => err.message).join('; ');
                    } else if (data && data.error) {
                        errorMsg = data.error;
                    }
                } catch {
                    // Use default errorMsg
                }
                showAlert(`Delivery error (${response.status}): ${errorMsg}`);
                setSending(false);
            }
        } catch (error) {
            console.error('Contact submission network error:', error);
            showAlert('Network error: Unable to reach the form service. Please check your internet connection or try again later.');
            setSending(false);
        }
    });
    submitBtn.disabled = false;
});

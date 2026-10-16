/**
 * Global Vision - FAQ Accordion Controller
 *
 * Accessible, keyboard-navigable accordion following WAI-ARIA guidelines.
 * Uses aria-expanded and hidden attributes for full screen reader support.
 */

document.addEventListener('DOMContentLoaded', () => {
    const accordions = document.querySelectorAll('.faq-item');

    accordions.forEach((item) => {
        const button = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        if (!button || !answer) return;

        button.addEventListener('click', () => {
            const isExpanded = button.getAttribute('aria-expanded') === 'true';

            // Toggle current item
            button.setAttribute('aria-expanded', !isExpanded);
            if (isExpanded) {
                answer.hidden = true;
                item.classList.remove('active');
            } else {
                answer.hidden = false;
                item.classList.add('active');
            }
        });

        // Keyboard navigation (Enter / Space already natively trigger click on buttons)
    });
});

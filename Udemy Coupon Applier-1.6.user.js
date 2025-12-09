// ==UserScript==
// @name         Udemy Coupon Applier
// @namespace    http://tampermonkey.net/
// @version      1.6
// @description  Enhances timing and uses smooth scroll on the target page for better UX.
// @author       You
// @match        *://*/*
// @match        https://www.udemy.com/course/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // --- CONFIGURATION ---
    const SOURCE_DIV_SELECTOR = 'div.priced_block.clearfix.inline_compact_btnblock.mobile_block_btnclock.mb0';
    const REDIRECT_URL = 'https://couponscorpion.com/scripts/udemy/out.php?go=Q25aTzVXS1l0TXg1TExNZHE5a3pETjBTbm80MlJsODlHc1VwMUszcjBId2lGSTV2Y0IyNVJEbW56UGdPdE5UL0VzV0RGNTJKZXNqWWEwRWtuVUhQMlhCLzFDcThxcWQ5bWc0NFhUWXJFQmlRSFhPWVBKaWFtdC9Hb1ovSjdvSVA%3D&s=5e98e4b3c3781c5856caafcc80567141416ac462&n=1168922600';
    const COUPON_KEY = 'couponCode'; // The URL parameter name used by Udemy

    // --- TARGET UDEMY FORM SELECTORS ---
    const TARGET_FIELDS = {
        COUPON_INPUT: 'form.text-input-form-module--text-input-form--tITHD input.ud-text-input.ud-text-input-medium.ud-text-sm',
        BUY_NOW_BUTTON: 'div.buy-button.buy-box--buy-box-item--wT5bJ.buy-box--buy-button--m373K button.ud-btn.ud-btn-large.ud-btn-secondary.ud-btn-text-md.styles--btn--express-checkout--G4Ja4'
    };

    // --- HELPER FUNCTIONS ---

    function setInputValue(selector, value) {
        const input = document.querySelector(selector);

        if (input && value) {
            input.focus();
            input.value = value;
            input.blur();

            const events = ['change', 'input', 'propertychange', 'keyup'];
            events.forEach(eventName => {
                const event = new Event(eventName, { bubbles: true });
                input.dispatchEvent(event);
            });
            console.log(`Injected successfully into: ${selector}`);
            return true;
        } else if (value) {
            console.warn(`Injection failed: Input field not found for selector ${selector}`);
        }
        return false;
    }

    function clickButton(selector) {
        const button = document.querySelector(selector);
        if (button) {
            button.click();
            console.log('--- Submission/Click Triggered for Buy Now! ---');
            return true;
        } else {
            console.error('Click failed: Button not found for selector:', selector);
            return false;
        }
    }

    function extractCouponCode(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.searchParams.get(COUPON_KEY);
        } catch (e) {
            console.error("Error parsing URL to extract coupon:", e);
            return null;
        }
    }

    // --- MAIN LOGIC ---

    // 1. PHASE 1: ADD BUTTON AND TRIGGER REDIRECT (Runs on source page)
    const sourceDiv = document.querySelector(SOURCE_DIV_SELECTOR);
    if (sourceDiv) {
        const applyButton = document.createElement('button');
        applyButton.textContent = 'Apply Coupon';
        applyButton.style.cssText = `
            display: inline-block;
            margin-left: 10px;
            padding: 10px 15px;
            background-color: #a435f0;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
            font-size: 14px;
        `;

        applyButton.addEventListener('click', function(event) {
            event.preventDefault();
            applyButton.disabled = true;
            applyButton.textContent = 'Redirecting...';

            // --- Smooth Scroll (Source Page) ---
            // Scroll to the button position before redirecting
            applyButton.scrollIntoView({ behavior: 'smooth', block: 'center' });

            // Small delay to allow the scroll animation to start
            setTimeout(() => {
                window.location.href = REDIRECT_URL;
            }, 300);
        });

        sourceDiv.appendChild(applyButton);
        console.log("Button added successfully.");
    }

    // 2. PHASE 2: EXTRACT AND INJECT (Runs on udemy.com)
    else if (window.location.hostname === 'www.udemy.com') {
        const coupon = extractCouponCode(window.location.href);

        if (coupon) {
            console.log(`Coupon Code Extracted: ${coupon}`);

            // Wait 3 seconds for the form to render
            setTimeout(() => {
                console.log('Attempting coupon injection...');

                const input = document.querySelector(TARGET_FIELDS.COUPON_INPUT);

                if (input) {
                    // --- Smooth Scroll (Target Page) ---
                    // Scroll the coupon input into view smoothly
                    input.scrollIntoView({ behavior: 'smooth', block: 'center' });

                    // Add a slight delay after scrolling to ensure visibility before injection
                    setTimeout(() => {
                        // A. Inject the coupon code
                        const injected = setInputValue(TARGET_FIELDS.COUPON_INPUT, coupon);

                        // B. Click the Buy Now button
                        if (injected) {
                            console.log('Coupon code injected. Proceeding to click Buy Now...');

                            // *** ADDED DELAY ***: Wait 500ms for Udemy's discount calculation before clicking checkout
                            setTimeout(() => {
                                clickButton(TARGET_FIELDS.BUY_NOW_BUTTON);
                            }, 500);
                        }
                    }, 500); // 500ms delay after scroll, before injection

                } else {
                    console.error("Coupon input field not found after 3s.");
                }

            }, 3000); // 3 seconds initial delay for the dynamic form to render
        } else {
            console.log('No couponCode parameter found in the URL.');
        }
    }
})();
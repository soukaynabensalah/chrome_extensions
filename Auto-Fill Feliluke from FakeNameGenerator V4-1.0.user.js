// ==UserScript==
// @name         Auto-Fill Feliluke from FakeNameGenerator V4
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Récupère les données de fakenamegenerator.com avec sélecteurs précis
// @author       Soukayna
// @match        https://www.fakenamegenerator.com/*
// @match        https://feliluke.com/partner-with-us/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @require      https://code.jquery.com/jquery-3.6.0.min.js
// ==/UserScript==

(function() {
    'use strict';

    // Configuration
    const CONFIG = {
        debug: true,
        autoFillDelay: 3000,
        fieldDelay: 800,
        storageKey: 'feliluke_form_data_v4'
    };

    // Logger pour le debug
    function log(...args) {
        if (CONFIG.debug) {
            console.log('[Auto-Fill V4]', ...args);
        }
    }

    // Fonction pour attendre
    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Fonction pour extraire les données de FakeNameGenerator - AVEC VOS SÉLECTEURS
    async function extractDataFromFakeName() {
        log('Extraction des données depuis FakeNameGenerator...');

        await wait(2000);

        const data = {
            extracted: false,
            timestamp: new Date().toISOString(),
            sourceUrl: window.location.href
        };

        try {
            // 1. NOM COMPLET - VOTRE SÉLECTEUR
            const nameElement = document.querySelector('div[class="address"] h3');
            if (nameElement) {
                const fullName = nameElement.textContent.trim();
                const nameParts = fullName.split(' ');
                data.firstName = nameParts[0];
                data.lastName = nameParts.slice(1).join(' ');
                log('Nom trouvé:', data.firstName, data.lastName);
            } else {
                log(' Nom non trouvé avec sélecteur div[class="address"] h3');
            }

            // 2. TÉLÉPHONE - VOS SÉLECTEURS COMBINÉS
            const numElement = document.querySelector('dl[class="dl-horizontal"]:nth-of-type(3) dd');
            const codeElement = document.querySelector('dl[class="dl-horizontal"]:nth-of-type(4) dd');

            if (numElement && codeElement) {
                const phoneNumber = numElement.textContent.trim();
                const countryCode = codeElement.textContent.trim();

                // Combiner code pays + numéro
                data.phone = `${countryCode} ${phoneNumber}`;
                data.phoneDigits = data.phone.replace(/\D/g, '');

                // Formater pour US
                if (data.phoneDigits.length === 10) {
                    data.phoneFormatted = `(${data.phoneDigits.substring(0,3)}) ${data.phoneDigits.substring(3,6)}-${data.phoneDigits.substring(6)}`;
                } else if (data.phoneDigits.length === 11 && data.phoneDigits.startsWith('1')) {
                    data.phoneFormatted = `1-${data.phoneDigits.substring(1,4)}-${data.phoneDigits.substring(4,7)}-${data.phoneDigits.substring(7)}`;
                } else {
                    data.phoneFormatted = data.phoneDigits;
                }

                log(' Téléphone trouvé:', data.phone);
                log(' Code pays:', countryCode);
                log(' Numéro:', phoneNumber);
            } else {
                log(' Téléphone non trouvé avec sélecteurs dl[class="dl-horizontal"]');

                // Fallback: chercher dans tout le texte
                const allText = document.body.textContent;
                const phoneRegex = /Phone\s+([\d\s\-()+.]+)/i;
                const phoneMatch = allText.match(phoneRegex);
                if (phoneMatch && phoneMatch[1]) {
                    data.phone = phoneMatch[1].trim();
                    data.phoneDigits = data.phone.replace(/\D/g, '');
                    log(' Téléphone trouvé via fallback:', data.phone);
                }
            }

            // 3. EMAIL - VOTRE SÉLECTEUR
            const emailElement = document.querySelector('dl[class="dl-horizontal"]:nth-of-type(8) dd');
            if (emailElement) {
                // Extraire juste l'email du texte
                const emailText = emailElement.textContent.trim();
                const emailMatch = emailText.match(/[\w.%+-]+@[\w.-]+\.[a-zA-Z]{2,}/);

                if (emailMatch) {
                    data.email = emailMatch[0];
                    log(' Email trouvé avec sélecteur:', data.email);
                } else {
                    // Si le sélecteur existe mais pas d'email formaté, prendre le texte complet
                    data.email = emailText;
                    log(' Email (texte brut):', data.email);
                }
            } else {
                log(' Email non trouvé avec sélecteur dl[class="dl-horizontal"]:nth-of-type(8) dd');

                // Fallback: chercher par regex
                const allText = document.body.textContent;
                const emailRegex = /[\w.%+-]+@[\w.-]+\.[a-zA-Z]{2,}/g;
                const emails = allText.match(emailRegex);
                if (emails && emails.length > 0) {
                    data.email = emails[0];
                    log(' Email trouvé via fallback:', data.email);
                }
            }

            // 4. MOT DE PASSE - Recherche spécifique
            const passwordRegex = /Password\s+([^\s\n]+)/i;
            const passwordMatch = document.body.textContent.match(passwordRegex);
            if (passwordMatch && passwordMatch[1]) {
                data.password = passwordMatch[1];
                log(' Mot de passe trouvé:', data.password);
            } else {
                // Chercher dans les dl
                const passwordElement = document.querySelector('dt:contains("Password") + dd');
                if (passwordElement) {
                    data.password = passwordElement.textContent.trim();
                }
            }

            // 5. USERNAME - Recherche spécifique
            const usernameRegex = /Username\s+([^\s\n]+)/i;
            const usernameMatch = document.body.textContent.match(usernameRegex);
            if (usernameMatch && usernameMatch[1]) {
                data.username = usernameMatch[1];
                log(' Username trouvé:', data.username);
            } else {
                // Chercher dans les dl
                const usernameElement = document.querySelector('dt:contains("Username") + dd');
                if (usernameElement) {
                    data.username = usernameElement.textContent.trim();
                }
            }

            // Vérifier si on a les données essentielles
            if (data.firstName && data.email) {
                data.extracted = true;
                log('✅✅✅ DONNÉES EXTRAITES AVEC SUCCÈS!');
                log('Résumé:', {
                    nom: `${data.firstName} ${data.lastName}`,
                    email: data.email,
                    téléphone: data.phone,
                    password: data.password,
                    username: data.username
                });
            } else {
                log('❌ Données insuffisantes pour extraction');
                if (!data.firstName) log('❌ Manque: prénom');
                if (!data.email) log('❌ Manque: email');
            }

        } catch (error) {
            log('❌ Erreur lors de l\'extraction:', error);
        }

        return data;
    }

    // Fonction pour trouver les éléments du formulaire Feliluke
    async function findFelilukeElements() {
        const elements = {};

        try {
            // Attendre que le formulaire soit visible
            await waitForElement('form, input, select, textarea', 10000);

            // Chercher tous les éléments de formulaire
            const allInputs = document.querySelectorAll('input, select, textarea');

            // D'abord, chercher par placeholder, name, id
            allInputs.forEach(input => {
                const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
                const name = (input.getAttribute('name') || '').toLowerCase();
                const id = (input.getAttribute('id') || '').toLowerCase();
                const type = input.type;

                // First Name
                if (!elements.firstName &&
                    (placeholder.includes('first') || name.includes('first') || id.includes('first') ||
                     placeholder.includes('prénom'))) {
                    elements.firstName = input;
                }

                // Last Name
                if (!elements.lastName &&
                    (placeholder.includes('last') || name.includes('last') || id.includes('last') ||
                     placeholder.includes('nom de famille'))) {
                    elements.lastName = input;
                }

                // Email
                if (!elements.email &&
                    (placeholder.includes('email') || name.includes('email') || id.includes('email') ||
                     type === 'email')) {
                    elements.email = input;
                }

                // Password
                if (!elements.password &&
                    (placeholder.includes('password') || name.includes('password') || id.includes('password') ||
                     type === 'password')) {
                    elements.password = input;
                }

                // Phone
                if (!elements.phone &&
                    (placeholder.includes('phone') || name.includes('phone') || id.includes('phone') ||
                     placeholder.includes('téléphone') || name.includes('tel') || id.includes('tel') ||
                     type === 'tel')) {
                    elements.phone = input;
                }

                // Instagram
                if (!elements.instagram &&
                    (placeholder.includes('instagram') || name.includes('instagram') || id.includes('instagram') ||
                     placeholder.includes('handle') || name.includes('handle'))) {
                    elements.instagram = input;
                }
            });

            // Chercher par labels
            const labels = document.querySelectorAll('label');
            labels.forEach(label => {
                const labelText = label.textContent.toLowerCase();
                const labelFor = label.getAttribute('for');

                if (labelFor) {
                    const input = document.getElementById(labelFor);
                    if (input) {
                        if (labelText.includes('first name') && !elements.firstName) {
                            elements.firstName = input;
                        }
                        if (labelText.includes('last name') && !elements.lastName) {
                            elements.lastName = input;
                        }
                        if (labelText.includes('email') && !elements.email) {
                            elements.email = input;
                        }
                        if (labelText.includes('password') && !elements.password) {
                            elements.password = input;
                        }
                        if ((labelText.includes('phone') || labelText.includes('téléphone')) && !elements.phone) {
                            elements.phone = input;
                        }
                        if (labelText.includes('instagram') && !elements.instagram) {
                            elements.instagram = input;
                        }
                        if (labelText.includes('how will you promote') && !elements.promote) {
                            elements.promote = input;
                        }
                        if (labelText.includes('how did you hear') && !elements.hear) {
                            elements.hear = input;
                        }
                        if ((labelText.includes('agree') || labelText.includes('terms') || labelText.includes('policy')) && !elements.terms) {
                            elements.terms = input;
                        }
                    }
                }
            });

            // Recherche avancée pour les dropdowns
            if (!elements.promote) {
                const promotes = document.querySelectorAll('select, input');
                promotes.forEach(el => {
                    const surroundingText = getSurroundingText(el);
                    if (surroundingText.includes('How will you promote')) {
                        elements.promote = el;
                    }
                });
            }

            if (!elements.hear) {
                const hears = document.querySelectorAll('select, input');
                hears.forEach(el => {
                    const surroundingText = getSurroundingText(el);
                    if (surroundingText.includes('How did you hear')) {
                        elements.hear = el;
                    }
                });
            }

            // Recherche pour la checkbox
            if (!elements.terms) {
                const checkboxes = document.querySelectorAll('input[type="checkbox"]');
                checkboxes.forEach(checkbox => {
                    const surroundingText = getSurroundingText(checkbox);
                    if (surroundingText.includes('agree') || surroundingText.includes('terms') ||
                        surroundingText.includes('policy') || surroundingText.includes('read')) {
                        elements.terms = checkbox;
                    }
                });
            }

            log('Éléments trouvés:', Object.keys(elements).map(key => `${key}: ${elements[key]?.tagName}`));

        } catch (error) {
            log('Erreur lors de la recherche des éléments:', error);
        }

        return elements;
    }

    // Fonction pour obtenir le texte autour d'un élément
    function getSurroundingText(element, depth = 3) {
        let text = '';
        // Texte précédent
        let prev = element.previousElementSibling;
        for (let i = 0; i < depth && prev; i++) {
            text += ' ' + (prev.textContent || '');
            prev = prev.previousElementSibling;
        }

        // Texte parent
        let parent = element.parentElement;
        for (let i = 0; i < depth && parent; i++) {
            text += ' ' + (parent.textContent || '');
            parent = parent.parentElement;
        }

        return text.toLowerCase();
    }

    // Fonction pour attendre un élément
    function waitForElement(selector, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();

            function check() {
                const element = document.querySelector(selector);
                if (element) {
                    resolve(element);
                } else if (Date.now() - startTime > timeout) {
                    reject(new Error(`Timeout waiting for ${selector}`));
                } else {
                    setTimeout(check, 100);
                }
            }

            check();
        });
    }

    // Fonction pour remplir un champ spécifique
    async function fillField(element, dataField, fieldName, useFormatted = false) {
        if (!element || !dataField) {
            log(`⏭️ ${fieldName}: Élément ou données manquants`);
            return false;
        }

        try {
            const value = useFormatted ? dataField : dataField;

            // Définir la valeur
            element.value = value;

            // Déclencher les événements
            const events = ['input', 'change', 'focus', 'blur'];
            events.forEach(eventType => {
                element.dispatchEvent(new Event(eventType, {
                    bubbles: true,
                    cancelable: true
                }));
            });

            // Simuler le focus et blur pour un effet plus naturel
            if (element.type === 'text' || element.type === 'email' || element.type === 'tel') {
                element.focus();
                await wait(100);
                element.blur();
            }

            log(`✅ ${fieldName} rempli: ${value}`);
            showNotification(`✓ ${fieldName} rempli`, 'success');

            return true;
        } catch (error) {
            log(`❌ Erreur pour ${fieldName}:`, error);
            return false;
        }
    }

    // Fonction pour remplir un dropdown
    async function fillDropdown(element, fieldName, preferredValue = 'other') {
        if (!element) {
            log(` ${fieldName}: Élément manquant`);
            return false;
        }

        try {
            if (element.tagName === 'SELECT') {
                const select = element;
                let selected = false;

                // Essayer la valeur préférée d'abord
                for (let option of select.options) {
                    if (option.value.toLowerCase().includes(preferredValue) ||
                        option.text.toLowerCase().includes(preferredValue)) {
                        select.value = option.value;
                        selected = true;
                        break;
                    }
                }

                // Sinon prendre la première option non vide
                if (!selected) {
                    for (let option of select.options) {
                        if (option.value && option.value !== '') {
                            select.value = option.value;
                            selected = true;
                            break;
                        }
                    }
                }

                if (selected) {
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                    log(`✅ ${fieldName} sélectionné: ${select.options[select.selectedIndex].text}`);
                    showNotification(`✓ ${fieldName} sélectionné`, 'success');
                    return true;
                }
            } else {
                // C'est un input text
                element.value = 'Social media / Online search';
                element.dispatchEvent(new Event('input', { bubbles: true }));
                log(`✅ ${fieldName} rempli`);
                showNotification(`✓ ${fieldName} rempli`, 'success');
                return true;
            }

            return false;
        } catch (error) {
            log(`❌ Erreur pour ${fieldName}:`, error);
            return false;
        }
    }

    // Fonction pour cocher la checkbox
    async function checkTerms(checkbox) {
        if (!checkbox) {
            log(' Checkbox: Élément manquant');
            return false;
        }

        try {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            checkbox.dispatchEvent(new Event('click', { bubbles: true }));

            log(' Checkbox cochée');
            showNotification('✓ Conditions acceptées', 'success');
            return true;
        } catch (error) {
            log('❌ Erreur pour la checkbox:', error);
            return false;
        }
    }

    // Fonction principale pour remplir le formulaire
    async function fillFelilukeForm() {
        log('🔄 Démarrage du remplissage du formulaire Feliluke...');

        await wait(CONFIG.autoFillDelay);

        const data = await GM_getValue(CONFIG.storageKey, null);

        if (!data || !data.extracted) {
            log('❌ Aucune donnée trouvée dans le stockage');
            showNotification('❌ Aucune donnée trouvée. Visitez d\'abord FakeNameGenerator', 'error');
            return;
        }

        try {
            // Trouver tous les éléments
            const elements = await findFelilukeElements();
            let filledCount = 0;

            // Remplir les champs UN PAR UN avec délai
            log('⏳ Remplissage des champs avec délai de', CONFIG.fieldDelay, 'ms entre chaque');

            // 1. First Name
            if (await fillField(elements.firstName, data.firstName, 'Prénom')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 2. Last Name
            if (await fillField(elements.lastName, data.lastName, 'Nom')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 3. Email
            if (await fillField(elements.email, data.email, 'Email')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 4. Password
            if (await fillField(elements.password, data.password, 'Mot de passe')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 5. Phone
            if (elements.phone) {
                const phoneValue = data.phoneDigits || data.phoneFormatted || data.phone;
                if (await fillField(elements.phone, phoneValue, 'Téléphone')) {
                    filledCount++;
                    await wait(CONFIG.fieldDelay);
                }
            } else {
                log('⚠️ Champ téléphone non trouvé');
                showNotification('⚠️ Champ téléphone non trouvé', 'warning');
            }

            // 6. Instagram
            if (await fillField(elements.instagram, data.username, 'Instagram')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 7. How will you promote us?
            if (await fillDropdown(elements.promote, 'Comment promouvoir', 'other')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 8. How did you hear about us?
            if (await fillDropdown(elements.hear, 'Comment avez-vous entendu parler', 'internet')) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // 9. Checkbox des termes
            if (await checkTerms(elements.terms)) {
                filledCount++;
                await wait(CONFIG.fieldDelay);
            }

            // Résumé
            const totalFields = 9;
            const percentage = Math.round((filledCount / totalFields) * 100);

            log(`✅ Remplissage terminé: ${filledCount}/${totalFields} champs (${percentage}%)`);
            showNotification(`✅ Formulaire rempli: ${filledCount}/${totalFields} champs`, 'success');

            // Afficher les champs manquants
            const missing = [];
            if (!elements.firstName) missing.push('Prénom');
            if (!elements.lastName) missing.push('Nom');
            if (!elements.email) missing.push('Email');
            if (!elements.password) missing.push('Mot de passe');
            if (!elements.phone) missing.push('Téléphone');
            if (!elements.instagram) missing.push('Instagram');
            if (!elements.promote) missing.push('Comment promouvoir');
            if (!elements.hear) missing.push('Comment avez-vous entendu');
            if (!elements.terms) missing.push('Checkbox termes');

            if (missing.length > 0) {
                log('⚠️ Champs non trouvés:', missing);
                showNotification(`⚠️ Champs non détectés: ${missing.join(', ')}`, 'warning');
            }

        } catch (error) {
            log('❌ Erreur lors du remplissage:', error);
            showNotification('❌ Erreur lors du remplissage', 'error');
        }
    }

    // Fonctions d'interface
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `autofill-notification-${Date.now()}`;
        notification.textContent = message;

        const colors = {
            success: '#4CAF50',
            error: '#f44336',
            warning: '#FF9800',
            info: '#2196F3'
        };

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${colors[type] || colors.info};
            color: white;
            border-radius: 8px;
            z-index: 1000000;
            font-family: Arial, sans-serif;
            font-size: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            animation: slideIn 0.3s ease;
            max-width: 350px;
            word-wrap: break-word;
            font-weight: 500;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.opacity = '0';
                notification.style.transition = 'opacity 0.5s';
                setTimeout(() => notification.remove(), 500);
            }
        }, 4000);
    }

    function addControlPanel() {
        const panel = document.createElement('div');
        panel.id = 'autofill-control-panel-v4';
        panel.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            background: white;
            border: 2px solid #667eea;
            border-radius: 12px;
            padding: 15px;
            z-index: 999999;
            box-shadow: 0 8px 25px rgba(0,0,0,0.15);
            font-family: 'Segoe UI', Arial, sans-serif;
            min-width: 280px;
            backdrop-filter: blur(10px);
        `;

        panel.innerHTML = `
            <div style="margin-bottom: 15px; font-weight: bold; color: #667eea; font-size: 16px; text-align: center;">
                🤖 Auto-Fill V1
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 15px;">
                <button id="btn-extract" style="padding: 10px; background: #667eea; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                    Extraire
                </button>
                <button id="btn-fill" style="padding: 10px; background: #4CAF50; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                    Remplir
                </button>
                <button id="btn-debug" style="padding: 10px; background: #FF9800; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                    Debug
                </button>
                <button id="btn-clear" style="padding: 10px; background: #f44336; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                   Effacer
                </button>
            </div>
            <div style="font-size: 11px; color: #666; text-align: center; padding: 8px; background: #f5f5f5; border-radius: 6px; margin-top: 10px;">
                <div id="status">Prêt</div>
                <div id="progress" style="margin-top: 5px; height: 4px; background: #e0e0e0; border-radius: 2px; overflow: hidden;">
                    <div id="progress-bar" style="height: 100%; width: 0%; background: #4CAF50; transition: width 0.3s;"></div>
                </div>
            </div>
        `;

        document.body.appendChild(panel);

        // Événements
        document.getElementById('btn-extract').addEventListener('click', async () => {
            updateStatus('Extraction en cours...', 30);
            const data = await extractDataFromFakeName();
            if (data.extracted) {
                await GM_setValue(CONFIG.storageKey, data);
                updateStatus('Données sauvegardées', 100);
                setTimeout(() => updateStatus('Prêt', 0), 2000);
            } else {
                updateStatus('❌ Échec extraction', 0);
            }
        });

        document.getElementById('btn-fill').addEventListener('click', async () => {
            updateStatus('Remplissage en cours...', 10);
            await fillFelilukeForm();
            setTimeout(() => updateStatus('Prêt', 0), 3000);
        });

        document.getElementById('btn-debug').addEventListener('click', () => {
            const data = GM_getValue(CONFIG.storageKey, null);
            console.log('=== DEBUG DONNÉES V4 ===', data);
            alert(`📊 Données stockées (V4):\n\n${JSON.stringify(data, null, 2)}`);
            updateStatus('Données affichées', 0);
            setTimeout(() => updateStatus('Prêt', 0), 2000);
        });

        document.getElementById('btn-clear').addEventListener('click', () => {
            GM_deleteValue(CONFIG.storageKey);
            updateStatus('Données effacées', 0);
            setTimeout(() => updateStatus('Prêt', 0), 2000);
        });

        function updateStatus(text, progress) {
            document.getElementById('status').textContent = text;
            document.getElementById('progress-bar').style.width = progress + '%';
        }
    }

    // Fonction principale
    async function main() {
        log('🚀 Script V4 démarré sur:', window.location.hostname);

        // Ajouter le panneau de contrôle
        setTimeout(addControlPanel, 1000);

        // Ajouter les styles d'animation
        if (!document.querySelector('#autofill-animations')) {
            const style = document.createElement('style');
            style.id = 'autofill-animations';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(-100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes pulse {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                    100% { transform: scale(1); }
                }
            `;
            document.head.appendChild(style);
        }

        if (window.location.hostname.includes('fakenamegenerator.com')) {
            log('🌐 Site source détecté: FakeNameGenerator');

            // Extraction automatique
            setTimeout(async () => {
                log('⏰ Extraction automatique dans 3 secondes...');
                const data = await extractDataFromFakeName();
                if (data.extracted) {
                    await GM_setValue(CONFIG.storageKey, data);
                    showNotification('✅ Données extraites avec sélecteurs précis', 'success');
                } else {
                    showNotification('⚠️ Extraction incomplète, vérifiez les sélecteurs', 'warning');
                }
            }, 3000);

        } else if (window.location.hostname.includes('feliluke.com')) {
            log('🎯 Site destination détecté: Feliluke');

            // Remplissage automatique
            setTimeout(() => {
                log('⏰ Remplissage automatique dans 3 secondes...');
                fillFelilukeForm();
            }, CONFIG.autoFillDelay);
        }
    }

    // Démarrer le script
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', main);
    } else {
        main();
    }

})();
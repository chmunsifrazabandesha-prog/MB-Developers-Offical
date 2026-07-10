/*
 * MB Developers - Interactive site logic.
 *
 * This file was extracted from the inline <script> block in index.html so the
 * business logic can be unit tested. Pure helpers (URL builders, formatting,
 * defaulting) contain no DOM access and are exported for tests. DOM wiring runs
 * only inside a browser via initApp().
 */
(function (global) {
    'use strict';

    var CONTACT_EMAIL = 'mbdevelopers.info@gmail.com';
    var WHATSAPP_PHONE = '923700980296';
    var DEFAULT_BUDGET = 'Unspecified (PKR)';

    // ----- Pure logic (unit tested) -----

    // Mirrors the original `value || 'Unspecified (PKR)'` defaulting.
    function resolveBudget(rawBudget) {
        return rawBudget || DEFAULT_BUDGET;
    }

    // Terminal log line colour based on status type.
    function getTerminalColorClass(statusType) {
        if (statusType === 'success') return 'text-emerald-400 font-bold';
        if (statusType === 'warning') return 'text-yellow-400';
        return 'text-slate-400';
    }

    // Classes to add/remove on the sticky header for a given scroll position.
    function getHeaderScrollState(scrollY) {
        var scrolled = scrollY > 50;
        var scrolledClasses = ['py-1', 'shadow-xl', 'bg-slate-950/95'];
        var topClasses = ['bg-slate-950/65'];
        return {
            scrolled: scrolled,
            add: scrolled ? scrolledClasses.slice() : topClasses.slice(),
            remove: scrolled ? topClasses.slice() : scrolledClasses.slice()
        };
    }

    // Assemble the submission context object from raw field values.
    function buildSubmissionContext(fields) {
        fields = fields || {};
        return {
            name: fields.name,
            email: fields.email,
            phone: fields.phone,
            service: fields.service,
            date: fields.date,
            budget: resolveBudget(fields.budget),
            details: fields.details
        };
    }

    // Build a mailto: URL pre-filled with the submission details.
    function buildMailtoUrl(context) {
        var subject = encodeURIComponent('New Consultation Booking Request - ' + context.name);
        var body = encodeURIComponent(
            'MB DEVELOPERS - INCOMING APPOINTMENT DISPATCH\n' +
            '=========================================\n\n' +
            'Founder Attention: Ch Munsif Raza Bandesha\n\n' +
            'Client Name: ' + context.name + '\n' +
            'Client Email: ' + context.email + '\n' +
            'Client Phone: ' + context.phone + '\n' +
            'Required Competency: ' + context.service + '\n' +
            'Target Launch Budget: ' + context.budget + '\n' +
            'Requested Booking Date: ' + context.date + '\n\n' +
            'Project Specifications:\n' +
            '-----------------------------------------\n' +
            context.details + '\n\n' +
            '=========================================\n' +
            'Submitted via MB Developers Digital Matrix Web-Portal.'
        );
        return 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;
    }

    // Build a WhatsApp send URL pre-filled with the submission details.
    function buildWhatsAppUrl(context) {
        var message = encodeURIComponent(
            '*MB DEVELOPERS - INCOMING APPOINTMENT DESIGNATION*\n' +
            '-----------------------------------------\n' +
            '*Attention:* Ch Munsif Raza Bandesha\n\n' +
            '• *Client Name:* ' + context.name + '\n' +
            '• *Client Email:* ' + context.email + '\n' +
            '• *Phone:* ' + context.phone + '\n' +
            '• *Requested Service:* ' + context.service + '\n' +
            '• *Calculated Budget:* ' + context.budget + '\n' +
            '• *Target Date:* ' + context.date + '\n\n' +
            '*Project Scope Details:*\n' +
            '_"' + context.details + '"_\n' +
            '-----------------------------------------\n' +
            'Sent via MB Developers Web Assistant.'
        );
        return 'https://api.whatsapp.com/send?phone=' + WHATSAPP_PHONE + '&text=' + message;
    }

    // ----- DOM-dependent behaviour (browser only) -----

    var currentSubmissionContext = null;

    function handleHeaderScroll(doc, win) {
        var header = doc.getElementById('main-header');
        if (!header) return;
        var state = getHeaderScrollState(win.scrollY);
        state.add.forEach(function (c) { header.classList.add(c); });
        state.remove.forEach(function (c) { header.classList.remove(c); });
    }

    function updateSystemTime(doc) {
        var timeDisplay = doc.getElementById('current-system-time');
        if (timeDisplay) timeDisplay.textContent = new Date().toUTCString();
    }

    function toggleWaPopup(doc) {
        var popup = doc.getElementById('wa-popup');
        if (popup) popup.classList.toggle('hidden');
    }

    function terminalPrint(doc, message, statusType) {
        var container = doc.getElementById('terminal-content');
        if (!container) return;
        var timestamp = new Date().toLocaleTimeString();
        var logParagraph = doc.createElement('p');
        logParagraph.className = getTerminalColorClass(statusType);
        logParagraph.innerHTML = '<span class="text-slate-600">[' + timestamp + ']</span> ' + message;
        container.appendChild(logParagraph);
        container.scrollTop = container.scrollHeight;
    }

    function submitAppointment(doc, event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();

        var context = buildSubmissionContext({
            name: doc.getElementById('form-name').value,
            email: doc.getElementById('form-email').value,
            phone: doc.getElementById('form-phone').value,
            service: doc.getElementById('form-service').value,
            date: doc.getElementById('form-date').value,
            budget: doc.getElementById('form-budget').value,
            details: doc.getElementById('form-details').value
        });
        var dispatchMethod = doc.querySelector('input[name="dispatch_type"]:checked').value;
        currentSubmissionContext = context;

        terminalPrint(doc, '⏳ INCOMING DEPLOYMENT PACKET SUBMITTED...', 'warning');
        terminalPrint(doc, '👤 SENDER: ' + context.name + ' (' + context.email + ')');
        terminalPrint(doc, '💼 INTENDED CORE: ' + context.service + ' with target budget of ' + context.budget);
        terminalPrint(doc, '📬 DESTINATION DIRECTIVE: Routing notification directly to ' + CONTACT_EMAIL);

        var modalContent = doc.getElementById('modal-summary-content');
        modalContent.innerHTML =
            '<div><span class="text-indigo-400 font-bold">CLIENT:</span> ' + context.name + '</div>' +
            '<div><span class="text-indigo-400 font-bold">CONTACT:</span> ' + context.phone + '</div>' +
            '<div><span class="text-indigo-400 font-bold">SERVICE:</span> ' + context.service + '</div>' +
            '<div><span class="text-indigo-400 font-bold">BUDGET:</span> ' + context.budget + '</div>' +
            '<div><span class="text-indigo-400 font-bold">DATE DESIRED:</span> ' + context.date + '</div>';

        terminalPrint(doc, '✔ DISPATCH PACKET VALIDATED successfully. Real-time logging complete.', 'success');

        doc.getElementById('success-modal').classList.remove('hidden');

        if (dispatchMethod === 'whatsapp') {
            doc.getElementById('modal-email-btn').classList.add('opacity-40');
            doc.getElementById('modal-wa-btn').classList.remove('opacity-40');
        } else {
            doc.getElementById('modal-email-btn').classList.remove('opacity-40');
            doc.getElementById('modal-wa-btn').classList.remove('opacity-40');
        }
    }

    function closeModal(doc) {
        doc.getElementById('success-modal').classList.add('hidden');
        doc.getElementById('appointment-form').reset();
    }

    function openMailto(doc, win) {
        if (!currentSubmissionContext) return;
        win.location.href = buildMailtoUrl(currentSubmissionContext);
        terminalPrint(doc, '✉ TRANSMISSION COMPLETED: Mail app triggered to submit notification to ' + CONTACT_EMAIL + '.', 'success');
        closeModal(doc);
    }

    function openWhatsApp(doc, win) {
        if (!currentSubmissionContext) return;
        win.open(buildWhatsAppUrl(currentSubmissionContext), '_blank');
        terminalPrint(doc, '❇ WHATSAPP CHANNEL OPENED: Message redirected with structured payload to +92 370 0980296.', 'success');
        closeModal(doc);
    }

    // Wire up DOM listeners and expose the inline-handler globals.
    function initApp(win, doc) {
        win.addEventListener('scroll', function () { handleHeaderScroll(doc, win); });

        var mobileMenuBtn = doc.getElementById('mobile-menu-btn');
        var mobileMenu = doc.getElementById('mobile-menu');
        if (mobileMenuBtn && mobileMenu) {
            mobileMenuBtn.addEventListener('click', function () {
                mobileMenu.classList.toggle('hidden');
            });
        }
        doc.querySelectorAll('.mobile-link').forEach(function (link) {
            link.addEventListener('click', function () {
                if (mobileMenu) mobileMenu.classList.add('hidden');
            });
        });

        win.setInterval(function () { updateSystemTime(doc); }, 1000);
        updateSystemTime(doc);

        // Inline HTML handlers (onclick/onsubmit) call these globals.
        win.toggleWaPopup = function () { toggleWaPopup(doc); };
        win.submitAppointment = function (event) { submitAppointment(doc, event); };
        win.closeModal = function () { closeModal(doc); };
        win.openMailto = function () { openMailto(doc, win); };
        win.openWhatsApp = function () { openWhatsApp(doc, win); };
    }

    var api = {
        CONTACT_EMAIL: CONTACT_EMAIL,
        WHATSAPP_PHONE: WHATSAPP_PHONE,
        DEFAULT_BUDGET: DEFAULT_BUDGET,
        resolveBudget: resolveBudget,
        getTerminalColorClass: getTerminalColorClass,
        getHeaderScrollState: getHeaderScrollState,
        buildSubmissionContext: buildSubmissionContext,
        buildMailtoUrl: buildMailtoUrl,
        buildWhatsAppUrl: buildWhatsAppUrl,
        initApp: initApp
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    if (global && global.document && global.addEventListener) {
        global.addEventListener('DOMContentLoaded', function () {
            initApp(global, global.document);
        });
    }
})(typeof window !== 'undefined' ? window : this);

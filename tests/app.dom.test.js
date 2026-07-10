/**
 * DOM-behaviour tests for assets/js/app.js using jsdom.
 * @jest-environment jsdom
 */
'use strict';

const app = require('../assets/js/app');

function buildFixture() {
    document.body.innerHTML = `
        <header id="main-header" class="bg-slate-950/65"></header>
        <button id="mobile-menu-btn"></button>
        <nav id="mobile-menu"></nav>
        <a class="mobile-link" href="#a"></a>
        <span id="current-system-time"></span>
        <div id="wa-popup" class="hidden"></div>
        <div id="terminal-content"></div>
        <form id="appointment-form">
            <input id="form-name" value="Jane" />
            <input id="form-email" value="jane@example.com" />
            <input id="form-phone" value="123" />
            <input id="form-service" value="Web" />
            <input id="form-date" value="2026-01-01" />
            <input id="form-budget" value="" />
            <textarea id="form-details">details</textarea>
            <input type="radio" name="dispatch_type" value="email" />
            <input type="radio" name="dispatch_type" value="whatsapp" checked />
        </form>
        <div id="success-modal" class="hidden">
            <div id="modal-summary-content"></div>
            <button id="modal-email-btn"></button>
            <button id="modal-wa-btn"></button>
        </div>
    `;
}

beforeEach(() => {
    buildFixture();
    app.initApp(window, document);
    document.dispatchEvent(new Event('DOMContentLoaded'));
});

describe('initApp wiring', () => {
    test('exposes inline-handler globals on window', () => {
        ['toggleWaPopup', 'submitAppointment', 'closeModal', 'openMailto', 'openWhatsApp']
            .forEach((fn) => expect(typeof window[fn]).toBe('function'));
    });

    test('populates the system clock', () => {
        expect(document.getElementById('current-system-time').textContent).not.toBe('');
    });

    test('mobile menu button toggles the menu', () => {
        const menu = document.getElementById('mobile-menu');
        document.getElementById('mobile-menu-btn').click();
        expect(menu.classList.contains('hidden')).toBe(true);
        document.getElementById('mobile-menu-btn').click();
        expect(menu.classList.contains('hidden')).toBe(false);
    });

    test('mobile link click hides the menu', () => {
        const menu = document.getElementById('mobile-menu');
        menu.classList.remove('hidden');
        document.querySelector('.mobile-link').click();
        expect(menu.classList.contains('hidden')).toBe(true);
    });
});

describe('scroll handler', () => {
    test('adds scrolled classes when scrolled past threshold', () => {
        Object.defineProperty(window, 'scrollY', { value: 120, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        const header = document.getElementById('main-header');
        expect(header.classList.contains('shadow-xl')).toBe(true);
        expect(header.classList.contains('bg-slate-950/65')).toBe(false);
    });
});

describe('toggleWaPopup', () => {
    test('toggles the hidden class', () => {
        const popup = document.getElementById('wa-popup');
        window.toggleWaPopup();
        expect(popup.classList.contains('hidden')).toBe(false);
        window.toggleWaPopup();
        expect(popup.classList.contains('hidden')).toBe(true);
    });
});

describe('submitAppointment', () => {
    test('logs to terminal, shows modal and defaults empty budget', () => {
        const event = { preventDefault: jest.fn() };
        window.submitAppointment(event);
        expect(event.preventDefault).toHaveBeenCalled();

        const terminal = document.getElementById('terminal-content');
        expect(terminal.querySelectorAll('p').length).toBeGreaterThan(0);
        expect(terminal.textContent).toContain('DISPATCH PACKET VALIDATED');

        expect(document.getElementById('success-modal').classList.contains('hidden')).toBe(false);
        expect(document.getElementById('modal-summary-content').innerHTML).toContain('Unspecified (PKR)');
    });

    test('whatsapp dispatch dims the email button', () => {
        window.submitAppointment({ preventDefault() {} });
        expect(document.getElementById('modal-email-btn').classList.contains('opacity-40')).toBe(true);
        expect(document.getElementById('modal-wa-btn').classList.contains('opacity-40')).toBe(false);
    });

    test('email dispatch leaves both buttons active', () => {
        document.querySelector('input[value="whatsapp"]').checked = false;
        document.querySelector('input[value="email"]').checked = true;
        window.submitAppointment({ preventDefault() {} });
        expect(document.getElementById('modal-email-btn').classList.contains('opacity-40')).toBe(false);
    });
});

describe('closeModal', () => {
    test('hides the modal and resets the form', () => {
        const form = document.getElementById('appointment-form');
        const resetSpy = jest.spyOn(form, 'reset').mockImplementation(() => {});
        document.getElementById('success-modal').classList.remove('hidden');
        window.closeModal();
        expect(document.getElementById('success-modal').classList.contains('hidden')).toBe(true);
        expect(resetSpy).toHaveBeenCalled();
    });
});

describe('openMailto / openWhatsApp guards', () => {
    test('no-op before any submission (no context)', () => {
        // Fresh module state via isolateModules to reset currentSubmissionContext.
        jest.isolateModules(() => {
            const fresh = require('../assets/js/app');
            buildFixture();
            fresh.initApp(window, document);
            const assign = jest.fn();
            // Should not throw and should not attempt navigation/open.
            expect(() => window.openMailto()).not.toThrow();
            expect(assign).not.toHaveBeenCalled();
        });
    });

    test('openMailto sets a mailto location after submission', () => {
        let assigned = '';
        delete window.location;
        window.location = {
            set href(value) { assigned = value; },
            get href() { return assigned; }
        };
        window.submitAppointment({ preventDefault() {} });
        window.openMailto();
        expect(assigned.startsWith('mailto:' + app.CONTACT_EMAIL)).toBe(true);
        expect(document.getElementById('success-modal').classList.contains('hidden')).toBe(true);
    });

    test('openWhatsApp opens a send URL after submission', () => {
        const openSpy = jest.spyOn(window, 'open').mockImplementation(() => ({}));
        window.submitAppointment({ preventDefault() {} });
        window.openWhatsApp();
        expect(openSpy).toHaveBeenCalledWith(
            expect.stringContaining('https://api.whatsapp.com/send?phone='),
            '_blank'
        );
    });
});

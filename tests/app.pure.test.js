/**
 * Unit tests for the pure logic helpers in assets/js/app.js.
 * @jest-environment node
 */
'use strict';

const app = require('../assets/js/app');

const sampleContext = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '+92 300 1234567',
    service: 'Web Application',
    date: '2026-01-01',
    budget: '500000 (PKR)',
    details: 'A scalable platform with real-time features & "quotes".'
};

describe('resolveBudget', () => {
    test('returns the provided budget when truthy', () => {
        expect(app.resolveBudget('250000 (PKR)')).toBe('250000 (PKR)');
    });

    test.each(['', undefined, null, 0, false])(
        'falls back to the default for falsy value %p',
        (value) => {
            expect(app.resolveBudget(value)).toBe(app.DEFAULT_BUDGET);
        }
    );

    test('default budget label is stable', () => {
        expect(app.DEFAULT_BUDGET).toBe('Unspecified (PKR)');
    });
});

describe('getTerminalColorClass', () => {
    test('success -> emerald bold', () => {
        expect(app.getTerminalColorClass('success')).toBe('text-emerald-400 font-bold');
    });

    test('warning -> yellow', () => {
        expect(app.getTerminalColorClass('warning')).toBe('text-yellow-400');
    });

    test.each(['info', undefined, 'anything-else'])(
        'non-status %p -> default slate',
        (status) => {
            expect(app.getTerminalColorClass(status)).toBe('text-slate-400');
        }
    );
});

describe('getHeaderScrollState', () => {
    test('past threshold marks header as scrolled', () => {
        const state = app.getHeaderScrollState(51);
        expect(state.scrolled).toBe(true);
        expect(state.add).toEqual(['py-1', 'shadow-xl', 'bg-slate-950/95']);
        expect(state.remove).toEqual(['bg-slate-950/65']);
    });

    test('at threshold (50) is not scrolled', () => {
        const state = app.getHeaderScrollState(50);
        expect(state.scrolled).toBe(false);
        expect(state.add).toEqual(['bg-slate-950/65']);
        expect(state.remove).toEqual(['py-1', 'shadow-xl', 'bg-slate-950/95']);
    });

    test('at top is not scrolled', () => {
        expect(app.getHeaderScrollState(0).scrolled).toBe(false);
    });

    test('returns fresh arrays (no shared mutable state)', () => {
        const a = app.getHeaderScrollState(100);
        a.add.push('mutated');
        expect(app.getHeaderScrollState(100).add).toEqual(['py-1', 'shadow-xl', 'bg-slate-950/95']);
    });
});

describe('buildSubmissionContext', () => {
    test('passes through provided fields and defaults the budget', () => {
        const ctx = app.buildSubmissionContext({
            name: 'A', email: 'b', phone: 'c', service: 'd', date: 'e', budget: '', details: 'f'
        });
        expect(ctx).toEqual({
            name: 'A', email: 'b', phone: 'c', service: 'd', date: 'e',
            budget: 'Unspecified (PKR)', details: 'f'
        });
    });

    test('keeps an explicit budget', () => {
        expect(app.buildSubmissionContext({ budget: '10 (PKR)' }).budget).toBe('10 (PKR)');
    });

    test('handles missing input object', () => {
        const ctx = app.buildSubmissionContext();
        expect(ctx.budget).toBe('Unspecified (PKR)');
        expect(ctx.name).toBeUndefined();
    });
});

describe('buildMailtoUrl', () => {
    test('targets the contact email', () => {
        const url = app.buildMailtoUrl(sampleContext);
        expect(url.startsWith('mailto:' + app.CONTACT_EMAIL + '?')).toBe(true);
    });

    test('encodes subject with the client name', () => {
        const url = app.buildMailtoUrl(sampleContext);
        const subject = new URL(url).searchParams.get('subject');
        expect(subject).toBe('New Consultation Booking Request - Jane Doe');
    });

    test('body includes every submission field', () => {
        const url = app.buildMailtoUrl(sampleContext);
        const body = new URL(url).searchParams.get('body');
        expect(body).toContain('Client Name: Jane Doe');
        expect(body).toContain('Client Email: jane@example.com');
        expect(body).toContain('Client Phone: +92 300 1234567');
        expect(body).toContain('Required Competency: Web Application');
        expect(body).toContain('Target Launch Budget: 500000 (PKR)');
        expect(body).toContain('Requested Booking Date: 2026-01-01');
        expect(body).toContain(sampleContext.details);
    });
});

describe('buildWhatsAppUrl', () => {
    test('targets the configured phone via the send API', () => {
        const url = app.buildWhatsAppUrl(sampleContext);
        expect(url.startsWith('https://api.whatsapp.com/send?phone=' + app.WHATSAPP_PHONE + '&text=')).toBe(true);
    });

    test('message contains all fields and quoted details', () => {
        const url = app.buildWhatsAppUrl(sampleContext);
        const text = new URL(url).searchParams.get('text');
        expect(text).toContain('*Client Name:* Jane Doe');
        expect(text).toContain('*Client Email:* jane@example.com');
        expect(text).toContain('*Phone:* +92 300 1234567');
        expect(text).toContain('*Requested Service:* Web Application');
        expect(text).toContain('*Calculated Budget:* 500000 (PKR)');
        expect(text).toContain('*Target Date:* 2026-01-01');
        expect(text).toContain('_"' + sampleContext.details + '"_');
    });
});

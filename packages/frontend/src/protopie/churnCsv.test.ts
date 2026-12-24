import { type Protopie } from '@lightdash/common';
import { describe, expect, it } from 'vitest';
import { buildChurnScoresCsv } from './churnCsv';

const makeScore = (
    overrides: Partial<Protopie.ChurnScore>,
): Protopie.ChurnScore => ({
    scoreUuid: 's1',
    projectUuid: 'p1',
    accountKey: 'https://acme.protopie.cloud',
    namespace: 'acme',
    cloudUrl: 'https://acme.protopie.cloud',
    sfAccountName: 'Acme, Inc.',
    accountOwner: 'Kim',
    sfPlanCategory: 'Enterprise',
    sfAccountRegion: 'APAC',
    sfAccountCountry: 'Japan',
    scoredForDate: '2026-12-23',
    lookbackDays: 90,
    configUuid: 'c1',
    configVersion: 8,
    totalPoints: 42.5,
    maxPoints: 100,
    scorePercent: 42.5,
    normalizedScore: 42.5,
    churnScore: 57.5,
    riskBand: 'high',
    factorScores: {},
    computedAt: new Date('2026-12-24T02:00:00.000Z'),
    runUuid: 'r1',
    ...overrides,
});

describe('buildChurnScoresCsv', () => {
    it('writes a header row and one line per score with nulls as empty cells', () => {
        const [header, row] = buildChurnScoresCsv([
            makeScore({ accountOwner: null, sfAccountCountry: null }),
        ]).split('\r\n');
        expect(header).toBe(
            'Account,Namespace,Cloud URL,Account key,Account owner,Plan category,Region,Country,Risk,Health points,Max points,Health score (0-100),Computed at',
        );
        expect(row).toBe(
            '"Acme, Inc.",acme,https://acme.protopie.cloud,https://acme.protopie.cloud,,Enterprise,APAC,,high,42.50,100.00,42.5,2026-12-24T02:00:00.000Z',
        );
    });

    it('quotes commas/quotes and neutralises leading formula characters', () => {
        const [, row] = buildChurnScoresCsv([
            makeScore({ sfAccountName: '=HYPERLINK("x")', namespace: null }),
        ]).split('\r\n');
        expect(row.startsWith('"\'=HYPERLINK(""x"")",')).toBe(true);
    });

    it('falls back to namespace then account key for the Account column', () => {
        const [, row] = buildChurnScoresCsv([
            makeScore({ sfAccountName: null }),
        ]).split('\r\n');
        expect(row.split(',')[0]).toBe('acme');
    });
});

import { type Protopie } from '@lightdash/common';

const CSV_HEADERS = [
    'Account',
    'Namespace',
    'Cloud URL',
    'Account key',
    'Account owner',
    'Plan category',
    'Region',
    'Country',
    'Risk',
    'Health points',
    'Max points',
    'Health score (0-100)',
    'Computed at',
];

type CsvCell = string | number | null;

const escapeCsvCell = (value: CsvCell): string => {
    if (value === null) return '';
    if (typeof value === 'number') return String(value);
    // Neutralise spreadsheet formula injection: Excel/Sheets would evaluate a
    // leading = + - @ (common in free-text SF names) as a formula.
    const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsvRow = (score: Protopie.ChurnScore): CsvCell[] => [
    score.sfAccountName ?? score.namespace ?? score.accountKey,
    score.namespace,
    score.cloudUrl,
    score.accountKey,
    score.accountOwner,
    score.sfPlanCategory,
    score.sfAccountRegion,
    score.sfAccountCountry,
    score.riskBand,
    score.totalPoints.toFixed(2),
    score.maxPoints.toFixed(2),
    score.normalizedScore,
    new Date(score.computedAt).toISOString(),
];

export const buildChurnScoresCsv = (rows: Protopie.ChurnScore[]): string =>
    [CSV_HEADERS, ...rows.map(toCsvRow)]
        .map((line) => line.map(escapeCsvCell).join(','))
        .join('\r\n');

export const downloadChurnScoresCsv = (rows: Protopie.ChurnScore[]) => {
    // UTF-8 BOM so Excel renders non-ASCII account names correctly.
    const blob = new Blob(['\uFEFF', buildChurnScoresCsv(rows)], {
        type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `churn-scores-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Gstr1FilingPage, { filingErrorMessage } from './Gstr1FilingPage';

vi.mock('../context/FYContext', () => ({
  useFY: () => ({ activeFY: { start_date: '2026-04-01', end_date: '2027-03-31' } }),
}));

afterEach(() => vi.useRealTimers());

describe('Gstr1FilingPage', () => {
  it('offers only month and quarter filing presets, even when a financial year is active', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 15));
    const client = new QueryClient();
    try {
      const html = renderToStaticMarkup(
        <QueryClientProvider client={client}>
          <StaticRouter location="/gstr1"><Gstr1FilingPage /></StaticRouter>
        </QueryClientProvider>,
      );
      const labels = [...html.matchAll(/<button[^>]*class="scope-preset[^"]*"[^>]*>([^<]+)<\/button>/g)]
        .map((match) => match[1]);
      expect(labels).toEqual(['Last month', 'This month', 'Last quarter', 'This quarter']);
      expect(html).toMatch(/aria-pressed="true"[^>]*>Last month<\/button>/);
    } finally {
      client.clear();
    }
  });
});

describe('company settings guidance', () => {
  it.each([
    'Company GSTIN is required to generate GSTR-1 export. Please set your company GSTIN in Settings.',
    "Company GSTIN '123' is invalid. Please set a valid 15-character GSTIN in Settings.",
    'Cannot determine Place of Supply from company GSTIN. Please set a valid company GSTIN in Settings.',
  ])('links the Settings text to the company profile: %s', (message) => {
    const html = renderToStaticMarkup(<StaticRouter location="/gstr1">{filingErrorMessage(message)}</StaticRouter>);
    expect(html).toContain('<a href="/settings/company">Settings</a>.');
  });
  it('preserves unrelated messages', () => {
    expect(filingErrorMessage('Check the invoice date.')).toBe('Check the invoice date.');
  });
});

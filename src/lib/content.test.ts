import { describe, expect, it } from 'vitest';
import { eventIsPast, formatDate, SEMINAR_TIME_ZONE } from './dates.ts';
import {
  asPersonRole,
  compareNewestFirst,
  experimentItemFromDoc,
  newsItemFromDoc,
  parseMailingList,
  resolveMaybeAsset,
  seminarItemFromDoc,
  trimPastSeminarForDetail,
  trimPastSeminarForList,
  workshopItemFromDoc
} from './server/content.ts';
import type { CompiledMarkdownDocument } from './frontmatter.ts';
import { SITE_BASE } from './site-config.ts';

function doc(partial: Partial<CompiledMarkdownDocument> & { data?: Record<string, unknown> } = {}): CompiledMarkdownDocument {
  return {
    data: partial.data ?? {},
    bodyHtml: partial.bodyHtml ?? '',
    titleHtml: partial.titleHtml ?? '',
    headingHtml: partial.headingHtml ?? '',
    nameHtml: partial.nameHtml ?? '',
    subtitleHtml: partial.subtitleHtml ?? '',
    locationHtml: partial.locationHtml ?? '',
    summaryHtml: partial.summaryHtml ?? '',
    columnsHtml: partial.columnsHtml ?? []
  };
}

describe('sample content behaviour', () => {
  it('treats seminar clock times as Europe/Amsterdam', () => {
    const winter = seminarItemFromDoc(
      'seminars/sample-winter.md',
      doc({ data: { date: '2026-11-13 16:00', author: 'Ada', title: 'Winter talk' }, titleHtml: 'Winter talk' })
    );
    const summer = seminarItemFromDoc(
      'seminars/sample-summer.md',
      doc({ data: { date: '2026-06-22 16:00', author: 'Ada', title: 'Summer talk' }, titleHtml: 'Summer talk' })
    );
    expect(SEMINAR_TIME_ZONE).toBe('Europe/Amsterdam');
    expect(winter.formattedDate).toBe('13 November 2026 16:00');
    expect(summer.formattedDate).toBe('22 June 2026 16:00');
    expect(winter.timestamp).toBe(Date.UTC(2026, 10, 13, 15, 0));
    expect(summer.timestamp).toBe(Date.UTC(2026, 5, 22, 14, 0));
    expect(formatDate('2026-11-13 16:00', true, SEMINAR_TIME_ZONE).timestamp).toBe(winter.timestamp);
  });

  it('keeps workshop clock times and date ranges in Europe/Amsterdam', () => {
    const seminar = seminarItemFromDoc(
      'seminars/sample-range.md',
      doc({
        data: {
          date: '2026-11-13 16:00',
          end: '2026-11-13 18:00',
          author: 'Ada',
          title: 'Range talk'
        },
        titleHtml: 'Range talk'
      })
    );
    expect(seminar.formattedDate).toBe('13 November 2026 16:00');
    expect(seminar).not.toHaveProperty('end');

    const workshop = workshopItemFromDoc(
      'workshops/sample-time.md',
      doc({
        data: {
          date: '2026-11-13 10:00',
          end: '2026-11-15 17:00',
          title: 'Timed workshop'
        }
      })
    );
    expect(workshop.timestamp).toBe(Date.UTC(2026, 10, 13, 9, 0));
    expect(workshop.dateLabel).toBe('13 November 2026 10:00 – 15 November 2026 17:00');
    expect(workshop.end).toBe('2026-11-15 17:00');
  });

  it('gives a seminar its own page only when it has a body', () => {
    const listed = seminarItemFromDoc(
      'seminars/listed.md',
      doc({ data: { date: '2026-01-16 16:00', author: 'Ada', title: 'Listed' }, titleHtml: 'Listed' })
    );
    const withBody = seminarItemFromDoc(
      'seminars/with-body.md',
      doc({
        data: { date: '2026-01-16 16:00', author: 'Ada', title: 'Body' },
        titleHtml: 'Body',
        bodyHtml: '<p>Abstract.</p>'
      })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('');
    expect(listed.meetingUrl).toBe('');
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/seminars/with-body/`);

    const hybrid = seminarItemFromDoc(
      'seminars/hybrid.md',
      doc({
        data: {
          date: '2026-01-16 16:00',
          author: 'Ada',
          title: 'Hybrid',
          location: 'Room F1.15',
          meeting_link: 'https://example.org/meet'
        },
        titleHtml: 'Hybrid',
        locationHtml: 'Room F1.15'
      })
    );
    expect(hybrid.meetingUrl).toBe('https://example.org/meet');
  });

  it('strips unused fields for already-past seminars while preserving upcoming ones', () => {
    const seminar = seminarItemFromDoc(
      'seminars/sample.md',
      doc({
        data: {
          date: '2026-01-16 16:00',
          author: 'Ada',
          title: 'Talk',
          location: 'Room F1.15',
          meeting_link: 'https://example.org/meet'
        },
        titleHtml: 'Talk',
        locationHtml: 'Room F1.15',
        bodyHtml: '<p>Long abstract.</p>'
      })
    );

    const before = seminar.timestamp - 1;
    expect(trimPastSeminarForList(seminar, before)).toBe(seminar);
    expect(trimPastSeminarForDetail(seminar, before)).toBe(seminar);

    const after = seminar.timestamp;
    expect(trimPastSeminarForList(seminar, after)).toMatchObject({
      slug: 'sample',
      meetingUrl: '',
      abstractHtml: '',
      moreUrl: `${SITE_BASE}/seminars/sample/`
    });
    expect(trimPastSeminarForDetail(seminar, after)).toMatchObject({
      slug: 'sample',
      meetingUrl: '',
      abstractHtml: '<p>Long abstract.</p>'
    });
  });

  it('gives a workshop its own page only when it has a body', () => {
    const listed = workshopItemFromDoc(
      'workshops/listed.md',
      doc({ data: { date: '2026-03-01', title: 'Listed workshop' } })
    );
    const withBody = workshopItemFromDoc(
      'workshops/with-body.md',
      doc({ data: { date: '2026-03-01', title: 'Body workshop' }, bodyHtml: '<p>Programme.</p>' })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('');
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/workshops/with-body/`);
  });

  it('gives an experiment its own page only when it has a body', () => {
    const listed = experimentItemFromDoc(
      'experiments/listed.md',
      doc({
        data: {
          date: '2024-01-01',
          name: 'Listed',
          authors: 'Ada',
          paper: 'https://example.org/listed'
        }
      })
    );
    const withBody = experimentItemFromDoc(
      'experiments/with-body.md',
      doc({
        data: { date: '2024-01-01', name: 'Body', authors: 'Ada' },
        bodyHtml: '<p>Details.</p>'
      })
    );

    expect(listed.hasSubpage).toBe(false);
    expect(listed.moreUrl).toBe('');
    expect(listed.paper).toBe('https://example.org/listed');
    expect(listed.formattedDate).toBe('1 January 2024');
    expect(withBody.hasSubpage).toBe(true);
    expect(withBody.moreUrl).toBe(`${SITE_BASE}/experiments/with-body/`);
  });

  it('hides a mailing list when the email is blank and builds mailto links when it is set', () => {
    expect(parseMailingList({})).toBeNull();
    expect(parseMailingList({ mailing_list_email: '' })).toBeNull();
    expect(parseMailingList({ mailing_list_email: '   ' })).toBeNull();

    const list = parseMailingList({
      mailing_list_email: 'list@example.org',
      mailing_list_name: 'NihilPlus Seminar'
    });
    expect(list?.subscribeHref).toContain('mailto:list@example.org');
    expect(decodeURIComponent(list?.unsubscribeHref ?? '')).toContain(
      'unsubscribe from the mailing list'
    );
  });

  it('maps a news item URL without depending on live files', () => {
    const item = newsItemFromDoc(
      'news/sample.md',
      doc({
        data: { date: '2025-09-02', title: 'Sample news', url: 'assets/pdfs/sample.pdf' },
        titleHtml: 'Sample news',
        bodyHtml: '<p>Body.</p>'
      })
    );
    expect(item.formattedDate).toBe('2 September 2025');
    expect(item.end).toBe('');
    expect(item.url).toBe(`${SITE_BASE}/assets/pdfs/sample.pdf`);
    expect(item.isExternal).toBe(false);

    const ranged = newsItemFromDoc(
      'news/range.md',
      doc({
        data: { date: '2025-09-02', end: '2025-09-05', title: 'Range news' },
        titleHtml: 'Range news'
      })
    );
    expect(ranged.formattedDate).toBe('2 September 2025 – 5 September 2025');
    expect(ranged.end).toBe('2025-09-05');
  });

  it('resolves internal links, fragments, queries, and SITE_BASE prefixes', () => {
    expect(resolveMaybeAsset('/workshops/meets-ai')).toBe(`${SITE_BASE}/workshops/meets-ai/`);
    expect(resolveMaybeAsset(`${SITE_BASE}/workshops/meets-ai/`)).toBe(
      `${SITE_BASE}/workshops/meets-ai/`
    );
    expect(resolveMaybeAsset('news/#sample')).toBe(`${SITE_BASE}/news/#sample`);
    expect(resolveMaybeAsset('/seminars/sample/?from=news')).toBe(
      `${SITE_BASE}/seminars/sample/?from=news`
    );
    expect(resolveMaybeAsset('assets/pdfs/sample.pdf#page=2')).toBe(
      `${SITE_BASE}/assets/pdfs/sample.pdf#page=2`
    );
    expect(resolveMaybeAsset('https://example.org/x')).toBe('https://example.org/x');
  });

  it('sorts dated samples newest-first with slug tie-breakers', () => {
    const older = newsItemFromDoc(
      'news/older.md',
      doc({ data: { date: '2024-01-01', title: 'Older' }, titleHtml: 'Older' })
    );
    const newer = newsItemFromDoc(
      'news/newer.md',
      doc({ data: { date: '2025-01-01', title: 'Newer' }, titleHtml: 'Newer' })
    );
    expect([older, newer].sort(compareNewestFirst).map((item) => item.slug)).toEqual([
      'newer',
      'older'
    ]);

    const first = seminarItemFromDoc(
      'seminars/first.md',
      doc({ data: { date: '2026-01-16 16:00', author: 'Ada', title: 'First' }, titleHtml: 'First' })
    );
    const second = seminarItemFromDoc(
      'seminars/second.md',
      doc({ data: { date: '2026-02-06 16:00', author: 'Ada', title: 'Second' }, titleHtml: 'Second' })
    );
    expect([first, second].sort(compareNewestFirst).map((item) => item.slug)).toEqual([
      'second',
      'first'
    ]);

    const alpha = newsItemFromDoc(
      'news/alpha.md',
      doc({ data: { date: '2025-01-01', title: 'Alpha' }, titleHtml: 'Alpha' })
    );
    const beta = newsItemFromDoc(
      'news/beta.md',
      doc({ data: { date: '2025-01-01', title: 'Beta' }, titleHtml: 'Beta' })
    );
    expect([beta, alpha].sort(compareNewestFirst).map((item) => item.slug)).toEqual(['alpha', 'beta']);
  });

  it('marks an event past after its end, or after its start when the end is missing', () => {
    const start = '2026-11-13 16:00';
    const end = '2026-11-13 18:00';
    const startTs = formatDate(start, true, SEMINAR_TIME_ZONE).timestamp;
    const endTs = formatDate(end, true, SEMINAR_TIME_ZONE).timestamp;

    expect(eventIsPast(start, '', startTs - 1)).toBe(false);
    expect(eventIsPast(start, '', startTs)).toBe(true);
    expect(eventIsPast(start, end, startTs)).toBe(false);
    expect(eventIsPast(start, end, endTs - 1)).toBe(false);
    expect(eventIsPast(start, end, endTs)).toBe(true);

    const noonOnStartDay = Date.UTC(2026, 11, 28, 12, 0);
    expect(eventIsPast('2026-12-28', '', noonOnStartDay)).toBe(false);
    expect(eventIsPast('2026-12-27', '', noonOnStartDay)).toBe(true);
    expect(eventIsPast('2026-12-29', '', noonOnStartDay)).toBe(false);
    expect(eventIsPast('', '', noonOnStartDay)).toBe(false);
  });

  it('rejects unknown role values with the file name', () => {
    expect(asPersonRole('PI', 'people/a.md')).toBe('pi');
    expect(asPersonRole('phd', 'people/a.md')).toBe('phd');
    expect(asPersonRole('project-assistant', 'people/a.md')).toBe('project-assistant');

    expect(() => asPersonRole('main', 'people/a.md')).toThrow(
      'people/a.md: unknown role "main". Expected pi, phd, postdoc, project-assistant, or collaborator.'
    );
    expect(() => asPersonRole('', 'people/a.md')).toThrow(
      'people/a.md: unknown role "(missing)". Expected pi, phd, postdoc, project-assistant, or collaborator.'
    );
  });
});

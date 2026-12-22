# She Plays UK — Production Baseline

| Field | Value |
|---|---|
| Version | 1.0 |
| Baseline date | 22 December 2026 |
| Ticket | SET-03 |
| Purpose | Pre-redevelopment reference for regression testing |

This document records the production website before redevelopment.
It provides a historical reference for identifying regressions and
measuring the impact of future changes.

Measurements are drawn from previously recorded tests and audit
results and have not been rerun for this document.

## 1. Production Environment

| Component | Baseline |
|---|---|
| Website | https://sheplaysuk.co.uk/ |
| Repository | https://github.com/sheplaysuk/sheplaysuk.github.io |
| Remote | upstream |
| Production branch | main |
| Production commit | 55ad5df |
| Development branch | feature/site-structure |
| Development setup commit | 8cf2e72 |
| Hosting | GitHub Pages |
| Domain provider | GoDaddy |
| HTTPS | Enabled |
| Frontend | HTML, CSS and JavaScript |
| Mapping | Leaflet and OpenStreetMap |
| Postcode lookup | Postcodes.io |
| Data source | Google Sheets published CSV |
| Website data | data/clubs.json |
| Data synchronisation | Python and GitHub Actions |

The production website uses a single-page architecture.

The GitHub Actions workflow, "Sync Clubs and Deploy Website",
manages database synchronisation and production deployment.

The workflow runs daily at 04:17 UTC, following pushes to main,
or through manual execution.

Development branch pushes do not trigger production deployment.

The local development process is documented in DEVELOPMENT.md.

## 2. Existing Functionality

The following capabilities form the functional regression baseline.

| Area | Existing functionality |
|---|---|
| Sport selection | Dynamic sport selection with All Sports option |
| Club search | Search by club name |
| Postcode search | UK postcode lookup and radius selection |
| Filtering | Sport, league and competition tier |
| Sorting | Directory result ordering |
| Interactive map | Club markers, clustering, zooming and panning |
| Map styling | Sport-specific markers, clusters and dynamic legend |
| Club information | Club badge, name, competition, venue and contact details |
| Participation | Beginner-friendly, youth team and joining information |
| External links | Official club websites and social media |
| Reset | Restore default search and filter settings |
| Responsive design | Desktop and mobile layouts |
| Error handling | Database failure messages and retry controls |

Only validated club records are included in public directory results.
Individual club information availability depends on the underlying
database record.

The redevelopment must preserve these capabilities unless a change
or removal is explicitly approved.

## 3. Club Database and Sports Coverage

### 3.1 Database Snapshot

| Metric | Baseline |
|---|---:|
| Total database records | 176 |
| Validated clubs | 126 |
| Unvalidated records | 50 |
| Supported sports | 2 |
| Supported competitions | 11 |
| Validated football clubs | 98 |
| Validated rugby union clubs | 28 |

### 3.2 Competition Coverage

| Sport | Tier | Competition |
|---|---:|---|
| Football | 1 | Women's Super League |
| Football | 2 | Women's Super League 2 |
| Football | 3 | Northern Premier Division |
| Football | 3 | Southern Premier Division |
| Football | 4 | Division One North |
| Football | 4 | Division One Midlands |
| Football | 4 | Division One South East |
| Football | 4 | Division One South West |
| Rugby Union | 1 | Premiership Women's Rugby |
| Rugby Union | 2 | Championship 1 North |
| Rugby Union | 2 | Championship 1 South |

### 3.3 Data Management

Club information is maintained in Google Sheets and converted into
JSON through an automated Python synchronisation process.

Club records include identification, classification, branding,
location, contact and participation information.

Club identifiers are retained and are not reused.

Both validated and unvalidated records may be present in the
published CSV and generated JSON. Validation controls directory
visibility and is not a privacy or access control mechanism.

## 4. Performance and Accessibility

### 4.1 Lighthouse Scores

Test date: 21 December 2026.
Tool: Google PageSpeed Insights, Lighthouse 13.8.0.

| Category | Desktop | Mobile |
|---|---:|---:|
| Performance | 96 | 97 |
| Accessibility | 95 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| Agentic Browsing | 0/2 | 2/2 |

### 4.2 Performance Metrics

| Metric | Desktop | Mobile |
|---|---:|---:|
| First Contentful Paint | 0.5s | 1.8s |
| Largest Contentful Paint | 0.5s | 2.3s |
| Total Blocking Time | 10ms | Not recorded |
| Cumulative Layout Shift | 0.126 | Not recorded |
| Speed Index | 0.6s | Not recorded |

Desktop Cumulative Layout Shift exceeds the recommended good
threshold of 0.1. Further investigation was deferred.

Real-user performance data was unavailable.

Automated accessibility scores do not establish full WCAG
compliance. A comprehensive accessibility audit remains outstanding.

## 5. SEO and Search Visibility

### 5.1 SEO Configuration

| Component | Status |
|---|---|
| Page title and meta description | Configured |
| Canonical URL | Configured |
| Open Graph metadata | Configured |
| Twitter card metadata | Configured |
| WebSite structured data | Validated, no errors or warnings |
| robots.txt | Available |
| sitemap.xml | Available, one discovered page |
| Google Search Console | Domain verified |
| Google indexing | Homepage indexed |
| Bing Webmaster Tools | Deferred |
| Google Analytics | Configured but not installed |

Homepage title:

Find Women's Sports Clubs Near You | She Plays UK

Canonical URL:

https://sheplaysuk.co.uk/

The sitemap was successfully processed on 21 December 2026.

A live URL inspection and indexing request were completed on
21 December 2026 following SEO improvements. Completion of the
subsequent indexing request had not been confirmed.

### 5.2 Organic Search Performance

| Metric | 21 December 2026 | 22 December 2026 |
|---|---:|---:|
| Clicks | 0 | 1 |
| Impressions | 2 | 4 |
| Average CTR | 0% | 25% |
| Average position | 10.5 | 6.8 |

The snapshots cover available data from 15–19 December and
15–20 December respectively.

These figures represent a limited initial dataset and are
insufficient to establish reliable trends.

The recorded activity predates the SEO improvements implemented
on 21 December 2026.

## 6. Testing and Audit Evidence

### 6.1 Functional Testing

| Test category | Result |
|---|---|
| Desktop functional testing | 16/16 passed |
| Mobile functional testing | 16/16 passed |
| Keyboard navigation testing | 16/16 passed |
| Local development smoke testing (SET-02) | 7/7 passed |
| Domain and HTTPS variations | 4/4 passed |
| Normal browser console inspection | Passed |
| Normal website resource loading | Passed |

No blocking functional defects were reported during the
completed tests.

Cancelled OpenStreetMap tile requests were observed during
local testing without preventing successful map rendering.

### 6.2 Automated Website Audit

Audit script: scripts/audit_website.py

Baseline report: website-audit_2026-12-22_095851.csv

| Result | Count |
|---|---:|
| OK_LOCAL | 131 |
| OK_HTTP | 115 |
| REDIRECT | 15 |
| MANUAL_REVIEW | 129 |
| POSSIBLY_BROKEN | 0 |
| MISSING_VALUE | 0 |
| Total checks | 390 |

Redirects were reviewed and accepted.

Chelsea, Kenilworth and Trojans website exceptions were
subsequently checked manually and reported as accessible.

An Actonians website link issue was corrected and subsequently
returned a successful HTTP response.

Manual verification of 126 social media links remains outstanding.

### 6.3 Data Loading and Resilience

Under restricted network conditions, sport selection, map tiles
and club badges experienced delayed loading.

Normal functionality resumed following successful resource loading.

A simulated club database failure produced visible error messages.
Normal operation resumed when the resource became available again.

Recovery through the retry control alone was not fully verified.

## 7. Known Limitations and Outstanding Work

| Area | Outstanding issue or limitation |
|---|---|
| Performance | Desktop CLS of 0.126 |
| Accessibility | Desktop score of 95; full accessibility audit outstanding |
| Agentic browsing | Desktop score of 0/2 not investigated |
| Loading feedback | Sport selection and map loading indicators |
| Resilience | Map, postcode API, invalid postcode and empty-result scenarios |
| Recovery | Database retry behaviour not fully verified |
| Data quality | County naming and geographical classification |
| External links | 126 social media links require manual verification |
| Branding | Club badge visual accuracy not comprehensively verified |
| Security | Comprehensive code, configuration and account review outstanding |
| Privacy | External service and privacy obligations require review |
| Recovery planning | Backup and recovery assessment deferred |
| Analytics | Website engagement tracking not installed |

The existing independence and intellectual property disclaimer
does not establish permission to use third-party branding.

Outstanding issues must be tracked through the relevant project
workstreams. Deferred activities must not be treated as resolved.

## 8. Regression Comparison and Document Control

### 8.1 Regression Comparison

Following redevelopment, compare the updated website against
this baseline to verify:

- Existing functionality has been preserved.
- Club records remain correctly represented.
- Desktop and mobile layouts operate correctly.
- Performance and accessibility have not materially regressed.
- Existing production URLs and SEO configuration remain valid.
- Automated database synchronisation remains operational.
- No unexpected console errors or resource failures are introduced.

Approved database updates and functional changes must be
distinguished from unintended regressions.

Detailed testing, security and release procedures will be
maintained through their respective project workstreams.

### 8.2 Supporting Evidence

- Production commit: 55ad5df.
- Development setup tickets: SET-01 and SET-02.
- Development documentation: DEVELOPMENT.md.
- Automated website audit: 22 December 2026.
- PageSpeed Insights assessment: 21 December 2026.
- Google Search Console snapshots: 21 and 22 December 2026.
- Existing functional and keyboard navigation test results.
- Initial restricted connection and database failure tests.

### 8.3 Document Maintenance

This document represents a historical production snapshot.

It must not be continuously overwritten to reflect subsequent
development changes. Future measurements should be recorded
separately and compared against this baseline.

Factual corrections may be made through controlled documentation
changes.

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial pre-redevelopment production baseline |

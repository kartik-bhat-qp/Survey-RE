'use client';

import { useMemo, useState } from 'react';
import {
  ANALYTICS_2_DASHBOARD_REPORT,
  type Analytics2DashboardQuestion,
} from '@/data/mock-analytics-2';
import styles from './AnalyticsDashboardReport.module.css';

interface AnalyticsDashboardReportProps {
  onAction: (message: string) => void;
}

function formatPct(value: number): string {
  return Number.isInteger(value) ? `${value}%` : `${value}%`;
}

function QuestionChart({ question }: { question: Analytics2DashboardQuestion }) {
  const maxPct = Math.max(...question.answers.map((answer) => answer.pct), 1);

  return (
    <article className={styles.questionCard}>
      <h2 className={styles.questionTitle}>{question.title}</h2>
      {question.chart === 'bars' ? (
        <ul className={styles.legend}>
          {question.answers.map((answer) => (
            <li key={answer.label}>
              <span className={styles.legendDot} aria-hidden />
              {answer.label} : {formatPct(answer.pct)}
            </li>
          ))}
        </ul>
      ) : null}
      <div className={styles.tableWrap}>
        <table className={styles.answerTable}>
          <thead>
            <tr>
              <th scope="col">Answer</th>
              <th scope="col" className={styles.numCol}>
                Count
              </th>
              <th scope="col" className={styles.numCol}>
                Percent
              </th>
              <th scope="col" className={styles.barCol}>
                <span className={styles.scale}>
                  <span>20%</span>
                  <span>40%</span>
                  <span>60%</span>
                  <span>80%</span>
                  <span>100%</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {question.answers.map((answer) => (
              <tr key={answer.label}>
                <td>{answer.label}</td>
                <td className={styles.numCol}>{answer.count.toLocaleString()}</td>
                <td className={styles.numCol}>{formatPct(answer.pct)}</td>
                <td className={styles.barCol}>
                  <div className={styles.barTrack} aria-hidden>
                    <div
                      className={styles.barFill}
                      style={{ width: `${Math.max((answer.pct / maxPct) * 100, answer.pct === 0 ? 0 : 2)}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
            <tr className={styles.totalRow}>
              <td>Total</td>
              <td className={styles.numCol}>{question.total.toLocaleString()}</td>
              <td className={styles.numCol} colSpan={2}>
                {question.total === 0 ? 'n = 0' : '100 %'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  );
}

export function AnalyticsDashboardReport({ onAction }: AnalyticsDashboardReportProps) {
  const report = ANALYTICS_2_DASHBOARD_REPORT;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(report.pages.length, 9);
  const activePage = useMemo(
    () => report.pages.find((entry) => entry.id === page) ?? report.pages[0],
    [page, report.pages]
  );

  async function copyShareLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(report.shareUrl);
      onAction('Dashboard link copied');
    } catch {
      onAction(`Share link: ${report.shareUrl}`);
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.toolbar}>
        <h1 className={styles.screenTitle}>Dashboard</h1>
        <span className={styles.meta}>Shared report view</span>
        <span className={styles.spacer} />
        <button type="button" className={styles.ghostBtn} onClick={() => void copyShareLink()}>
          <span className="wm-link" aria-hidden />
          Copy link
        </button>
        <button
          type="button"
          className={styles.ghostBtn}
          onClick={() => onAction('Dashboard export started')}
        >
          <span className="wm-download" aria-hidden />
          Export
        </button>
      </div>

      <div className={styles.report}>
        <header className={styles.reportHeader}>
          <h2 className={styles.reportTitle}>{report.title}</h2>
        </header>

        <section className={styles.stats} aria-label="Survey statistics">
          {report.stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>{stat.label}</div>
            </div>
          ))}
        </section>

        {page === 1 ? (
          <section className={styles.mapCard} aria-label="Response Distribution">
            <div className={styles.mapPanel}>
              <div className={styles.mapTitle}>Response Distribution</div>
              <div className={styles.mapVisual} aria-hidden>
                <svg viewBox="0 0 360 180" className={styles.mapSvg}>
                  <rect width="360" height="180" fill="#eef6fc" />
                  <path
                    d="M52 58c18-22 48-28 72-18 14 6 22 20 38 22 20 2 34-16 54-14 26 2 42 24 66 28 18 3 34-6 48 8 8 8 6 22-2 30-18 18-48 14-70 24-24 11-42 34-70 34-30 0-48-24-76-30-22-5-42 4-58-10-12-11-10-28-2-40z"
                    fill="#9ec9ef"
                  />
                  <path
                    d="M248 46c12-10 28-8 38 2 8 8 8 20 2 28-10 12-28 14-40 6-10-7-12-22 0-36z"
                    fill="#5aa6e5"
                  />
                  <circle cx="248" cy="78" r="5" fill="#1b87e6" />
                  <circle cx="198" cy="92" r="18" fill="#1b87e6" opacity="0.85" />
                  <circle cx="188" cy="98" r="7" fill="#0b5fa8" />
                  <text x="12" y="168" fill="#64748b" fontSize="10">
                    0
                  </text>
                  <text x="320" y="168" fill="#64748b" fontSize="10">
                    1200
                  </text>
                </svg>
                <div className={styles.mapControls}>
                  <button type="button" aria-label="Zoom in" onClick={() => onAction('Map zoomed in')}>
                    +
                  </button>
                  <button type="button" aria-label="Zoom out" onClick={() => onAction('Map zoomed out')}>
                    −
                  </button>
                </div>
              </div>
            </div>
            <div className={styles.countryPanel}>
              <table className={styles.countryTable}>
                <thead>
                  <tr>
                    <th scope="col">Countries</th>
                    <th scope="col" className={styles.numCol}>
                      Responses
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.countries.map((country) => (
                    <tr key={country.code}>
                      <td>
                        <span className={styles.countryCode}>{country.code}</span>
                        <span className={styles.countryName}>{country.name}</span>
                      </td>
                      <td className={styles.numCol}>{formatPct(country.pct)}</td>
                    </tr>
                  ))}
                  <tr className={styles.totalRow}>
                    <td>Total</td>
                    <td className={styles.numCol}>100.00%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <div className={styles.questions}>
          {activePage.questions.map((question) => (
            <QuestionChart key={question.id} question={question} />
          ))}
          {page > report.pages.length ? (
            <div className={styles.emptyPage}>
              <p>No widgets on this page yet.</p>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => onAction('Add widget opened')}
              >
                Add widget
              </button>
            </div>
          ) : null}
        </div>

        <nav className={styles.pagination} aria-label="Dashboard pages">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              className={pageNumber === page ? styles.pageBtnActive : styles.pageBtn}
              aria-current={pageNumber === page ? 'page' : undefined}
              onClick={() => setPage(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
        </nav>

        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.poweredBy}
            onClick={() => onAction('Opened QuestionPro')}
          >
            Powered by QuestionPro
          </button>
        </footer>
      </div>
    </div>
  );
}

'use client';

import { useParams, usePathname } from 'next/navigation';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import ConjointReportView from '@/components/reports/conjoint/ConjointReportView';
import CrosstabReportView from '@/components/reports/crosstab/CrosstabReportView';
import { MOCK_CONJOINT_REPORT } from '@/data/mock-conjoint-report';
import { MOCK_CROSSTAB_REPORT } from '@/data/mock-crosstab-report';
import { useBiCatalog } from '@/hooks/useBiCatalog';
import { reportCatalog } from '@/data/mock-reports';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { getSectionBasePath, withSectionBasePath } from '@/lib/section-base-path';

export default function ReportDetailPage() {
  const params = useParams();
  const pathname = usePathname();
  const { showToast } = useWuShowToast();
  const reportId = Number(params.id);
  const { items: reports } = useBiCatalog(reportCatalog);
  const report = reports.find(item => item.id === reportId);
  const basePath = getSectionBasePath(pathname);
  const reportsPath = withSectionBasePath(basePath, '/reports');

  if (!report) {
    return <EmptyState icon="wc-report" title="Report not found" description="This report is unavailable."
      action={<Link href={reportsPath}>Back to reports</Link>} />;
  }

  if (report.typeId === 'conjoint') {
    return (
      <ConjointReportView
        reportName={report.name}
        questionLabel={report.questionLabel ?? MOCK_CONJOINT_REPORT.questionLabel}
        surveyName={report.surveyName ?? MOCK_CONJOINT_REPORT.surveyName}
        reportsHref={reportsPath}
        onExport={() => showToast({ message: 'Export started.', variant: 'success' })}
        onShare={() =>
          showToast({
            message: 'Share link copied.',
            variant: 'success',
          })
        }
      />
    );
  }

  return (
    <CrosstabReportView
      key={report.id}
      reportName={report.name}
      surveyName={report.surveyName ?? MOCK_CROSSTAB_REPORT.surveyName}
    />
  );
}

import { EmployeeExperienceShell } from '@/components/employee-experience/EmployeeExperienceShell';

export default function EmployeeExperienceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EmployeeExperienceShell>{children}</EmployeeExperienceShell>;
}

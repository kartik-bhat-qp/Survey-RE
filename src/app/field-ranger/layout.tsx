export default function FieldRangerLayout({ children }: { children: React.ReactNode }) {
  // Field brings its own header, sidebar, and footer — no host shell.
  return children;
}

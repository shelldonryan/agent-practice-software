export default function CallToAction({ label }: { label: string }) {
  return (
    <a className="cta-link" href="#produtos">
      {label} <span aria-hidden="true">↗</span>
    </a>
  );
}

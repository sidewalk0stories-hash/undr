/** Il logo undr: "UN" sopra "DR", come nel logo disegnato. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`logo ${className}`} role="img" aria-label="undr">
      <span>U</span>
      <span>N</span>
      <span>D</span>
      <span>R</span>
    </div>
  );
}

/** Breve aiuto che compare appena entrati e poi svanisce da solo. */
export default function Hint() {
  return (
    <p className="museum-hint" aria-live="polite">
      Trascina per guardarti intorno. Usa ▲ e ▼ per muoverti, oppure tocca un’opera per andarci.
    </p>
  );
}

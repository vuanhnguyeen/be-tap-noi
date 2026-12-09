/** Soft sky with drifting clouds behind every screen. Decorative only. */
export function SkyBackdrop() {
  return (
    <div className="sky" aria-hidden="true">
      <span className="sky-sun" />
      <span className="sky-cloud sky-cloud-1" />
      <span className="sky-cloud sky-cloud-2" />
      <span className="sky-cloud sky-cloud-3" />
      <span className="sky-hill sky-hill-1" />
      <span className="sky-hill sky-hill-2" />
    </div>
  );
}

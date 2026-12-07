/** A hairline either side of ✧ ☽ ✧, in clay or sage. At most once between two sections. */
export function MysticDivider({ tone = 'clay' }: { tone?: 'clay' | 'sage' }) {
  return (
    <div className={'tlp-divider' + (tone === 'sage' ? ' tlp-divider--sage' : '')} role="separator">
      <span className="ln" />
      <span className="gl" aria-hidden="true">
        ✧ ☽ ✧
      </span>
      <span className="ln" />
    </div>
  );
}

// The TDS mark: a pill in one colour (currentColor), with light T, D and S cut out of it.
// The header and the home card of tenant-docsite show it. Each place gives its own mask ID, so the IDs stay unique on a page.

export default function TdsMark({className, cutId}: {className: string; cutId: string}) {
  return (
    <svg className={className} viewBox="0 0 52 32" aria-hidden="true" focusable="false">
      <mask id={cutId} maskUnits="userSpaceOnUse" x="0" y="0" width="52" height="32">
        <rect width="52" height="32" fill="#fff" />
        <g fill="none" stroke="#000" strokeLinecap="round" strokeLinejoin="round">
          <path strokeWidth="2.8" d="M11.2 10.6H18.6M14.9 10.6V21.4" />
          <path strokeWidth="2.8" d="M23 10.6V21.4H25.4A5.4 5.4 0 0 0 25.4 10.6Z" />
          <path
            strokeWidth="2.6"
            d="M41.01 12.01C40.49 11.1 39.71 10.6 38.8 10.6C37.57 10.6 36.72 11.51 36.72 12.84C36.72 14.34 37.76 15 38.93 15.5C40.23 16.08 41.2 16.83 41.2 18.66C41.2 20.32 40.23 21.4 38.8 21.4C37.76 21.4 36.92 20.82 36.4 19.9"
          />
        </g>
      </mask>
      <rect x="0.5" y="2" width="51" height="28" rx="14" fill="currentColor" mask={`url(#${cutId})`} />
    </svg>
  );
}

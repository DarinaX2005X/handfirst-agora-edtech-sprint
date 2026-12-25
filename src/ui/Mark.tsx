/** The sign of the site: a hand opening like the flower on the floor tiles. */
export function Mark({ size = 32 }: { size?: number }) {
  const petal = (length: number, width: number) =>
    `M0 0 Q${width} ${-length * 0.52} 0 ${-length} Q${-width} ${-length * 0.52} 0 0Z`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="currentColor" transform="translate(25.5 35)">
        {[
          [-33, 29, 7.4],
          [-11, 33, 7.8],
          [11, 32, 7.6],
          [32, 27, 6.9],
          [-78, 23, 7.6],
        ].map(([turn, length, width]) => (
          <path key={turn} d={petal(length, width)} transform={`rotate(${turn})`} />
        ))}
        <circle cy="1.5" r="8.6" />
      </g>
    </svg>
  );
}

function Vessel({ x, level, name }) {
  const height = Math.min(100, Math.max(0, level || 0))
  return (
    <g transform={'translate(' + x + ' 0)'}>
      <path
        d="M-50 182V66Q0 42 50 66V182Q0 198 -50 182Z"
        fill="url(#steel)"
        stroke="#a2b9ce"
        strokeWidth="2"
      />
      <rect x="-43" y={178 - height} width="86" height={height} fill="url(#water)" />
      <path d="M-44 79H44M-44 179H44" stroke="#7192a9" strokeDasharray="4 5" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={'M-42 ' + (78 + i * 25) + 'h11'} stroke="#b3ddff" />
      ))}
      <text y="135" fill="white" fontSize="20" fontWeight="600">
        {level == null ? '—' : Math.round(level) + '%'}
      </text>
      <text y="221">{name}</text>
    </g>
  )
}

export default function ProcessDiagram({ inlet, storage, flow, pressure, running, valve, dosing }) {
  const active = running && valve && flow > 0
  return (
    <svg
      role="img"
      aria-label="Raw water flows from TK-101 through pump P-101, filter FL-101, valve XV-101 and dosing to treated water tank TK-103"
      viewBox="0 0 850 244"
      width="100%"
      textAnchor="middle"
      fontSize="15"
      fill="#c6d6e8"
      fontFamily="ui-monospace, monospace"
    >
      <defs>
        <linearGradient id="steel">
          <stop stopColor="#1a3047" />
          <stop offset=".48" stopColor="#344c65" />
          <stop offset="1" stopColor="#172940" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#229cce" />
          <stop offset="1" stopColor="#115582" />
        </linearGradient>
        <pattern id="mesh" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 0L8 8M8 0L0 8" stroke="#6691b1" strokeWidth="1" />
        </pattern>
      </defs>
      <path
        d="M108 150H322V104H730M616 104V55"
        fill="none"
        stroke="#425b72"
        strokeWidth="11"
        strokeLinejoin="round"
      />
      <path
        d="M108 150H322V104H730"
        fill="none"
        stroke={active ? '#41dfbf' : '#768ba1'}
        strokeWidth="3"
        strokeDasharray="9 10"
        className={active ? 'flowing' : ''}
      />
      <Vessel x={77} level={inlet} name="TK-101" />
      <Vessel x={770} level={storage} name="TK-103" />
      <path d="M194 181L227 142L260 181Z" fill="#425b72" />
      <circle
        cx="227"
        cy="150"
        r="29"
        fill="#102738"
        stroke={running ? '#48dfbb' : '#9cb1ca'}
        strokeWidth="3"
      />
      <path d="M217 135L242 150L217 165Z" fill={running ? '#48dfbb' : '#9cb1ca'} />
      <path d="M227 119V70M398 60V41" stroke="#7c99b3" strokeDasharray="4 4" />
      <rect
        x="357"
        y="58"
        width="82"
        height="126"
        rx="26"
        fill="url(#steel)"
        stroke="#9bb8d1"
        strokeWidth="2"
      />
      <rect x="364" y="83" width="68" height="71" fill="url(#mesh)" />
      <path
        d="M358 82H438M358 157H438M518 104V79H501H535"
        fill="none"
        stroke="#9bb8d1"
        strokeWidth="3"
      />
      <path
        d="M494 86L542 122V86L494 122Z"
        fill={valve ? '#48dfbb' : '#8a9fb6'}
        stroke="#132033"
        strokeWidth="2"
      />
      <circle
        cx="616"
        cy="55"
        r="18"
        fill="#1b3949"
        stroke={dosing ? '#48dfbb' : '#8a9fb6'}
        strokeWidth="2"
      />
      <path d="M607 49L616 65L625 49Z" fill={dosing ? '#48dfbb' : '#8a9fb6'} />
      <text x="227" y="221">
        P-101
      </text>
      <text x="398" y="221">
        FL-101
      </text>
      <text x="518" y="151">
        XV-101
      </text>
      <text x="616" y="24">
        DP-101
      </text>
      <text fill="#82cfff" x="227" y="39">
        FT-101
      </text>
      <text fill="white" x="227" y="61">
        {flow == null ? '—' : flow.toFixed(1) + ' m³/h'}
      </text>
      <text fill="#82cfff" x="398" y="28">
        {pressure == null ? '—' : pressure.toFixed(2) + ' bar'}
      </text>
    </svg>
  )
}

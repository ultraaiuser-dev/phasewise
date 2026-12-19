import { useId } from "react";

export const features = [
  ["Hair", "Waves", "Bob", "Curls", "Quiff", "Bun"],
  ["Eyes", "Hazel", "Ocean", "Wink", "Emerald", "Closed"],
  ["Expression", "Grin", "Smile", "Surprised", "Laugh", "Pout"],
  ["Face base", "Honey", "Umber", "Peach", "Bronze", "Almond"],
];
export function Portrait({ code = "0000" }: { code?: string }) {
  const [hair, eyes, mouth, face] = code.split("").map(Number);
  const id = useId().replace(/:/g, "");
  const paint = (key: string) => "url(#" + id + key + ")";
  const [skin, shadow] = [
    ["#ffc08e", "#d66c55"],
    ["#aa6449", "#633039"],
    ["#ffddc1", "#f29c86"],
    ["#d88c58", "#90423e"],
    ["#edac83", "#b95848"],
  ][face];
  const [base, shine] = [
    ["#251938", "#614266"],
    ["#892e43", "#f17152"],
    ["#201531", "#503351"],
    ["#99511f", "#ffd35e"],
    ["#40216c", "#ac76f8"],
  ][hair];
  const outline = "#1c1331";
  return (
    <svg
      className="portrait"
      viewBox="0 0 320 340"
      role="img"
      aria-label={features.map((f, i) => f[Number(code[i]) + 1]).join(", ")}
      stroke={outline}
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {[
          [skin, shadow],
          [shine, base],
          ["#ffde64", "#ef7328"],
          ["#fff5eb", "#ffd5c7"],
        ].map(([a, b], i) => (
          <linearGradient key={i} id={id + i} x2=".35" y2="1">
            <stop stopColor={a} />
            <stop offset={i === 0 ? ".63" : ".9"} stopColor={i === 0 ? a : b} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      {hair === 4 && <circle cx="163" cy="49" r="46" fill={paint("1")} />}
      <path
        fill={base}
        d={
          hair === 1
            ? "M49 228Q65 207 56 143C38 -9 277 -23 266 143Q258 214 277 226Q226 260 49 228Z"
            : "M68 163C17 41 119 16 162 25C254 9 296 90 251 163Z"
        }
      />
      <path
        fill={paint("2")}
        d="M34 305Q38 280 84 263Q28 215 107 220L205 220Q292 211 236 264Q279 282 286 305Q160 369 34 305Z"
      />
      <path
        fill="#bd4826"
        d="M81 237Q94 272 160 287Q226 267 239 236Q163 213 81 237Z"
      />
      <path fill={shadow} d="M128 210L124 250Q162 286 196 250L192 210Z" />
      <path
        fill={skin}
        stroke="none"
        d="M131 241Q162 257 190 242L191 249Q162 276 130 249Z"
      />
      <path
        fill={paint("2")}
        d="M69 225Q41 262 163 287L154 303Q39 277 69 225ZM251 225Q278 259 154 303L146 288Q250 251 251 225Z"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(320 0) scale(-1 1)" : ""}>
          <path d="M100 284L96 320" strokeWidth="8" />
          <path d="M100 284L96 320" stroke="#fff3c7" strokeWidth="4" />
          <path
            d="M72 315L68 299M52 293L72 281"
            stroke="#ffe891"
            strokeWidth="5"
          />
          <path fill={skin} d="M85 151C38 112 40 202 88 197Z" />
          <path d="M64 158Q74 158 77 179L69 175" stroke={shadow} fill="none" />
        </g>
      ))}
      <path
        fill={paint("0")}
        d={
          [
            "M76 116Q67 200 104 224Q160 271 216 224Q253 200 244 116",
            "M74 116L82 203Q88 245 160 247Q232 245 238 203L246 116",
            "M73 116Q53 244 160 249Q267 244 247 116",
            "M75 116Q65 220 132 247Q160 265 188 247Q255 220 245 116",
            "M76 116L85 195Q95 232 160 257Q225 232 235 195L244 116",
          ][face] + " Q160 -18 76 116Z"
        }
      />
      <path
        fill={shadow}
        opacity=".42"
        stroke="none"
        d="M77 140L83 175L94 127Q130 140 173 96Q193 129 230 129L239 169L243 100L164 63L80 107Z"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(320 0) scale(-1 1)" : ""}>
          <ellipse
            cx="104"
            cy="186"
            rx="19"
            ry="9"
            fill="#fa6266"
            stroke="none"
            opacity=".32"
          />
          <path
            fill={base}
            strokeWidth="2"
            d={
              mouth === 4
                ? "M96 136Q101 126 139 141L139 146Z"
                : "M95 136Q112 119 137 129L137 135Q114 130 95 136Z"
            }
          />
          {eyes === 4 || (eyes === 2 && side) ? (
            <path d="M100 164Q116 148 135 164" fill="none" strokeWidth="6" />
          ) : (
            <g>
              <path
                fill={paint("3")}
                strokeWidth="2.5"
                d="M98 159C102 139 138 134 138 164Q119 181 101 166Z"
              />
              <ellipse
                cx="120"
                cy="158"
                rx="13"
                ry="15"
                fill={["#a95822", "#418de2", "#80462a", "#1aab94"][eyes]}
                strokeWidth="2"
              />
              <ellipse
                cx="120"
                cy="155"
                rx="9"
                ry="12"
                fill={outline}
                stroke="none"
              />
              <circle cx="115" cy="151" r="4.5" fill="white" stroke="none" />
              <circle cx="125" cy="163" r="2" fill="#fff" stroke="none" />
              <path
                d="M95 154Q102 160 105 150Q121 134 136 152"
                fill="none"
                strokeWidth="4"
              />
            </g>
          )}
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={98 + 9 * i}
              cy={183 + (i % 2) * 5}
              r="1.7"
              fill="#763438"
              opacity=".6"
              stroke="none"
            />
          ))}
        </g>
      ))}
      <path
        d="M159 167L151 183Q155 190 166 186"
        fill={shadow}
        stroke="#823d3a"
        strokeWidth="2.3"
      />
      <path
        d={
          [
            "M132 200Q160 207 188 198C183 227 144 231 132 200Z",
            "M139 204Q160 219 183 200",
            "M150 212a10 13 0 1 0 20 0a10 13 0 1 0 -20 0",
            "M130 198Q161 208 190 196Q184 232 160 230Q136 230 130 198Z",
            "M143 214Q160 204 177 214",
          ][mouth]
        }
        fill={["white", "none", "#601f39", "#501a36", "none"][mouth]}
        strokeWidth="3.4"
      />
      {mouth === 3 && (
        <path
          d="M144 221Q160 212 176 221Q159 236 144 221"
          fill="#fc7190"
          stroke="none"
        />
      )}
      <path d="M154 232L165 232" stroke={shadow} strokeWidth="3" />
      <path
        fill={paint("1")}
        d={
          [
            "M78 159Q68 151 63 130Q43 120 48 87L59 94Q46 58 91 49Q85 37 89 24Q112 41 141 21Q182 -2 207 27L205 12Q229 17 237 45Q277 51 267 93L279 87Q280 117 253 134L242 159L231 111Q200 117 176 75Q161 116 105 119L118 103Q91 119 85 116Z",
            "M62 198Q16 17 156 26Q291 13 258 200L230 115L147 116L140 92L134 116L94 116Z",
            "M78 159Q50 146 61 113C21 107 33 63 62 63C48 34 86 15 105 30C113 5 143 3 157 20C180 -3 213 9 216 29C251 16 277 40 260 67C293 73 289 109 259 116Q268 146 243 159L233 109Q204 127 183 101Q156 125 134 101Q101 131 87 109Z",
            "M77 159Q44 72 88 63Q116 -4 198 20L227 8L218 30L260 24Q257 45 237 59Q280 64 243 159L223 96Q183 112 110 88L93 108Z",
            "M77 157Q24 41 154 42Q290 34 243 159L225 110Q171 96 154 74Q127 109 91 112Z",
          ][hair]
        }
      />
      <path
        d={
          [
            "M75 82Q98 90 139 55Q159 38 181 41M194 52Q211 81 242 83M107 90L131 78",
            "M83 92Q104 54 140 49M163 51Q192 53 211 77",
            "M70 84Q64 55 97 56M119 47Q138 29 152 49M175 62Q189 38 210 56M223 83Q241 70 249 87",
            "M96 65Q139 31 193 46L218 43M131 66Q156 74 178 68",
            "M85 87Q121 84 142 56M172 54Q190 82 228 88M138 28Q152 15 174 21",
          ][hair]
        }
        fill="none"
        stroke="#fff2dc"
        opacity=".22"
        strokeWidth="8"
      />
    </svg>
  );
}
export function Cube() {
  return (
    <svg
      viewBox="0 0 32 34"
      width="29"
      height="31"
      aria-hidden="true"
      stroke="#291849"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      {[
        "matrix(1 .5 0 1 2 9)",
        "matrix(1 -.5 0 1 16 16)",
        "matrix(1 -.5 1 .5 2 9)",
      ].map((transform, i) => (
        <g transform={transform} key={i}>
          {[
            "#ff7058",
            "#ffe35b",
            "#fc527a",
            "#56d6ee",
            "#67e6ae",
            "#a38aff",
            "#ffe35b",
            "#ff8974",
            "#ffeffc",
            "#56d6ee",
            "#ffcb49",
            "#67e6ae",
          ]
            .slice(i * 4, i * 4 + 4)
            .map((fill, j) => (
              <rect
                key={j}
                x={(j % 2) * 7}
                y={Math.floor(j / 2) * 7}
                width="7"
                height="7"
                fill={fill}
              />
            ))}
        </g>
      ))}
    </svg>
  );
}

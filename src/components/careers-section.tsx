"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ApplicationForm } from "@/components/application-form";

/** Faint road network behind the whole section. `sweep` is the animation delay of the amber pulse that runs down that road. */
const roads: { d: string; sweep?: string }[] = [
  { d: "M-20 150C300 110 520 250 800 200S1250 70 1460 130", sweep: "0s" },
  { d: "M-20 520C200 470 380 620 640 560S1100 420 1460 500" },
  { d: "M-20 940C260 900 500 1020 780 970S1200 860 1460 920", sweep: "-8s" },
  { d: "M120 -20C160 240 60 520 180 760S260 1060 220 1220" },
  { d: "M700 -20C660 220 760 420 700 640S640 1000 720 1220", sweep: "-4s" },
  { d: "M1300 -20C1260 300 1380 520 1290 760S1240 1020 1320 1220", sweep: "-12s" },
  { d: "M-20 340C400 380 900 300 1460 360" },
  { d: "M-20 740C500 710 1000 800 1460 720", sweep: "-6s" },
  { d: "M-20 1120C420 1080 980 1160 1460 1100" },
];
const junctions = [[800, 200], [640, 560], [780, 970], [180, 760], [700, 640], [1290, 760]];

/** The truck's route on the journey map, through the three stops. */
const route = "M20 280C112 280 144 188 240 188S376 88 468 88";
const sideRoads = [
  "M0 196C70 200 150 150 240 188",
  "M240 188C300 250 380 290 500 300",
  "M340 10C360 40 410 80 468 88",
  "M120 360C130 320 150 290 160 250",
];

/**
 * "What happens next": the journey map's stops on wider screens, a plain list on phones.
 * `at` is the fraction of the loop when the truck reaches the stop; x, y and anchor place its map label.
 */
const steps = [
  { title: "Apply online", lines: ["Share your experience", "and your résumé."], at: 0, x: 6, y: 315, anchor: "start" },
  { title: "We reach out", lines: ["Our team reviews it and", "follows up by email."], at: 0.35, x: 226, y: 223, anchor: "start" },
  { title: "Join the team", lines: ["Talk through the role and", "start moving freight."], at: 0.7, x: 448, y: 5, anchor: "end" },
] as const;

// Every journey animation is SMIL on one clock, so pauseAnimations() stops them all in step.
const loop = { dur: "7s", repeatCount: "indefinite" } as const;
const easeInOut = ".42 0 .58 1;0 0 1 1";
/** Seconds into the loop when the truck has arrived and every stop is lit. Reduced motion shows this frame, still. */
const arrived = 6.3;

/** Switches an attribute from `off` to `on` as the truck reaches a stop, and back as the loop ends. */
function Lit({ attributeName, off, on, at }: { attributeName: string; off: string; on: string; at: number }) {
  return <animate attributeName={attributeName} values={`${off};${off};${on};${on};${off}`} keyTimes={`0;${(at - 0.01).toFixed(2)};${(at + 0.01).toFixed(2)};0.96;1`} {...loop} />;
}

/** An amber ring that pulses out from a stop. */
function Ring({ x, y, r, keyTimes, opacity, scale }: { x: number; y: number; r: number; keyTimes: string; opacity: string; scale: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="none" stroke="#f2b365" strokeWidth="2" opacity="0">
        <animate attributeName="opacity" values={opacity} keyTimes={keyTimes} {...loop} />
        <animateTransform attributeName="transform" type="scale" values={scale} keyTimes={keyTimes} {...loop} />
      </circle>
    </g>
  );
}

/** The Careers section. Owns the one pause switch for the backdrop, the journey map and the photo drift. */
export function CareersSection({ children }: { children: React.ReactNode }) {
  const [paused, setPaused] = useState(false);
  const journey = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = journey.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.pauseAnimations();
      svg.setCurrentTime(arrived);
    } else if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [paused]);

  return (
    <section className={paused ? "careers routes-paused" : "careers"} id="careers" aria-labelledby="careers-title">
      <svg className="careers-backdrop" viewBox="0 0 1440 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {roads.map(({ d }) => (
          <path key={d} d={d} />
        ))}
        {junctions.map(([cx, cy]) => (
          <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r="3" />
        ))}
        {roads.map(({ d, sweep }) =>
          sweep ? <path key={`sweep ${d}`} className="sweep" d={d} pathLength={200} style={{ ["--delay" as string]: sweep }} /> : null,
        )}
      </svg>
      <div className="shell section careers-grid">
        <div className="careers-copy">
          {children}
          <div className="careers-visual">
            <div className="careers-journey">
              <svg
                ref={journey}
                viewBox="0 0 500 390"
                role="img"
                aria-label={`What happens next: ${steps.map((step, i) => `${i + 1}, ${step.title.toLowerCase()}`).join(". ")}.`}
              >
                <text className="eyebrow" y="13">What happens next</text>
                {sideRoads.map((d) => (
                  <path key={d} d={d} fill="none" stroke="#1f3d4c" strokeWidth="5" strokeLinecap="round" />
                ))}
                <path d={route} fill="none" stroke="#24434f" strokeWidth="12" strokeLinecap="round" />
                <path d={route} fill="none" stroke="#5b7480" strokeWidth="1.2" strokeDasharray="6 8" />
                <path className="careers-trail" d={route} pathLength={100} fill="none" stroke="#f2b365" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="100 100" strokeDashoffset="100">
                  <animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;0.7;1" calcMode="spline" keySplines={easeInOut} {...loop} />
                  <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.92;1" {...loop} />
                </path>
                <Ring x={20} y={280} r={8} keyTimes="0;0.12;1" opacity="0.9;0;0" scale="1;2.8;2.8" />
                <Ring x={240} y={188} r={8} keyTimes="0;0.34;0.35;0.48;1" opacity="0;0;0.9;0;0" scale="1;1;1;2.8;2.8" />
                <Ring x={468} y={88} r={9} keyTimes="0;0.69;0.7;0.86;1" opacity="0;0;0.9;0;0" scale="1;1;1;3.2;3.2" />
                <circle cx="20" cy="280" r="7" fill="#f2b365" stroke="#102632" strokeWidth="2.5" />
                <circle cx="240" cy="188" r="7" fill="#36566a" stroke="#102632" strokeWidth="2.5">
                  <Lit attributeName="fill" off="#36566a" on="#f2b365" at={steps[1].at} />
                </circle>
                <g transform="translate(468 88)">
                  <path d="M0 0C-3 -7 -11 -12 -11 -21A11 11 0 1 1 11 -21C11 -12 3 -7 0 0Z" fill="#36566a" stroke="#102632" strokeWidth="2">
                    <Lit attributeName="fill" off="#36566a" on="#f2b365" at={steps[2].at} />
                  </path>
                  <circle cy="-21" r="4" fill="#102632" />
                </g>
                <g className="careers-truck" opacity="0">
                  <animateMotion path={route} keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="spline" keySplines={easeInOut} rotate="auto" {...loop} />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.04;0.92;1" {...loop} />
                  {/* Offset so the point that rides the route is the truck's centre at wheel height. */}
                  <g transform="translate(-20 -16.5)">
                    <rect x="1" y="2" width="25" height="13" rx="1.5" fill="#fffcf5" />
                    <rect x="3.5" y="8" width="20" height="1.6" fill="#f2b365" />
                    <path d="M27 6h6.5l4.5 4.5V15H27z" fill="#f2b365" />
                    <rect x="29" y="7.6" width="4.2" height="3" rx=".5" fill="#142e3c" />
                    {[7, 14, 33].map((cx) => (
                      <circle key={cx} cx={cx} cy="17" r="2.7" fill="#0b1c25" stroke="#d1dce1" strokeWidth="1" />
                    ))}
                  </g>
                </g>
                {steps.map((step, i) => (
                  <g key={step.title} opacity={i ? 0.55 : 1}>
                    {i ? <Lit attributeName="opacity" off="0.55" on="1" at={step.at} /> : null}
                    <text x={step.x} y={step.y} textAnchor={step.anchor}>
                      <tspan className="num">{`0${i + 1}`}</tspan>
                      <tspan className="title" x={step.x} dy="24">{step.title}</tspan>
                      <tspan x={step.x} dy="22">{step.lines[0]}</tspan>
                      <tspan x={step.x} dy="20">{step.lines[1]}</tspan>
                    </text>
                  </g>
                ))}
              </svg>
              <button
                className="route-toggle careers-toggle"
                type="button"
                aria-label={paused ? "Play animation" : "Pause animation"}
                onClick={() => setPaused(!paused)}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  {paused ? (
                    <path d="M4 2.5v11a.8.8 0 0 0 1.2.7l9-5.5a.8.8 0 0 0 0-1.4l-9-5.5A.8.8 0 0 0 4 2.5z" />
                  ) : (
                    <>
                      <rect x="3" y="2" width="3.5" height="12" rx="1" />
                      <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            <div className="careers-photo">
              <Image
                src="/careers-team.jpg"
                alt="Box trucks being loaded with freight at a warehouse dock"
                width={576}
                height={1024}
                sizes="(max-width: 900px) 500px, (max-width: 1248px) 50vw, 500px"
              />
            </div>
          </div>
        </div>
        <ApplicationForm />
        <div className="careers-steps">
          <p className="eyebrow">What happens next</p>
          <ol className="steps">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span>{`0${i + 1}`}</span>
                <h3>{step.title}</h3>
                <p>{step.lines.join(" ")}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

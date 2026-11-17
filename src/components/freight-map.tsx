"use client";

import { useState } from "react";

export function FreightMap() {
  const [paused, setPaused] = useState(false);
  return (
    <figure className={paused ? "hero-visual routes-enabled routes-paused" : "hero-visual routes-enabled"}>
      <svg className="freight-map" viewBox="0 0 600 420" role="img" aria-labelledby="map-title" aria-describedby="map-description">
        <title id="map-title">Nationwide freight from a Texas-based team</title>
        <desc id="map-description">Texas is highlighted in gold. Routes fan out from Texas to the other 49 states, including Alaska and Hawaii.</desc>
        <image href="/us-freight-map.svg" width="600" height="420" />
        <g className="route-destinations">
<circle cx="494.6" cy="165.8" r="1.75"/>
            <circle cx="88.4" cy="203.5" r="1.75"/>
            <circle cx="355.1" cy="122.5" r="1.75"/>
            <circle cx="213.3" cy="190.2" r="1.75"/>
            <circle cx="267.7" cy="163.8" r="1.75"/>
            <circle cx="100.7" cy="303.0" r="1.75"/>
            <circle cx="119.1" cy="167.7" r="1.75"/>
            <circle cx="472.3" cy="222.6" r="1.75"/>
            <circle cx="338.2" cy="205.5" r="1.75"/>
            <circle cx="262.0" cy="93.5" r="1.75"/>
            <circle cx="476.6" cy="172.5" r="1.75"/>
            <circle cx="104.4" cy="111.4" r="1.75"/>
            <circle cx="270.3" cy="200.2" r="1.75"/>
            <circle cx="114.1" cy="70.3" r="1.75"/>
            <circle cx="337.4" cy="277.0" r="1.75"/>
            <circle cx="514.4" cy="127.9" r="1.75"/>
            <circle cx="264.5" cy="129.0" r="1.75"/>
            <circle cx="147.8" cy="126.4" r="1.75"/>
            <circle cx="367.5" cy="257.8" r="1.75"/>
            <circle cx="318.3" cy="102.6" r="1.75"/>
            <circle cx="400.8" cy="142.9" r="1.75"/>
            <circle cx="484.8" cy="127.7" r="1.75"/>
            <circle cx="210.8" cy="344.7" r="1.75"/>
            <circle cx="363.7" cy="179.5" r="1.75"/>
            <circle cx="201.2" cy="141.1" r="1.75"/>
            <circle cx="455.9" cy="245.6" r="1.75"/>
            <circle cx="299.7" cy="237.8" r="1.75"/>
            <circle cx="524.4" cy="87.6" r="1.75"/>
            <circle cx="508.1" cy="138.4" r="1.75"/>
            <circle cx="392.2" cy="172.1" r="1.75"/>
            <circle cx="413.3" cy="205.0" r="1.75"/>
            <circle cx="510.6" cy="117.6" r="1.75"/>
            <circle cx="515.5" cy="133.8" r="1.3"/>
            <circle cx="466.4" cy="157.5" r="1.75"/>
            <circle cx="338.6" cy="241.9" r="1.75"/>
            <circle cx="163.8" cy="181.7" r="1.75"/>
            <circle cx="465.5" cy="198.0" r="1.75"/>
            <circle cx="389.4" cy="228.9" r="1.75"/>
            <circle cx="324.2" cy="159.1" r="1.75"/>
            <circle cx="419.8" cy="173.8" r="1.75"/>
            <circle cx="440.4" cy="193.3" r="1.75"/>
            <circle cx="458.5" cy="319.3" r="1.75"/>
            <circle cx="155.8" cy="230.8" r="1.75"/>
            <circle cx="498.8" cy="104.9" r="1.75"/>
            <circle cx="433.0" cy="267.6" r="1.75"/>
            <circle cx="182.3" cy="90.7" r="1.75"/>
            <circle cx="491.4" cy="178.6" r="1.75"/>
            <circle cx="207.0" cy="244.4" r="1.75"/>
            <circle cx="397.6" cy="270.2" r="1.75"/>
        </g>
        <g className="route-beams">
<path data-state="New Jersey" d="M308 308Q401.3 194.9 494.6 165.8" pathLength="100" style={{ ["--delay" as string]: "0.000s" }}/>
            <path data-state="California" d="M308 308Q198.2 213.8 88.4 203.5" pathLength="100" style={{ ["--delay" as string]: "-0.408s" }}/>
            <path data-state="Wisconsin" d="M308 308Q331.6 173.3 355.1 122.5" pathLength="100" style={{ ["--delay" as string]: "-0.816s" }}/>
            <path data-state="Colorado" d="M308 308Q260.7 215.9 213.3 190.2" pathLength="100" style={{ ["--delay" as string]: "-1.224s" }}/>
            <path data-state="Nebraska" d="M308 308Q287.9 203.0 267.7 163.8" pathLength="100" style={{ ["--delay" as string]: "-1.633s" }}/>
            <path data-state="Alaska" d="M308 308Q204.3 263.5 100.7 303.0" pathLength="100" style={{ ["--delay" as string]: "-2.041s" }}/>
            <path data-state="Nevada" d="M308 308Q213.5 195.8 119.1 167.7" pathLength="100" style={{ ["--delay" as string]: "-2.449s" }}/>
            <path data-state="North Carolina" d="M308 308Q390.1 224.5 472.3 222.6" pathLength="100" style={{ ["--delay" as string]: "-2.857s" }}/>
            <path data-state="Missouri" d="M308 308Q323.1 233.3 338.2 205.5" pathLength="100" style={{ ["--delay" as string]: "-3.265s" }}/>
            <path data-state="North Dakota" d="M308 308Q285.0 158.7 262.0 93.5" pathLength="100" style={{ ["--delay" as string]: "-3.673s" }}/>
            <path data-state="Maryland" d="M308 308Q392.3 198.2 476.6 172.5" pathLength="100" style={{ ["--delay" as string]: "-4.082s" }}/>
            <path data-state="Oregon" d="M308 308Q206.2 167.7 104.4 111.4" pathLength="100" style={{ ["--delay" as string]: "-4.490s" }}/>
            <path data-state="Kansas" d="M308 308Q289.1 228.9 270.3 200.2" pathLength="100" style={{ ["--delay" as string]: "-4.898s" }}/>
            <path data-state="Washington" d="M308 308Q211.0 147.2 114.1 70.3" pathLength="100" style={{ ["--delay" as string]: "-5.306s" }}/>
            <path data-state="Louisiana" d="M308 308Q322.7 283.1 337.4 277.0" pathLength="100" style={{ ["--delay" as string]: "-5.714s" }}/>
            <path data-state="Massachusetts" d="M308 308Q411.2 176.0 514.4 127.9" pathLength="100" style={{ ["--delay" as string]: "-6.122s" }}/>
            <path data-state="South Dakota" d="M308 308Q286.2 177.9 264.5 129.0" pathLength="100" style={{ ["--delay" as string]: "-6.531s" }}/>
            <path data-state="Idaho" d="M308 308Q227.9 175.2 147.8 126.4" pathLength="100" style={{ ["--delay" as string]: "-6.939s" }}/>
            <path data-state="Mississippi" d="M308 308Q337.8 265.8 367.5 257.8" pathLength="100" style={{ ["--delay" as string]: "-7.347s" }}/>
            <path data-state="Minnesota" d="M308 308Q313.2 163.3 318.3 102.6" pathLength="100" style={{ ["--delay" as string]: "-7.755s" }}/>
            <path data-state="Michigan" d="M308 308Q354.4 183.8 400.8 142.9" pathLength="100" style={{ ["--delay" as string]: "-8.163s" }}/>
            <path data-state="New York" d="M308 308Q396.4 175.8 484.8 127.7" pathLength="100" style={{ ["--delay" as string]: "-8.571s" }}/>
            <path data-state="Hawaii" d="M308 308Q259.4 303.5 210.8 344.7" pathLength="100" style={{ ["--delay" as string]: "-8.980s" }}/>
            <path data-state="Illinois" d="M308 308Q335.9 212.9 363.7 179.5" pathLength="100" style={{ ["--delay" as string]: "-9.388s" }}/>
            <path data-state="Wyoming" d="M308 308Q254.6 182.5 201.2 141.1" pathLength="100" style={{ ["--delay" as string]: "-9.796s" }}/>
            <path data-state="South Carolina" d="M308 308Q382.0 241.5 455.9 245.6" pathLength="100" style={{ ["--delay" as string]: "-10.204s" }}/>
            <path data-state="Oklahoma" d="M308 308Q303.9 257.3 299.7 237.8" pathLength="100" style={{ ["--delay" as string]: "-10.612s" }}/>
            <path data-state="Maine" d="M308 308Q416.2 155.8 524.4 87.6" pathLength="100" style={{ ["--delay" as string]: "-11.020s" }}/>
            <path data-state="Connecticut" d="M308 308Q408.0 181.2 508.1 138.4" pathLength="100" style={{ ["--delay" as string]: "-11.429s" }}/>
            <path data-state="Indiana" d="M308 308Q350.1 204.8 392.2 172.1" pathLength="100" style={{ ["--delay" as string]: "-11.837s" }}/>
            <path data-state="Kentucky" d="M308 308Q360.7 224.1 413.3 205.0" pathLength="100" style={{ ["--delay" as string]: "-12.245s" }}/>
            <path data-state="New Hampshire" d="M308 308Q409.3 170.8 510.6 117.6" pathLength="100" style={{ ["--delay" as string]: "-12.653s" }}/>
            <path data-state="Rhode Island" d="M308 308Q411.8 178.9 515.5 133.8" pathLength="100" style={{ ["--delay" as string]: "-13.061s" }}/>
            <path data-state="Pennsylvania" d="M308 308Q387.2 190.8 466.4 157.5" pathLength="100" style={{ ["--delay" as string]: "-13.469s" }}/>
            <path data-state="Arkansas" d="M308 308Q323.3 258.9 338.6 241.9" pathLength="100" style={{ ["--delay" as string]: "-13.878s" }}/>
            <path data-state="Utah" d="M308 308Q235.9 202.8 163.8 181.7" pathLength="100" style={{ ["--delay" as string]: "-14.286s" }}/>
            <path data-state="Virginia" d="M308 308Q386.7 211.0 465.5 198.0" pathLength="100" style={{ ["--delay" as string]: "-14.694s" }}/>
            <path data-state="Tennessee" d="M308 308Q348.7 243.5 389.4 228.9" pathLength="100" style={{ ["--delay" as string]: "-15.102s" }}/>
            <path data-state="Iowa" d="M308 308Q316.1 200.6 324.2 159.1" pathLength="100" style={{ ["--delay" as string]: "-15.510s" }}/>
            <path data-state="Ohio" d="M308 308Q363.9 202.5 419.8 173.8" pathLength="100" style={{ ["--delay" as string]: "-15.918s" }}/>
            <path data-state="West Virginia" d="M308 308Q374.2 212.1 440.4 193.3" pathLength="100" style={{ ["--delay" as string]: "-16.327s" }}/>
            <path data-state="Florida" d="M308 308Q383.3 280.4 458.5 319.3" pathLength="100" style={{ ["--delay" as string]: "-16.735s" }}/>
            <path data-state="Arizona" d="M308 308Q231.9 231.8 155.8 230.8" pathLength="100" style={{ ["--delay" as string]: "-17.143s" }}/>
            <path data-state="Vermont" d="M308 308Q403.4 164.5 498.8 104.9" pathLength="100" style={{ ["--delay" as string]: "-17.551s" }}/>
            <path data-state="Georgia" d="M308 308Q370.5 258.9 433.0 267.6" pathLength="100" style={{ ["--delay" as string]: "-17.959s" }}/>
            <path data-state="Montana" d="M308 308Q245.2 157.3 182.3 90.7" pathLength="100" style={{ ["--delay" as string]: "-18.367s" }}/>
            <path data-state="Delaware" d="M308 308Q399.7 201.3 491.4 178.6" pathLength="100" style={{ ["--delay" as string]: "-18.776s" }}/>
            <path data-state="New Mexico" d="M308 308Q257.5 250.0 207.0 244.4" pathLength="100" style={{ ["--delay" as string]: "-19.184s" }}/>
            <path data-state="Alabama" d="M308 308Q352.8 267.7 397.6 270.2" pathLength="100" style={{ ["--delay" as string]: "-19.592s" }}/>
        </g>
      </svg>
      <figcaption>
        <span className="map-caption"><span className="status-dot" /> Based in Texas · Serving all 50 states</span>
        <button className="route-toggle" type="button" onClick={() => setPaused((value) => !value)}>
          {paused ? "Resume routes" : "Pause routes"}
        </button>
      </figcaption>
    </figure>
  );
}

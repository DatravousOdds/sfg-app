import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Strategic Freight Group LLC, a Texas freight brokerage serving all 50 states";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Read once at module load, as in the Next docs; reading inside Image() makes the route render on every request.
const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "public/logo.png"))).toString("base64")}`;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#102632", color: "#fffcf5" }}>
        <img src={logo} width={195} height={157} alt="" />
        <div style={{ fontSize: 72, marginTop: 40 }}>Strategic Freight Group</div>
        <div style={{ fontSize: 36, color: "#f2b365", marginTop: 12 }}>Texas freight brokerage · All 50 states</div>
      </div>
    ),
    size,
  );
}

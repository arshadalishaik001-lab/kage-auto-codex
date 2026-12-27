import { KageLandingPage } from "@designcodeio/threeui";
import "@designcodeio/threeui/style.css";

/**
 * Optional React wrapper preserving the exact ThreeUI KageLandingPage
 * configuration that inspired KAGE // AUTO Codex.
 *
 * Install dependencies when running in a Node/Vite/Next.js project:
 *   npm install @designcodeio/threeui react react-dom three
 */
export function Scene() {
  return (
    <div className="shader-frame">
      <KageLandingPage
        headingFont="onest"
        bodyFont="onest"
        headingWeight="400"
        bodyWeight="300"
        primaryColor="#e0231c"
        headingSize={46}
        bodySize={17}
        headingLetterSpacing={-0.012}
      />
    </div>
  );
}

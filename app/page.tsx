import { GameShell } from "@/components/GameShell";

export default function Home() {
  return (
    <main>
      <GameShell />
      <noscript>
        <p style={{ padding: 24 }}>
          This portfolio is a WebGL game. Without JavaScript, read the full CV in{" "}
          <a href="/recruiter">Recruiter Mode</a>.
        </p>
      </noscript>
    </main>
  );
}

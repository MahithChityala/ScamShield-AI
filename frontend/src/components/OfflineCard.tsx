import { Volume2 } from "lucide-react";

const UNIVERSAL_RULES = [
  "Hang up the phone right away if anyone pressures you.",
  "Send no money or OTP, PIN, or bank details to anyone.",
  "Call 1930 (National Cybercrime Helpline) or ask a trusted family member.",
];

export function OfflineCard() {
  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(UNIVERSAL_RULES.join(" "));
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section className="card" aria-label="Offline Safety Rules">
      <h2>Three Universal Safety Rules</h2>
      <ol>
        {UNIVERSAL_RULES.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
      <button type="button" className="btn btn-primary" onClick={handleReadAloud}>
        <Volume2 size={22} aria-hidden="true" />
        Read Aloud
      </button>
    </section>
  );
}

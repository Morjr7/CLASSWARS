import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { onSoundChange, setSoundEnabled, sfx, soundEnabled } from "@/lib/sfx";

/** Botão de som ligado/desligado (salvo no aparelho). */
export function SoundToggle({ className = "ghost" }: { className?: string }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(soundEnabled());
    const off = onSoundChange(setOn);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={t(on ? "sound.turnOff" : "sound.turnOn")}
      title={t(on ? "sound.turnOff" : "sound.turnOn")}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) sfx.play("toggle");
      }}
    >
      {on ? <SpeakerHigh size={20} weight="bold" aria-hidden /> : <SpeakerSlash size={20} weight="bold" aria-hidden />}
    </button>
  );
}

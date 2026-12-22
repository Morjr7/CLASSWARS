import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MusicNotes, MusicNotesSimple, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import {
  getMix,
  onMixChange,
  onSoundChange,
  setMix,
  setSoundEnabled,
  sfx,
  soundEnabled,
  type SoundMix,
} from "@/lib/sfx";
import { music, musicEnabled, onMusicChange, setMusicEnabled } from "@/lib/sfx-music";

/** Botão de som ligado/desligado (salvo no aparelho). Desligar o som também para a música. */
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
        if (!on) {
          sfx.play("toggle");
          if (music.wanted) music.start();
        } else music.stop();
      }}
    >
      {on ? (
        <SpeakerHigh size={20} weight="bold" aria-hidden />
      ) : (
        <SpeakerSlash size={20} weight="bold" aria-hidden />
      )}
    </button>
  );
}

/**
 * Botão da música ambiente (desligada por padrão). Coloque no saguão: enquanto este botão
 * estiver montado e a música ligada, ela toca; ao sair da página, para.
 */
export function MusicToggle({ className = "ghost" }: { className?: string }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(musicEnabled());
    music.start();
    const off = onMusicChange(setOn);
    return () => {
      off();
      music.stop();
    };
  }, []);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={t(on ? "sound.musicOff" : "sound.musicOn")}
      title={t(on ? "sound.musicOff" : "sound.musicOn")}
      onClick={() => setMusicEnabled(!on)}
    >
      {on ? (
        <MusicNotes size={20} weight="bold" aria-hidden />
      ) : (
        <MusicNotesSimple size={20} weight="regular" aria-hidden />
      )}
    </button>
  );
}

/** Volume mestre + mini equalizador por categoria (para a página de ajustes). */
export function SoundMixer() {
  const { t } = useTranslation();
  const [mix, setLocal] = useState<SoundMix>(getMix);
  useEffect(() => {
    const off = onMixChange(setLocal);
    return () => {
      off();
    };
  }, []);
  const rows: { key: keyof SoundMix; test: "click" | "move" | null }[] = [
    { key: "master", test: "click" },
    { key: "ui", test: "click" },
    { key: "game", test: "move" },
    { key: "music", test: null },
  ];
  return (
    <fieldset className="cw-sound-mixer">
      <legend>{t("sound.label")}</legend>
      {rows.map(({ key, test }) => (
        <label key={key} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ minWidth: 90 }}>{t(`sound.mix.${key}`)}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mix[key] * 100)}
            onChange={(e) => setMix({ [key]: Number(e.target.value) / 100 })}
            onPointerUp={() => test && sfx.play(test)}
          />
        </label>
      ))}
    </fieldset>
  );
}

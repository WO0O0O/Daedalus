// Speak instead of typing. Only with the browser's own speech model on this computer: the sound is never sent anywhere.
// Browsers that can only do it over the internet get a tip about the computer's own dictation instead.
const OWN = " Your computer's own dictation may send the sound to Apple or Microsoft. Its settings say so.";
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
export const TIP = /Mac|iPhone|iPad/.test(navigator.platform) ? "To speak, click in the box and press the microphone key on your keyboard, or the Fn key twice." + OWN : /Win/.test(navigator.platform) ? "To speak, click in the box and press the Windows key and H." + OWN : "";

/** Can we listen without sending the sound away? "ready", "download" (the browser must fetch a language first) or "no". */
export async function able(lang = navigator.language) {
  if (!Speech?.available || !Speech.prototype || !("processLocally" in Speech.prototype)) return "no";
  try { const a = await Speech.available({ langs: [lang], processLocally: true }); return a === "available" ? "ready" : a === "downloadable" || a === "downloading" ? "download" : "no"; } catch { return "no"; }
}

/** Fill `box` with what is said. tell(text, on) reports how it goes. Returns a function that stops it. */
export async function listen(box, tell, lang = navigator.language) {
  let stopped = false, failed = false, r = null;
  const typed = () => stop();      // someone who starts to type wants the keyboard
  const stop = () => { stopped = true; box.removeEventListener("input", typed); r?.stop(); };
  box.addEventListener("input", typed);
  (async () => {
    if (await able(lang) === "download") {
      tell("Getting the speech files for your language. This happens once.", true);
      const got = await Promise.race([Speech.install({ langs: [lang], processLocally: true }).catch(() => false), new Promise((f) => setTimeout(f, 90000, false))]);
      if (!got) return tell("That did not work. " + TIP, false);
    }
    if (stopped) return tell("", false);
    r = new Speech(); r.lang = lang; r.continuous = true; r.interimResults = true; r.processLocally = true;
    const before = box.value && !/\s$/.test(box.value) ? box.value + " " : box.value;
    r.onresult = (e) => { if (stopped) return; box.value = (before + [...e.results].map((x) => x[0].transcript).join("")).slice(0, box.maxLength > 0 ? box.maxLength : undefined); box.oninput?.(); };
    r.onerror = (e) => { if (stopped) return; stopped = failed = true; tell(e.error === "not-allowed" ? "Your browser did not allow the microphone. " + TIP : e.error === "no-speech" ? "I did not hear anything." : "That did not work. " + TIP, false); };
    r.onend = () => tell(failed ? null : "", false);        // a reason stays on the page, "Listening" does not
    try { r.start(); tell("Listening. Press the button again to stop.", true); } catch { tell("That did not work. " + TIP, false); }
  })();
  return stop;
}

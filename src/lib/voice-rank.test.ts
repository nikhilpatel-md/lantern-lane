import { describe, expect, it } from "vitest";
import { clipKey, pickBestVoice, rankVoices, scoreVoice } from "./voice-rank";
import { sentences } from "./speech-engine";

const v = (name: string, lang = "en-US", extra: Partial<{ default: boolean }> = {}) => ({ name, lang, voiceURI: name, ...extra });

describe("voice picker", () => {
  it("prefers premium and enhanced voices over the default compact voice", () => {
    const voices = [v("Samantha", "en-US", { default: true }), v("Ava (Premium)"), v("Zoe (Enhanced)"), v("Fred"), v("Albert")];
    expect(rankVoices(voices).map((voice) => voice.name)).toEqual(["Ava (Premium)", "Zoe (Enhanced)", "Samantha"]);
  });

  it("never picks novelty voices when a real one exists", () => {
    const voices = [v("Zarvox"), v("Bad News"), v("Trinoids"), v("Grandpa (English (US))"), v("Karen", "en-AU")];
    expect(pickBestVoice(voices)?.name).toBe("Karen");
  });

  it("ranks Microsoft natural and Google voices above old desktop voices", () => {
    const voices = [v("Microsoft David - English (United States)"), v("Microsoft Aria Online (Natural) - English (United States)"), v("Google US English")];
    const ranked = rankVoices(voices).map((voice) => voice.name);
    expect(ranked[0]).toContain("Aria");
    expect(ranked[1]).toBe("Google US English");
    expect(ranked[2]).toContain("David");
  });

  it("matches the exact locale first, and skips other languages", () => {
    expect(scoreVoice(v("Amélie", "fr-CA"))).toBe(Number.NEGATIVE_INFINITY);
    expect(scoreVoice(v("Samantha", "en-US"))).toBeGreaterThan(scoreVoice(v("Daniel", "en-GB")) - 10);
    expect(pickBestVoice([v("Thomas", "fr-FR")])).toBeNull();
  });

  it("handles underscores in language tags and Gujarati voices", () => {
    const voices = [v("Lekha", "hi-IN"), v("Google ગુજરાતી", "gu_IN"), v("Microsoft Dhwani Online (Natural) - Gujarati (India)", "gu-IN")];
    expect(rankVoices(voices, "gu-IN").map((voice) => voice.name)).toEqual([
      "Microsoft Dhwani Online (Natural) - Gujarati (India)",
      "Google ગુજરાતી",
    ]);
  });

  it("falls back to a low quality voice only when nothing else exists", () => {
    expect(pickBestVoice([v("eSpeak English", "en")])?.name).toBe("eSpeak English");
  });
});

describe("clip keys and sentences", () => {
  it("matches the clip builder's hash (scripts/build-voice-clips.py)", () => {
    expect(clipKey("Yes! Great job.")).toBe("1ck2e45");
    expect(clipKey("  What is 3 plus 4? ")).toBe("1a9wc5h");
    expect(clipKey("what   is 3 PLUS 4?")).toBe("1a9wc5h");
  });

  it("keeps short prompts whole and splits long passages at sentence ends", () => {
    expect(sentences("How many frogs do you see?")).toEqual(["How many frogs do you see?"]);
    const long = "Meera has a red kite with a long tail. She runs up the hill on a windy day. The kite goes up, up, up into the sky. How high do you think it went? Draw a picture of it.";
    expect(sentences(long).length).toBe(5);
  });
});

describe("Morli Gujarati clips", () => {
  it("never offers an English or Hindi voice for Gujarati", () => {
    const voices = [v("Ava (Premium)"), v("Lekha", "hi-IN"), v("Samantha")];
    expect(pickBestVoice(voices, "gu-IN")).toBeNull();
  });

});

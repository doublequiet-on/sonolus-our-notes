import { options } from "../configuration/options.js";
import type { Windows } from "../../../../shared/src/engine/data/windows.js";

// LevelData opts into the imported music-relative millisecond grid once.
export const sourceTimingProfile = 1;
export const sourceTimingProfileDataName = "ourNotesTimingProfile";
export const inputClock = levelMemory({ profile: Number });

export const usesSourceTiming = () => inputClock.profile === sourceTimingProfile;
export const inputFrameMs = () => Math.floor((time.now - input.offset) * 1000);
export const chartInputFrameMs = () => Math.floor((time.now - input.offset) * options.speed * 1000);
export const inputEventMs = (eventTime: number) => Math.floor(eventTime * 1000);

export type InputAccuracy = { seconds: number; milliseconds: number };

export const getInputAccuracy = (
  eventTime: number,
  targetTime: number,
  inputTargetMs: number,
  atTarget: boolean,
): InputAccuracy => {
  let seconds = eventTime - targetTime;
  let milliseconds = seconds * 1000;
  if (usesSourceTiming()) {
    milliseconds = atTarget ? 0 : inputEventMs(eventTime) - inputTargetMs;
    seconds = milliseconds / 1000;
  }
  return { seconds, milliseconds };
};

const containsMilliseconds = (window: Range, milliseconds: number) =>
  milliseconds >= Math.round(window.min * 1000) && milliseconds <= Math.round(window.max * 1000);

export const isWithinInputEventWindow = (eventMs: number, inputTargetMs: number, window: Range) =>
  containsMilliseconds(window, eventMs - inputTargetMs);

export const containsInputAccuracy = (window: Range, accuracy: InputAccuracy) =>
  usesSourceTiming() ? containsMilliseconds(window, accuracy.milliseconds) : window.contains(accuracy.seconds);

export function judgeTiming(windows: Windows, accuracy: InputAccuracy) {
  if (containsInputAccuracy(windows.perfect, accuracy)) return 5;
  if (containsInputAccuracy(windows.great, accuracy)) return 4;
  if (containsInputAccuracy(windows.good, accuracy)) return 3;
  if (containsInputAccuracy(windows.bad, accuracy)) return 2;
  return 1;
}

export const canReceiveInput = (legacyWindow: Range, inputTargetMs: number, window: Range) =>
  usesSourceTiming() ? containsMilliseconds(window, inputFrameMs() - inputTargetMs) : time.now >= legacyWindow.min;

export const isWithinInputWindow = (legacyWindow: Range, inputTargetMs: number, window: Range) =>
  usesSourceTiming() ? containsMilliseconds(window, inputFrameMs() - inputTargetMs) : legacyWindow.contains(time.now);

export const hasInputWindowEnded = (legacyWindow: Range, inputTargetMs: number, window: Range) =>
  usesSourceTiming() ? inputFrameMs() - inputTargetMs > Math.round(window.max * 1000) : time.now > legacyWindow.max;

export const hasInputTargetArrived = (targetTime: number, inputTargetMs: number) =>
  usesSourceTiming() ? inputFrameMs() >= inputTargetMs : time.now >= targetTime + input.offset;

export const containsInputEvent = (eventTime: number, legacyWindow: Range, inputTargetMs: number, window: Range) =>
  usesSourceTiming()
    ? containsMilliseconds(window, inputEventMs(eventTime) - inputTargetMs)
    : legacyWindow.contains(eventTime + input.offset);

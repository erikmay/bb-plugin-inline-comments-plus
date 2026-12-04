import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { experimental_VoiceInputTextarea as VoiceInputTextarea } from "@get-bb/plugin-sdk/app";
import { Icon } from "@/components/ui/icon";
import { useIsCompactViewport } from "@/components/ui/hooks/use-compact-viewport";
import { usePointerCoarse } from "@/components/ui/hooks/use-pointer-coarse";
import { cn } from "@/lib/utils";

const GAP = 6;
const MARGIN = 8;
// Smaller differences between the layout and visual viewport are browser
// chrome (URL bar), not an on-screen keyboard.
const MIN_KEYBOARD_PX = 80;

/** Keeps the card next to `anchor` (below it, or above when there is no room) while the page scrolls. */
function useAnchoredPosition(
  anchor: () => DOMRect | null,
  enabled: boolean,
  preferAbove: boolean,
) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ visibility: "hidden" });
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;

  useLayoutEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const card = ref.current;
      if (!card) return;
      const { width, height } = card.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = anchorRef.current();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        // Nothing to point at: sit above the composer, centered.
        setStyle({ left: Math.max(MARGIN, (vw - width) / 2), bottom: 160 });
        return;
      }
      const below = rect.bottom + GAP;
      const above = rect.top - GAP - height;
      const fitsBelow = below + height <= vh - MARGIN;
      const fitsAbove = above >= MARGIN;
      const top = (
        preferAbove ? !fitsAbove && fitsBelow : fitsBelow || !fitsAbove
      )
        ? below
        : above;
      const left = Math.min(Math.max(MARGIN, rect.left), vw - width - MARGIN);
      setStyle({
        left,
        top: Math.min(Math.max(MARGIN, top), vh - height - MARGIN),
      });
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    const observer = new ResizeObserver(queue);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener("scroll", queue, true);
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", queue, true);
      window.removeEventListener("resize", queue);
    };
  }, [enabled, preferAbove]);

  return { ref, style };
}

/** Height of the on-screen keyboard covering the bottom of the layout viewport, or 0. */
function useKeyboardInset(enabled: boolean) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!enabled || !viewport) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const covered = Math.round(
        document.documentElement.clientHeight -
          (viewport.height + viewport.offsetTop),
      );
      setInset(
        viewport.scale === 1 && covered >= MIN_KEYBOARD_PX ? covered : 0,
      );
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    viewport.addEventListener("resize", queue);
    viewport.addEventListener("scroll", queue);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", queue);
      viewport.removeEventListener("scroll", queue);
    };
  }, [enabled]);

  return enabled ? inset : 0;
}

export function CommentCard({
  mode,
  quote,
  initialBody,
  anchor,
  preferAbove = false,
  busy,
  onSubmit,
  onDelete,
  onCancel,
}: {
  mode: "create" | "edit";
  quote: string;
  initialBody: string;
  anchor: () => DOMRect | null;
  /** Open above the anchor when it fits, as for a pill in the composer. */
  preferAbove?: boolean;
  busy: boolean;
  onSubmit: (body: string) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  // Phones get a sheet above the keyboard: the selection is usually hidden by
  // the keyboard anyway, so the sheet repeats the quoted passage.
  const sheet = useIsCompactViewport();
  const touch = usePointerCoarse();
  const [body, setBody] = useState(initialBody);
  const [recording, setRecording] = useState(false);
  const { ref, style } = useAnchoredPosition(anchor, !sheet, preferAbove);
  const keyboardInset = useKeyboardInset(sheet);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dirty = body !== initialBody;
  const holdOpenRef = useRef(false);
  holdOpenRef.current = dirty || recording;
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.animate(
      sheet
        ? [
            { transform: "translateY(24px)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ]
        : [
            { transform: "translateY(-4px) scale(0.97)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
      { duration: sheet ? 200 : 140, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
    );
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    // On touch the native selection handles and callout would sit on top of
    // the sheet; the passage stays painted as the pending highlight.
    if (sheet) window.getSelection()?.removeAllRanges();

    const focusComment = () => {
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    };
    // Focus before the next keystroke, then reclaim focus if the menu took it.
    if (!sheet) focusComment();
    const frame = requestAnimationFrame(() => {
      if (document.activeElement !== textarea) focusComment();
    });
    return () => cancelAnimationFrame(frame);
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const max = sheet ? Math.round(window.innerHeight * 0.3) : 180;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, max)}px`;
  }, [body, sheet, keyboardInset]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return;
      if (!holdOpenRef.current) cancelRef.current();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [ref]);

  const canSubmit = !busy && !recording && (mode === "create" || dirty);
  const submit = () => {
    if (canSubmit) onSubmit(body.trim());
  };

  const sheetStyle: CSSProperties = {
    bottom: keyboardInset,
    paddingBottom: keyboardInset ? undefined : "env(safe-area-inset-bottom)",
  };

  const kbd =
    "inline-grid h-4 min-w-4 place-items-center rounded border border-border px-1 font-sans text-[10px] leading-none";
  const card = (
    <div
      ref={ref}
      role="dialog"
      aria-label={mode === "create" ? "Add comment" : "Edit comment"}
      data-inline-comments-card=""
      style={sheet ? sheetStyle : style}
      className={cn(
        "fixed z-50 overflow-hidden border border-border bg-popover text-sm text-popover-foreground shadow-xl",
        sheet
          ? "inset-x-0 rounded-t-2xl border-x-0 border-b-0"
          : "w-[min(26rem,calc(100vw-1rem))] rounded-xl",
      )}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !recording) {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      {sheet && (
        <p className="mx-3 mt-3 line-clamp-2 break-words border-l-2 border-yellow-500 pl-2 text-sm leading-5 text-muted-foreground">
          {quote}
        </p>
      )}
      <div className="flex items-end gap-1 py-1.5 pr-1.5">
        <div className="relative min-w-0 flex-1">
          <VoiceInputTextarea
            ref={textareaRef}
            aria-label="Comment"
            rows={sheet ? 2 : 1}
            maxLength={10000}
            value={body}
            disabled={busy}
            placeholder={
              mode === "create"
                ? "Add a comment, or just press Enter"
                : "Comment"
            }
            // 16px on phones keeps iOS from zooming in when the field is focused.
            // Our padding outranks the room bb reserves for its voice controls, so
            // keep the microphone clear here: on the right while idle, and a row
            // below the text while the recording controls span the field.
            className={cn(
              "block w-full resize-none bg-transparent pl-3 text-foreground outline-none placeholder:text-muted-foreground",
              sheet ? "pt-1.5 text-base leading-6" : "pt-1 text-sm leading-5",
              touch ? "pr-10" : "pr-8",
              recording && (touch ? "pb-14" : "pb-12"),
            )}
            // bb's voice field reserves a row for its recording controls below
            // the text; while idle the microphone fits on the right instead.
            style={recording ? undefined : { paddingBottom: sheet ? 6 : 4 }}
            onValueChange={setBody}
            onVoiceInputActiveChange={setRecording}
            onKeyDown={(event) => {
              // On touch keyboards Return adds a line; the send button submits.
              if (
                touch ||
                event.key !== "Enter" ||
                event.shiftKey ||
                event.nativeEvent.isComposing
              ) {
                return;
              }
              event.preventDefault();
              submit();
            }}
          />
        </div>
        <button
          type="button"
          aria-label={mode === "create" ? "Add comment" : "Save comment"}
          title={mode === "create" ? "Add (Enter)" : "Save (Enter)"}
          disabled={!canSubmit}
          onClick={submit}
          className={cn(
            "grid shrink-0 place-items-center rounded-full bg-foreground text-background transition-[transform,opacity] duration-100 active:scale-90 disabled:opacity-25",
            touch ? "size-9" : "size-7",
          )}
        >
          <Icon
            name="ArrowUp"
            className={touch ? "size-5" : "size-4"}
            aria-hidden
          />
        </button>
      </div>
      {(onDelete || !touch) && (
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-t border-border/60 text-[11px] leading-4 text-muted-foreground",
            sheet ? "px-2 py-1.5" : "px-1.5 py-1",
          )}
        >
          {onDelete ? (
            <button
              type="button"
              disabled={busy || recording}
              onClick={onDelete}
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 transition-colors hover:text-destructive disabled:opacity-40",
                touch ? "h-9 text-sm" : "h-5",
              )}
            >
              <Icon
                name="Trash2"
                className={touch ? "size-4" : "size-3"}
                aria-hidden
              />
              Delete
            </button>
          ) : (
            <span />
          )}
          {!touch && (
            <span className="flex items-center gap-1.5 pr-1">
              <kbd className={kbd}>↵</kbd>
              {mode === "create" ? "add" : "save"}
              <kbd className={cn(kbd, "ml-1.5")}>esc</kbd>
              cancel
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (!sheet) return card;
  // A scrim keeps taps meant to dismiss the sheet from also following links or
  // opening menus underneath it.
  return (
    <>
      <div aria-hidden className="fixed inset-0 z-50 bg-black/20" />
      {card}
    </>
  );
}

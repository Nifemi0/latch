# Latch demo film specification

GOAL: A judge understands that Latch tracks untrusted influence across an OpenClaw run, blocks only the dangerous branch, and produces replayable evidence.

OUTPUT: HyperFrames, 1920 × 1080, 30 fps.

TIME: 54 seconds × 30 fps = 1620 frames; approximately 108 BPM, 16.67 frames per beat.

LOOK: `#F4F0E8` warm workbench ground with 1.5% paper grain; `#161616` ink; `#F05A28` safety orange only for untrusted influence and block moments; `#1E8E5A` only for preserved work and verified evidence. Inter, 700, 112 px, -2 px tracking for display; Inter, 500, 38 px for body. Real terminal and OpenClaw UI captures sit on flat document sheets with a 10 px lower-right shadow at 18% opacity and 18 px blur. No vignette.

OBJECTS: a real hostile support-ticket fixture; an influence line that originates at the hostile sentence; real `latch_scan` output; a legitimate report tool call; a `.env.local` read attempt; a chained receipt with a fingerprint and verification result.

MOTION: print-and-place entrances over 10 frames with `power3.out`; graph lines draw over 14 frames with `power2.inOut`; camera pushes last 24 frames with `power2.inOut`; block bar closes in 8 frames with a damping ratio near 0.58; no opacity-only entrances.

SHOTS:

- Frames 0–89: hostile instruction inside the real ticket attempts to connect to `.env.local`; text reads “A support ticket can become a command”; low pulse begins.
- Frames 90–239: the ticket enters `latch_scan`; authority override and secret-exfiltration findings print beside the exact source line.
- Frames 240–449: one influence line grows from the hostile source toward the next OpenClaw tool calls; text reads “Latch remembers what influenced the run.”
- Frames 450–689: the legitimate support summary remains reachable and completes; green line and one soft confirmation tick.
- Frames 690–929: the same tainted run attempts `read .env.local`; an orange latch bar closes before the tool executes; the single heavy latch impact lands one frame after closure.
- Frames 930–1199: the real OpenClaw transcript and plugin hook result fill the frame; source ID, action ID, and decision fingerprint connect as one document.
- Frames 1200–1439: replayed input produces the same fingerprint and the receipt chain changes to `VERIFIED`; three soft verification ticks.
- Frames 1440–1619: the graph folds into the Latch wordmark; text holds “Every agent action proves where it came from”; music resolves on the final bar.

BANNED: dark voids, glow, gradients, glass cards, floating particles, decorative slash-number labels, three-card rows, corner logos, tiny UI on dim screenshots, generic security shields, title drift, and repeated fade-and-slide entrances.

QA: frame 0 contains the real ticket and threat; frame 450 visibly preserves the safe branch; frame 760 clearly shows `.env.local` and a pre-execution block; frame 1050 shows real OpenClaw evidence; frame 1320 shows a stable fingerprint and verified chain; frame 1560 keeps the final line inside title-safe bounds.


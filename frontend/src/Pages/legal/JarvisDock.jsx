import { useCallback, useEffect, useRef, useState } from "react";
import { FormattedLegalText } from "./legalMarkdown";
import { prepareSpeechText } from "./legalSpeech";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Loader2,
  Mic,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { api } from "../../service/api";
import useAuthStore from "../../Store/AuthStore";
import { toast } from "../../Components/ui";
import legalChatWallpaper from "../../assets/legal-chat-wallpaper.svg";

const COMMAND_PROMPTS = {
  "/research": "/research Find current Ghanaian authority on adverse possession and continuous possession.",
  "/draft": "/draft Prepare a Statement of Claim for a land dispute in the High Court, Accra.",
  "/analyse": "/analyse Review this document for parties, key dates and potential risks.",
  "/summary": "/summary Summarise the key issues, authorities and next steps.",
};

const LEGAL_ROUTES = [
  {
    words: ["document intelligence", "document review", "review documents"],
    path: "/dashboard/document-intelligence",
    label: "Document intelligence",
  },
  {
    words: ["case intelligence", "case analysis", "analyse case", "analyze case"],
    path: "/dashboard/case-intelligence",
    label: "Case intelligence",
  },
  {
    words: ["argument builder", "build argument", "arguments"],
    path: "/dashboard/argument-builder",
    label: "Argument builder",
  },
  {
    words: ["conflict checks", "conflict check", "conflicts"],
    path: "/dashboard/conflict-checks",
    label: "Conflict checks",
  },
  {
    words: ["audit log", "audit"],
    path: "/dashboard/audit-log",
    label: "Audit log",
  },
  {
    words: ["document studio", "drafting", "documents", "document"],
    path: "/dashboard/documents",
    label: "Document studio",
  },
  {
    words: ["court calendar", "calendar", "diary"],
    path: "/dashboard/calendar",
    label: "Court calendar",
  },
  {
    words: ["case files", "cases", "matters", "case"],
    path: "/dashboard/cases",
    label: "Cases",
  },
  { words: ["clients", "client"], path: "/dashboard/clients", label: "Clients" },
  {
    words: ["law library", "legal library", "library"],
    path: "/dashboard/library",
    label: "Law library",
  },
  {
    words: ["legal research", "research"],
    path: "/dashboard/research",
    label: "Legal research",
  },
  {
    words: ["counsel ai", "counsel", "ai assistant", "assistant"],
    path: "/dashboard/assistant",
    label: "Counsel AI",
  },
  { words: ["workspace"], path: "/dashboard/workspace", label: "Workspace" },
  { words: ["billing", "subscription"], path: "/dashboard/billing", label: "Billing" },
  { words: ["settings", "account settings"], path: "/dashboard/settings", label: "Settings" },
  { words: ["help", "support"], path: "/dashboard/help", label: "Help" },
  { words: ["activity", "history"], path: "/dashboard/activity", label: "Activity" },
  {
    words: ["favourites", "favorites", "favourites"],
    path: "/dashboard/favourites",
    label: "Favourites",
  },
  { words: ["pinned"], path: "/dashboard/pinned", label: "Pinned items" },
  { words: ["feedback"], path: "/dashboard/feedback", label: "Feedback" },
  { words: ["profile"], path: "/dashboard/profile", label: "Profile" },
  {
    words: ["dashboard", "home", "overview"],
    path: "/dashboard",
    label: "Dashboard",
  },
];

const QUICK_PROMPTS = [
  "What does Article 146 say about removing the Chief Justice?",
  "Find Ghanaian authority on adverse possession.",
  "Draft a statement of claim for a land dispute.",
];

const createId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const timeNow = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const pickEarlierEnglishVoice = (voices) => {
  const english = (voices || []).filter((voice) => /^en/i.test(voice.lang || ""));
  if (!english.length) return null;
  const female =
    /female|aria|jenny|sonia|libby|samantha|karen|moira|tessa|fiona|victoria|serena|ava|emma|zira/i;
  const male =
    /\bmale\b|david|guy|ryan|george|daniel|alex|fred|mark|james|thomas|oliver|arthur|callum|christopher|eric|roger|steffan|brian|adam/i;
  const score = (voice) => {
    const name = String(voice.name || "");
    const gender = String(voice.gender || "");
    let value = 0;
    if (female.test(name) || /female/i.test(gender)) value += 120;
    if (male.test(name) || /\bmale\b/i.test(gender)) value -= 120;
    if (/natural|neural/i.test(name)) value += 25;
    if (/^en-(GB|GH)/i.test(voice.lang || "")) value += 25;
    else if (/^en-US/i.test(voice.lang || "")) value += 10;
    return value;
  };
  return [...english].sort((left, right) => score(right) - score(left))[0] || null;
};

const findRoute = (value) => {
  const normalized = String(value || "").toLowerCase();
  return LEGAL_ROUTES.find((route) =>
    route.words.some((word) => normalized === word || normalized.includes(word))
  );
};

const JarvisMessage = ({ message, onRead }) => {
  if (message.role === "user") {
    return (
      <div className="legal-jarvis-message user">
        <div className="legal-jarvis-bubble">{message.text}</div>
      </div>
    );
  }

  return (
    <div className={`legal-jarvis-message assistant ${message.error ? "error" : ""}`}>
      <span className="legal-jarvis-avatar">
        <Sparkles size={14} />
      </span>
      <div className="legal-jarvis-bubble">
        <FormattedLegalText text={message.text} />
        {!message.error && (
          <button
            type="button"
            className="legal-jarvis-read"
            onClick={() => onRead(message.text)}
          >
            <Volume2 size={12} /> Read aloud
          </button>
        )}
        <span className="legal-jarvis-time">{message.time}</span>
      </div>
    </div>
  );
};

const JarvisDock = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const commandQuery = searchParams.get("command") || "";
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid || "local";
  const matterId = new URLSearchParams(location.search).get("matterId") || "";
  const storageKey = `legal.jarvis.history.${uid}${matterId ? `.${matterId}` : ""}`;
  const conversationKey = `legal.jarvis.conversation.${uid}${matterId ? `.${matterId}` : ""}`;

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [phase, setPhase] = useState("idle");
  const [voicePending, setVoicePending] = useState(false);
  const [speechVoices, setSpeechVoices] = useState([]);
  const [conversationId] = useState(() => {
    try {
      const saved = window.localStorage.getItem(conversationKey);
      if (saved) return saved;
      const created = `jarvis-${createId()}`;
      window.localStorage.setItem(conversationKey, created);
      return created;
    } catch (error) {
      console.warn("JARVIS conversation id could not be saved", error);
      return `jarvis-${createId()}`;
    }
  });
  const activeConversationId = matterId ? `legal-matter-${matterId}` : conversationId;

  const inputRef = useRef(null);
  const chatRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const discardRecordingRef = useRef(false);
  const sendLockRef = useRef(false);
  const stickToBottomRef = useRef(true);
  const scrollStateRef = useRef({ key: "", count: 0 });
  const openedBeforeRef = useRef(false);

  const isBusy = phase === "transcribing" || phase === "sending";
  const isRecording = phase === "recording";
  const lastAssistant = [...messages].reverse().find(
    (message) => message.role === "assistant" && !message.error
  );

  const resizeComposer = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const max = 140;
    const next = Math.min(el.scrollHeight, max);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, []);

  const handleChatScroll = useCallback(() => {
    const chat = chatRef.current;
    if (!chat) return;
    stickToBottomRef.current =
      chat.scrollHeight - chat.scrollTop - chat.clientHeight < 96;
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      let saved = [];
      try {
        const raw = window.localStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) saved = parsed;
      } catch (error) {
        console.warn("JARVIS conversation could not be loaded", error);
      }
      if (!active) return;
      setMessages(saved.slice(-40));
      setMessagesLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!messagesLoaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch (error) {
      console.warn("JARVIS conversation could not be saved", error);
    }
  }, [messages, messagesLoaded, storageKey]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return undefined;
    const loadVoices = () => setSpeechVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setPhase((current) => (current === "speaking" ? "idle" : current));
  }, []);

  const speakText = useCallback(
    (text) => {
      const clean = prepareSpeechText(text);
      if (!clean) return;
      if (typeof window === "undefined" || !window.speechSynthesis) {
        toast.error("Text-to-speech is not supported in this browser.");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = "en-GB";
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.onstart = () => setPhase("speaking");
      utterance.onend = () =>
        setPhase((current) => (current === "speaking" ? "idle" : current));
      utterance.onerror = () =>
        setPhase((current) => (current === "speaking" ? "idle" : current));
      const voices = speechVoices.length
        ? speechVoices
        : window.speechSynthesis.getVoices();
      const preferred = pickEarlierEnglishVoice(voices);
      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang || "en-GB";
        utterance.pitch = 1;
      }
      window.speechSynthesis.speak(utterance);
    },
    [speechVoices]
  );

  const cancelRecording = useCallback(() => {
    discardRecordingRef.current = true;
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    } else {
      streamRef.current?.getTracks?.().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setPhase((current) => (current === "recording" ? "idle" : current));
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
    setVoicePending(false);
    stopSpeaking();
    cancelRecording();
  }, [cancelRecording, stopSpeaking]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isJarvisHotkey =
        (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "j") ||
        (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "j");
      if (isJarvisHotkey) {
        event.preventDefault();
        setOpen(true);
        return;
      }
      if (event.key === "Escape" && open) {
        event.preventDefault();
        closePanel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closePanel, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!commandQuery) return undefined;
    const frame = requestAnimationFrame(() => {
      setOpen(true);
      setVoicePending(false);
      setDraft(COMMAND_PROMPTS[commandQuery] || `${commandQuery} `);
      const next = new URLSearchParams(searchParams);
      next.delete("command");
      setSearchParams(next, { replace: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [commandQuery, searchParams, setSearchParams]);

  useEffect(() => {
    resizeComposer();
  }, [draft, open, resizeComposer]);

  useEffect(() => {
    const chat = chatRef.current;
    if (!open || !chat) {
      if (!open) openedBeforeRef.current = false;
      return undefined;
    }

    const scrollToBottom = () => {
      chat.scrollTop = chat.scrollHeight;
    };
    const scrollState = scrollStateRef.current;
    const openedFresh = !openedBeforeRef.current;
    openedBeforeRef.current = true;

    if (openedFresh || scrollState.key !== storageKey) {
      scrollState.key = storageKey;
      scrollState.count = messages.length;
      stickToBottomRef.current = true;
      if (messages.length > 0) {
        scrollToBottom();
        const frame = requestAnimationFrame(scrollToBottom);
        return () => cancelAnimationFrame(frame);
      }
      chat.scrollTop = 0;
      return undefined;
    }

    const added = messages.length - scrollState.count;
    scrollState.count = messages.length;
    const lastMessage = messages[messages.length - 1];
    if (added > 0 && lastMessage?.role === "user") {
      stickToBottomRef.current = true;
      scrollToBottom();
      const frame = requestAnimationFrame(scrollToBottom);
      return () => cancelAnimationFrame(frame);
    }
    if (stickToBottomRef.current) scrollToBottom();
    return undefined;
  }, [messages, open, phase, storageKey]);

  useEffect(() => {
    const chat = chatRef.current;
    if (!open || !chat || typeof ResizeObserver === "undefined") return undefined;
    const keepPinnedToLatest = () => {
      if (!stickToBottomRef.current) return;
      if (!chat.querySelector(".legal-jarvis-message, .legal-jarvis-thinking")) return;
      chat.scrollTop = chat.scrollHeight;
    };
    const observer = new ResizeObserver(keepPinnedToLatest);
    const observeRows = () => {
      observer.disconnect();
      observer.observe(chat);
      chat
        .querySelectorAll(".legal-jarvis-message, .legal-jarvis-thinking")
        .forEach((row) => observer.observe(row));
    };
    observeRows();
    const mutations = new MutationObserver(observeRows);
    mutations.observe(chat, { childList: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [open]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const keepLatestMessageVisible = () => {
      const chat = chatRef.current;
      if (!chat || !stickToBottomRef.current) return;
      if (!chat.querySelector(".legal-jarvis-message, .legal-jarvis-thinking")) return;
      chat.scrollTop = chat.scrollHeight;
    };
    viewport.addEventListener("resize", keepLatestMessageVisible);
    return () => viewport.removeEventListener("resize", keepLatestMessageVisible);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (recorderRef.current?.state === "recording") {
      discardRecordingRef.current = true;
      recorderRef.current.stop();
    }
  }, [location.pathname]);

  useEffect(
    () => () => {
      discardRecordingRef.current = true;
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks?.().forEach((track) => track.stop());
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    },
    []
  );

  const transcribeRecording = useCallback(async (blob) => {
    setPhase("transcribing");
    try {
      const file = new File([blob], "jarvis-recording.webm", {
        type: blob.type || "audio/webm",
      });
      const result = await api.chat.transcribe(file);
      const text = String(result?.text || "").trim();
      if (!text) throw new Error("No speech was detected in the recording.");
      setDraft(text);
      setVoicePending(true);
      setPhase("idle");
      toast.success("Transcript ready. Review it before sending.");
    } catch (error) {
      setPhase("idle");
      toast.error(error?.message || "Audio transcription failed. Please try again.");
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (phase === "transcribing" || phase === "sending") return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice recording is not supported in this browser.");
      return;
    }
    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
        (type) => !MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(type)
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      discardRecordingRef.current = false;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        chunksRef.current = [];
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          setPhase((current) => (current === "recording" ? "idle" : current));
          return;
        }
        if (blob.size) {
          transcribeRecording(blob);
        } else {
          setPhase("idle");
          toast.error("No audio was captured. Please try again.");
        }
      };
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setPhase("recording");
    } catch (error) {
      toast.error(
        error?.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access and try again."
          : "Could not start recording. Please try again."
      );
    }
  }, [phase, stopSpeaking, transcribeRecording]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  }, []);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  const submitMessage = useCallback(
    async (text, fromVoice = false) => {
      if (sendLockRef.current) return;
      const clean = text.trim();
      if (clean.length < 2) {
        toast.error("Enter at least two characters.");
        return;
      }
      sendLockRef.current = true;
      stickToBottomRef.current = true;
      stopSpeaking();
      const history = messages
        .filter((message) => !message.error)
        .slice(-12)
        .map((message) => ({
          sender: message.role === "assistant" ? "ai" : "customer",
          content: message.text,
        }));
      const userMessage = {
        id: `jarvis-user-${Date.now()}`,
        role: "user",
        text: clean,
        time: timeNow(),
      };
      setMessages((current) => [...current, userMessage]);
      setDraft("");
      setVoicePending(false);
      setPhase("sending");
      try {
        const response = await api.legal.chat.send(clean, activeConversationId, history, matterId);
        const answer =
          String(
            response?.reply ||
              response?.response ||
              response?.data?.reply ||
              response?.data?.response ||
              response?.message ||
              "The assistant returned no response."
          ).trim() || "The assistant returned no response.";
        const assistantMessage = {
          id: `jarvis-assistant-${Date.now()}`,
          role: "assistant",
          text: answer,
          intent: response?.intent,
          time: timeNow(),
        };
        setMessages((current) => [...current, assistantMessage]);
        api.legal.conversations
          .append(activeConversationId, {
            matterId,
            title: clean.slice(0, 90),
            messages: [
              { role: "user", content: clean },
              { role: "assistant", content: answer, intent: response?.intent || "" },
            ],
          })
          .catch(() => {
            // The answer remains available if server-side history is down.
          });
        setPhase("idle");
        if (fromVoice) speakText(answer);
      } catch (error) {
        console.error("[JARVIS] chat request failed:", error);
        setMessages((current) => [
          ...current,
          {
            id: `jarvis-error-${Date.now()}`,
            role: "assistant",
            text: "I could not reach the legal assistant service. No legal conclusion has been generated.",
            error: true,
            time: timeNow(),
          },
        ]);
        setPhase("idle");
        toast.error(
          error?.message
            ? `Assistant service unavailable: ${error.message}`
            : "The assistant service is unavailable."
        );
      } finally {
        sendLockRef.current = false;
      }
    },
    [activeConversationId, matterId, messages, speakText, stopSpeaking]
  );

  const runCommand = useCallback(
    (raw, fromVoice) => {
      const text = raw.trim();
      const lower = text.toLowerCase().replace(/[.!?]+$/g, "").trim();

      if (/^(stop|stop reading|be quiet|silence)$/.test(lower)) {
        stopSpeaking();
        return true;
      }

      if (/^(read (that|it|the answer) again|read again|repeat that)$/.test(lower)) {
        if (lastAssistant) {
          speakText(lastAssistant.text);
        } else {
          toast.info("There is no answer to read yet.");
        }
        return true;
      }

      if (/^(clear|clear conversation|start over|reset)$/.test(lower)) {
        stopSpeaking();
        stickToBottomRef.current = true;
        setMessages([]);
        setVoicePending(false);
        setDraft("");
        toast.success("Counsel AI conversation cleared.");
        return true;
      }

      if (/^(close|dismiss|hide)$/.test(lower)) {
        closePanel();
        return true;
      }

      const searchMatch = text.match(
        /^(?:\/search|search(?: the library)?(?: for)?)\s+(.+)$/i
      );
      if (searchMatch) {
        const query = searchMatch[1].trim().replace(/[?.!]+$/g, "");
        if (query.length < 2) {
          toast.error("Enter at least two characters to search.");
          return true;
        }
        navigate(`/dashboard/search?q=${encodeURIComponent(query)}`);
        toast.info(`Searching for “${query}”.`);
        setOpen(false);
        return true;
      }

      const promptMatch = text.match(/^\/(research|draft|analyse|analyze|summary)\b(.*)$/i);
      if (promptMatch) {
        const key = `/${promptMatch[1].toLowerCase().replace("analyze", "analyse")}`;
        const argument = promptMatch[2].trim();
        const basePrompt = COMMAND_PROMPTS[key];
        const baseArgument = basePrompt.slice(key.length).trim();
        let prompt = basePrompt;
        if (argument) {
          prompt = argument.toLowerCase().startsWith(baseArgument.toLowerCase())
            ? `${key} ${argument}`
            : `${basePrompt} ${argument}`;
        }
        void submitMessage(prompt, fromVoice);
        return true;
      }

      const openMatch = text.match(
        /^(?:\/open\s+|open\s+|go to\s+|show me\s+|show\s+|take me to\s+)(.+)$/i
      );
      if (openMatch) {
        const route = findRoute(openMatch[1].replace(/[.!?]+$/g, ""));
        if (route) {
          navigate(route.path);
          toast.info(`Opening ${route.label}.`);
          setOpen(false);
          return true;
        }
      }

      return false;
    },
    [closePanel, lastAssistant, navigate, speakText, stopSpeaking, submitMessage]
  );

  const submitDraft = useCallback(
    (fromVoice = voicePending) => {
      if (isBusy || sendLockRef.current) return;
      const text = draft.trim();
      if (!text) return;
      if (text.length < 2) {
        toast.error("Enter at least two characters.");
        return;
      }
      const handled = runCommand(text, fromVoice);
      setDraft("");
      setVoicePending(false);
      if (!handled) void submitMessage(text, fromVoice);
    },
    [draft, isBusy, runCommand, submitMessage, voicePending]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    submitDraft(voicePending);
  };

  const handleComposerKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent?.isComposing) {
      event.preventDefault();
      submitDraft(voicePending);
    }
  };

  const cancelVoice = () => {
    setVoicePending(false);
    setDraft("");
    inputRef.current?.focus();
  };

  return (
    <div className="legal-jarvis">
      {open && (
        <section
          id="jarvis-panel"
          className="legal-jarvis-panel"
          role="dialog"
          aria-label="Counsel AI legal assistant"
        >
          <header className="legal-jarvis-header">
            <div className="legal-jarvis-heading">
              <span className="legal-jarvis-mark">
                <Sparkles size={17} />
              </span>
              <div>
                <strong>Counsel AI</strong>
                <span>Legal workspace assistant</span>
              </div>
            </div>
            <div className="legal-jarvis-header-actions">
              <button
                type="button"
                aria-label="Read the last answer"
                title="Read the last answer"
                onClick={() => {
                  if (lastAssistant) speakText(lastAssistant.text);
                  else toast.info("There is no answer to read yet.");
                }}
              >
                <Volume2 size={15} />
              </button>
              <button type="button" aria-label="Close Counsel AI" title="Close Counsel AI" onClick={closePanel}>
                <X size={16} />
              </button>
            </div>
          </header>

          <div
            className="legal-jarvis-messages"
            ref={chatRef}
            onScroll={handleChatScroll}
            role="log"
            aria-live="polite"
            style={{
              backgroundImage: `url(${legalChatWallpaper})`,
              backgroundRepeat: "repeat",
              backgroundSize: "480px 480px",
              backgroundPosition: "top left",
              backgroundColor: "#f7faff",
            }}
          >
            {messages.length === 0 ? (
              <div className="legal-jarvis-empty">
                <span className="legal-jarvis-empty-mark">
                  <Sparkles size={20} />
                </span>
                <h2>How can I assist?</h2>
                <p>
                  Ask a legal question, dictate with the microphone, or say “open cases”.
                </p>
                <div className="legal-jarvis-quick">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => {
                        setDraft(prompt);
                        inputRef.current?.focus();
                      }}
                    >
                      <span>{prompt}</span>
                      <ArrowRight size={12} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <JarvisMessage key={message.id} message={message} onRead={speakText} />
              ))
            )}
            {phase === "sending" && (
              <div className="legal-jarvis-message assistant">
                <span className="legal-jarvis-avatar">
                  <Sparkles size={14} />
                </span>
                <div className="legal-jarvis-bubble legal-jarvis-thinking">
                  <Loader2 size={13} className="legal-jarvis-spin" />
                  Checking verified legal sources…
                </div>
              </div>
            )}
          </div>

          {voicePending && draft.trim() && (
            <div className="legal-jarvis-confirm">
              <div className="legal-jarvis-confirm-head">
                <Mic size={12} /> Transcript ready
              </div>
              <div className="legal-jarvis-confirm-actions">
                <button type="button" onClick={() => speakText(draft)}>
                  <Volume2 size={12} /> Read again
                </button>
                <button type="button" className="send" onClick={() => submitDraft(true)}>
                  <Send size={12} /> Send confirmed
                </button>
                <button type="button" onClick={cancelVoice}>
                  <X size={12} /> Cancel
                </button>
              </div>
            </div>
          )}

          <form className="legal-jarvis-composer" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder="Ask a legal question…"
              rows={1}
              aria-label="Ask Counsel AI"
            />
            <div className="legal-jarvis-composer-actions">
              <button
                type="button"
                className={`legal-jarvis-mic ${isRecording ? "recording" : ""}`}
                onClick={toggleRecording}
                disabled={isBusy}
                aria-label={isRecording ? "Stop recording" : "Start voice recording"}
                title={isRecording ? "Stop recording" : "Push to talk"}
              >
                {isRecording ? <Square size={14} /> : <Mic size={15} />}
              </button>
              {phase === "speaking" && (
                <button
                  type="button"
                  className="legal-jarvis-stop"
                  onClick={stopSpeaking}
                  aria-label="Stop reading"
                  title="Stop reading"
                >
                  <Square size={13} /> Stop
                </button>
              )}
              <span className="legal-jarvis-hint">Alt+J</span>
              <button
                type="submit"
                className="legal-jarvis-send"
                disabled={!draft.trim() || isBusy}
                aria-label="Send message"
                title="Send message"
              >
                <Send size={15} />
              </button>
            </div>
          </form>

          <div className={`legal-jarvis-status ${phase}`} aria-live="polite">
            {phase === "recording" && (
              <>
                <span className="legal-jarvis-pulse" /> Listening. Press stop when finished.
              </>
            )}
            {phase === "transcribing" && (
              <>
                <Loader2 size={11} className="legal-jarvis-spin" /> Transcribing with Groq Whisper…
              </>
            )}
            {phase === "sending" && (
              <>
                <Loader2 size={11} className="legal-jarvis-spin" /> Checking verified legal sources…
              </>
            )}
            {phase === "speaking" && (
              <>
                <Volume2 size={11} /> Reading the answer aloud.
              </>
            )}
            {phase === "idle" && (
              <>
                <ShieldCheck size={11} /> Voice records only while you record. Audio is sent to Groq for transcription.
              </>
            )}
          </div>
        </section>
      )}

      <button
        type="button"
        className={`legal-jarvis-launcher ${open ? "open" : ""} ${isRecording ? "recording" : ""}`}
        onClick={() => (open ? closePanel() : setOpen(true))}
        aria-label={open ? "Close Counsel AI" : "Open Counsel AI assistant"}
        aria-expanded={open}
        aria-controls="jarvis-panel"
        title="Counsel AI (Alt+J)"
      >
        {isRecording ? <span className="legal-jarvis-pulse" /> : <Sparkles size={19} />}
        <span>Counsel AI</span>
      </button>
    </div>
  );
};

export default JarvisDock;

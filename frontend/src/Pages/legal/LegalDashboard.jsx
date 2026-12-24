import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCheck,
  ChevronDown,
  LogOut,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  Scale,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { api } from "../../service/api";
import useAuthStore from "../../Store/AuthStore";
import { toast } from "../../Components/ui";
import { prepareSpeechText } from "./legalSpeech";
import legalChatWallpaper from "../../assets/legal-chat-wallpaper.svg";

const legalChatWallpaperStyle = {
  backgroundImage: `url(${legalChatWallpaper})`,
  backgroundRepeat: "repeat",
  backgroundSize: "480px 480px",
  backgroundPosition: "top left",
  backgroundColor: "#f7faff",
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

const commandPrompts = {
  "/research": "/research Find current Ghanaian authority on adverse possession and continuous possession.",
  "/draft": "/draft Prepare a Statement of Claim for a land dispute in the High Court, Accra.",
  "/analyse": "/analyse Review this document for parties, key dates and potential risks.",
  "/summary": "/summary Summarise the key issues, authorities and next steps.",
};

const welcomeSuggestions = [
  {
    command: "/research",
    label: "Research a legal issue",
    detail: "Find statutes, cases and practice points.",
  },
  {
    command: "/draft",
    label: "Draft a document",
    detail: "Prepare a pleading, agreement or notice.",
  },
  {
    command: "/analyse",
    label: "Analyse a document",
    detail: "Extract issues, dates and risk flags.",
  },
  {
    command: "/summary",
    label: "Summarise a matter",
    detail: "Build a chronology and next-step list.",
  },
];

  const renderInline = (value, keyPrefix) =>
    String(value || "")
      .split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g)
      .filter(Boolean)
      .map((piece, index) => {
        const key = `${keyPrefix}-inline-${index}`;
        if (piece.startsWith("**") || piece.startsWith("__")) {
          return <strong key={key}>{piece.slice(2, -2)}</strong>;
        }
        if (piece.startsWith("`")) return <code key={key}>{piece.slice(1, -1)}</code>;
        if (piece.startsWith("*") || piece.startsWith("_")) {
          return <em key={key}>{piece.slice(1, -1)}</em>;
        }
        return <span key={key}>{piece}</span>;
      });

  const splitSubpoints = (value) =>
    String(value || "")
      .replace(/\s+/g, " ")
      .split(/\s(?=(?:\((?:[a-z]|[ivx]+|\d+)\)|[a-z]\))\s)/i)
      .map((item) => item.trim())
      .filter(Boolean);

  const renderListText = (value, keyPrefix) => {
    const parts = splitSubpoints(value);
    const subIndex = parts.findIndex((part) =>
      /^(?:\((?:[a-z]|[ivx]+|\d+)\)|[a-z]\))\s/i.test(part)
    );
    if (subIndex < 0 || parts.length - subIndex < 2) return renderInline(value, keyPrefix);
    const intro = parts.slice(0, subIndex).join(" ");
    const subItems = parts.slice(subIndex);
    return (
      <>
        {intro && <div className="legal-answer-intro">{renderInline(intro, `${keyPrefix}-intro`)}</div>}
        <ul className="legal-answer-sublist">
          {subItems.map((item, index) => (
            <li key={`${keyPrefix}-sub-${index}`}>
              {renderInline(
                item.replace(/^(?:\((?:[a-z]|[ivx]+|\d+)\)|[a-z]\))\s*/i, ""),
                `${keyPrefix}-sub-${index}`
              )}
            </li>
          ))}
        </ul>
      </>
    );
  };

  const parseAnswerBlocks = (text) => {
    const lines = String(text || "")
      .replace(/\r\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\s+(\d+)[.)]\s+(?=(?:\*\*|__|`|["'(])?[A-Z(])/g, "\n$1. ")
      .replace(/\s+([-*\u2022])\s+(?!\*)/g, "\n- ")
      .replace(/\s+(\((?:[a-z]|[ivx]+|\d+)\))\s+(?=(?:\*\*|__|`|["'(])?[A-Za-z])/gi, "\n$1 ")
      .replace(/\s+([a-z])[.)]\s+(?=(?:\*\*|__|`|["'(])?[A-Za-z])/g, "\n$1) ")
      .split("\n");
    const blocks = [];
    let index = 0;

    while (index < lines.length) {
      const value = lines[index].trim();
      if (!value) {
        index += 1;
        continue;
      }

      const heading = value.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
        index += 1;
        continue;
      }

      const numbered = value.match(/^(\d+)[.)]\s+(.*)$/);
      const bullet = value.match(/^[-*\u2022]\s+(.*)$/);
      const lettered = value.match(/^(?:\(([a-z]|[ivx]+|\d+)\)|([a-z])[.)])\s+(.*)$/i);
      if (numbered || bullet || lettered) {
        const kind = numbered ? "ol" : "ul";
        const items = [];
        while (index < lines.length) {
          const line = lines[index].trim();
          const match = kind === "ol"
            ? line.match(/^\d+[.)]\s+(.*)$/)
            : (line.match(/^[-*\u2022]\s+(.*)$/) || line.match(/^(?:\(([a-z]|[ivx]+|\d+)\)|([a-z])[.)])\s+(.*)$/i));
          if (!match) break;
          items.push(match[3] || match[1]);
          index += 1;
        }
        blocks.push({ kind, items });
        continue;
      }

      if (/^>\s?/.test(value)) {
        const quote = [];
        while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
          quote.push(lines[index].replace(/^\s*>\s?/, "").trim());
          index += 1;
        }
        blocks.push({ kind: "quote", text: quote.join(" ") });
        continue;
      }

      const paragraph = [value];
      index += 1;
      while (index < lines.length && lines[index].trim()) {
        const line = lines[index].trim();
        if (/^(?:#{1,4}\s+|\d+[.)]\s+|[-*\u2022]\s+|>\s?|(?:\(([a-z]|[ivx]+|\d+)\)|([a-z])[.)])\s+)/i.test(line)) break;
        paragraph.push(line);
        index += 1;
      }
      blocks.push({ kind: "p", text: paragraph.join(" ") });
    }

    return blocks;
  };

  export const FormattedLegalText = ({ text }) => {
    const blocks = parseAnswerBlocks(text);
    if (!blocks.length) return null;

    return (
      <div className="legal-formatted-text">
        {blocks.map((block, blockIndex) => {
          if (block.kind === "heading") {
            const Heading = `h${block.level}`;
            return (
              <Heading key={`block-${blockIndex}`}>
                {renderInline(block.text, `block-${blockIndex}`)}
              </Heading>
            );
          }
          if (block.kind === "quote") {
            return (
              <blockquote key={`block-${blockIndex}`}>
                {renderInline(block.text, `block-${blockIndex}`)}
              </blockquote>
            );
          }
          if (block.kind === "ol" || block.kind === "ul") {
            const List = block.kind;
            return (
              <List className="legal-answer-list" key={`block-${blockIndex}`}>
                {block.items.map((item, itemIndex) => (
                  <li key={`block-${blockIndex}-item-${itemIndex}`}>
                    {renderListText(item, `block-${blockIndex}-item-${itemIndex}`)}
                  </li>
                ))}
              </List>
            );
          }
          return (
            <p key={`block-${blockIndex}`}>
              {renderInline(block.text, `block-${blockIndex}`)}
            </p>
          );
        })}
      </div>
    );
  };

  const ChatMessage = ({ message, userInitials }) => {
    if (message.role === "user") {
      return (
        <div className="legal-message-row user">
          <div className="legal-message-content">
            <div className="legal-bubble">
              {message.text}
              {Array.isArray(message.attachments) && message.attachments.length > 0 && (
                <div className="legal-attachments">
                  {message.attachments.map((name) => (
                    <span className="legal-attachment-chip" key={name}>
                      <Paperclip size={11} /> {name}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="legal-message-meta">
              <span>{message.time}</span>
              <CheckCheck className="legal-message-tick" size={12} />
              <span>Delivered</span>
              {message.demo && <span className="legal-demo-tag">Demo</span>}
            </div>
          </div>
          <span className="legal-message-avatar user">{userInitials}</span>
        </div>
      );
    }

    return (
      <div className="legal-message-row assistant">
        <span className="legal-message-avatar">
          <Scale size={15} />
        </span>
        <div className="legal-message-content">
          <div className="legal-bubble">
            {message.text && <FormattedLegalText text={message.text} />}
            {Array.isArray(message.findings) && (
              <div className="legal-findings">
                {message.findings.map((finding) => (
                  <div className="legal-finding" key={finding}>
                    <span className="legal-finding-check" aria-hidden="true">&#10003;</span>
                    <span>{finding}</span>
                  </div>
                ))}
              </div>
            )}
            {message.demo && (
              <Link
                className="legal-result-link"
                to="/dashboard/research?case=SC%2F123%2F2024&demo=1"
              >
                View Full Result <ArrowRight size={12} />
              </Link>
            )}
            <div className="legal-disclaimer">
              {message.error
                ? "No legal conclusion was generated."
                : "AI-generated content. Verify all citations against authoritative Ghanaian legal sources before relying on it."}
            </div>
          </div>
          <div className="legal-message-meta">
            <span>{message.time}</span>
            {message.demo && <span className="legal-demo-tag">Workspace record</span>}
          </div>
        </div>
      </div>
    );
  };

const STARTER_MESSAGE_ID = "legal-assistant-welcome";
const STARTER_MESSAGE_TEXT =
  "Good day, Counsel. I am Counsel AI, your AI legal assistant for Ghana. Ask your question and I will quote the relevant Ghanaian law, with citations, as we work through it.";

const starterMessages = [
  {
    id: STARTER_MESSAGE_ID,
    role: "assistant",
    text: STARTER_MESSAGE_TEXT,
    time: "Now",
  },
];

const withoutStarterMessages = (items) =>
  items.filter((message) => {
    if (!message || message.role !== "assistant") return true;
    if (message.id === STARTER_MESSAGE_ID) return false;
    return (message.text || "").trim() !== STARTER_MESSAGE_TEXT;
  });

export const AILegalAssistant = ({
  userInitials,
  displayName = "",
  accountEmail = "",
  greeting = "Good day",
  onSignOut,
  signingOut = false,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const matterId = searchParams.get("matterId") || "";
  const conversationId = matterId
    ? `legal-matter-${matterId}`
    : "legal-dashboard-conversation";
  const storageKey = `legal.chat.history.${user?.uid || "local"}${matterId ? `.${matterId}` : ""}`;
  const [messages, setMessages] = useState(starterMessages);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voicePending, setVoicePending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speechVoices, setSpeechVoices] = useState([]);
  const [readAloud, setReadAloud] = useState(() => {
    try {
      return window.localStorage.getItem("legal.assistant.readAloud") !== "off";
    } catch {
      return true;
    }
  });
  const composerRef = useRef(null);
  const accountRef = useRef(null);

  const resizeComposer = () => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    const max = 160;
    const next = Math.min(el.scrollHeight, max);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  };
  const fileRef = useRef(null);
  const chatRef = useRef(null);
  const appliedCommandRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      let saved = [];
      try {
        const raw = window.localStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) saved = parsed;
      } catch {
        saved = [];
      }
      if (matterId) {
        try {
          const conversation = await api.legal.conversations.get(conversationId);
          const serverMessages = (conversation?.messages || [])
            .filter((message) => message.role !== "system")
            .map((message) => ({
              id: message.id || `server-${message.createdAt}`,
              role: message.role === "assistant" ? "assistant" : "user",
              text: message.content,
              intent: message.intent || undefined,
              time: message.createdAt
                ? new Date(Number(message.createdAt) * 1000).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Saved",
            }));
          if (serverMessages.length) saved = serverMessages;
        } catch {
          // A new matter conversation has no server record yet.
        }
      }
      if (!active) return;
      setMessages([
        ...starterMessages,
        ...withoutStarterMessages(saved.filter((message) => !message?.error)),
      ]);
      setMessagesLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [conversationId, matterId, storageKey]);

  useEffect(() => {
    if (!messagesLoaded) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(
          withoutStarterMessages(messages.filter((message) => !message.demo && !message.error))
        )
      );
    } catch {
      toast.warning("Conversation could not be saved in this browser.");
    }
  }, [messages, messagesLoaded, storageKey]);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages, sending]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const keepLatestMessageVisible = () => {
      if (chatRef.current) {
        chatRef.current.scrollTop = chatRef.current.scrollHeight;
      }
    };
    viewport.addEventListener("resize", keepLatestMessageVisible);
    return () => viewport.removeEventListener("resize", keepLatestMessageVisible);
  }, []);

  const command = searchParams.get("command");
  useEffect(() => {
    if (!command || appliedCommandRef.current === command) return;
    appliedCommandRef.current = command;
    const value = commandPrompts[command] || `${command} `;
    setDraft(value);
    composerRef.current?.focus();
  }, [command]);

  useEffect(() => {
    resizeComposer();
  }, [draft]);

  useEffect(() => {
    try {
      window.localStorage.setItem("legal.assistant.readAloud", readAloud ? "on" : "off");
    } catch {
      // Storage may be unavailable in private browsing modes.
    }
  }, [readAloud]);

  const applyCommand = (value) => {
    setDraft(commandPrompts[value] || `${value} `);
    composerRef.current?.focus();
    requestAnimationFrame(resizeComposer);
  };

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || []).slice(0, 5);
    if (!files.length) return;
    setAttachments((current) => [...current, ...files].slice(0, 5));
    event.target.value = "";
    toast.info("Attachment added locally. No file has been uploaded to the assistant.");
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const toggleReadAloud = () => {
    setReadAloud((current) => {
      const next = !current;
      if (!next) stopSpeaking();
      return next;
    });
  };

  const speakText = (text) => {
    const clean = prepareSpeechText(text);
    if (!clean || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-GB";
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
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
  };

  const transcribeRecording = async (blob) => {
    setTranscribing(true);
    try {
      const file = new File([blob], "counsel-recording.webm", {
        type: blob.type || "audio/webm",
      });
      const result = await api.chat.transcribe(file);
      const text = String(result?.text || "").trim();
      if (!text) throw new Error("No speech was detected in the recording.");
      setDraft(text);
      setVoicePending(true);
      if (readAloud) speakText(text);
      toast.success("Transcript ready. Confirm or edit it before sending.");
    } catch (error) {
      toast.error(error?.message || "Audio transcription failed. Please try again.");
    } finally {
      setTranscribing(false);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const startRecording = async () => {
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
        if (blob.size) transcribeRecording(blob);
      };
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (error) {
      toast.error(
        error?.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access and try again."
          : "Could not start recording. Please try again."
      );
    }
  };

  const toggleRecording = () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return undefined;
    const loadVoices = () => setSpeechVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
  }, []);

  useEffect(
    () => () => {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks?.().forEach((track) => track.stop());
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    },
    []
  );

  const handleSend = async () => {
    const text = draft.trim();
    if (!text && attachments.length === 0) return;

    stopSpeaking();
    setVoicePending(false);
    const attachmentNames = attachments.map((file) => file.name);
    const messageText = text || "Please review the attached document.";
    const history = withoutStarterMessages(
      messages.filter((message) => !message.demo && !message.error)
    )
      .map((message) => ({
        sender: message.role === "assistant" ? "ai" : "customer",
        content: message.text || (message.findings || []).join(" "),
      }));

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: messageText,
      attachments: attachmentNames,
      time: timeNow(),
    };

    const attachmentLine = attachmentNames.length
      ? `\nAttached files (names only, not uploaded): ${attachmentNames.join(", ")}`
      : "";
    const apiMessage = `${messageText}${attachmentLine}`;

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setAttachments([]);
    setSending(true);

    try {
      const response = await api.legal.chat.send(apiMessage, conversationId, history, matterId);
      const answer =
        response?.response ||
        response?.data?.response ||
        response?.message ||
        "The assistant returned no response.";
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: answer,
          intent: response?.intent,
          time: timeNow(),
        },
      ]);
      api.legal.conversations
        .append(conversationId, {
          matterId,
          title: messageText.slice(0, 90),
          messages: [
            { role: "user", content: apiMessage },
            { role: "assistant", content: answer, intent: response?.intent || "" },
          ],
        })
        .catch(() => {
          // The answer is still usable when server-side history is unavailable.
        });
      if (readAloud) speakText(answer);
    } catch (error) {
      console.error("[Legal Assistant] chat request failed:", error);
      const errorText = String(error?.message || "").trim();
      setMessages((current) => [
        ...current,
        {
          id: `assistant-error-${Date.now()}`,
          role: "assistant",
          text:
            errorText ||
            "I could not reach the connected assistant service. No legal conclusion has been generated. Please try again.",
          error: true,
          time: timeNow(),
        },
      ]);
      toast.error(
        error?.message
          ? `Assistant service unavailable: ${error.message}`
          : "The assistant service is unavailable.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const firstName = String(displayName || "").trim().split(/\s+/)[0] || "there";
  const hasUserMessages = messages.some((message) => message.role === "user");
  const conversationMessages = messages.filter((message) => message.id !== STARTER_MESSAGE_ID);

  const clearConversation = () => {
    stopSpeaking();
    stopRecording();
    setMessages(starterMessages);
    setVoicePending(false);
    setDraft("");
    setMoreOpen(false);
    toast.success("Conversation cleared.");
  };

  const exportTranscript = () => {
    const transcript = withoutStarterMessages(messages)
      .map((message) => `${message.time} ${message.role.toUpperCase()}: ${message.text || ""}`)
      .join("\n");
    const url = URL.createObjectURL(new Blob([transcript], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-legal-colleague-conversation.txt";
    link.click();
    URL.revokeObjectURL(url);
    setMoreOpen(false);
  };

  return (
    <section className="legal-card legal-ai-card">
      <div className="legal-ai-header">
        <div className="legal-ai-identity">
          <span className="legal-ai-avatar">
            <Scale size={18} />
          </span>
          <div>
            <div className="legal-ai-name">Counsel AI</div>
            <div className="legal-online">
              <span className="legal-online-dot" /> Online
            </div>
          </div>
        </div>
        <div className="legal-ai-controls">
          <button
            type="button"
            className="legal-new-chat"
            onClick={clearConversation}
            title="Start a new conversation"
          >
            <Plus size={14} /> <span>New chat</span>
          </button>
          <button
            type="button"
            className={`legal-read-aloud${readAloud ? " on" : ""}`}
            onClick={toggleReadAloud}
            aria-pressed={readAloud}
            title={
              readAloud
                ? "Reading replies aloud is on. Click to turn it off."
                : "Reading replies aloud is off. Click to turn it on."
            }
          >
            {readAloud ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>Read aloud {readAloud ? "on" : "off"}</span>
          </button>
          <span className="legal-command-label">Choose a quick command:</span>
          {["/research", "/draft", "/analyse", "/summary"].map((item) => (
            <button type="button" className="legal-command" key={item} onClick={() => applyCommand(item)}>
              {item}
            </button>
          ))}
          <div className="legal-dropdown-wrap">
            <button
              type="button"
              className="legal-icon-button"
              aria-label="More assistant options"
              aria-expanded={moreOpen}
              onClick={() => {
                setAccountOpen(false);
                setMoreOpen((value) => !value);
              }}
            >
              <MoreHorizontal size={17} />
            </button>
            {moreOpen && (
              <div className="legal-dropdown">
                <button type="button" className="legal-dropdown-item" onClick={clearConversation}>
                  Clear conversation
                </button>
                <button type="button" className="legal-dropdown-item" onClick={exportTranscript}>
                  Export transcript
                </button>
                <button
                  type="button"
                  className="legal-dropdown-item"
                  onClick={() => navigate("/dashboard/settings")}
                >
                  Assistant settings
                </button>
              </div>
            )}
          </div>
          <div className="legal-account-wrap" ref={accountRef}>
            <button
              type="button"
              className="legal-account-button"
              aria-label="Account menu"
              aria-expanded={accountOpen}
              title={displayName}
              onClick={() => {
                setMoreOpen(false);
                setAccountOpen((value) => !value);
              }}
            >
              <span className="legal-account-avatar">{userInitials}</span>
              <span className="legal-account-name">{firstName}</span>
              <ChevronDown size={13} />
            </button>
            {accountOpen && (
              <div className="legal-dropdown legal-account-menu" role="menu" aria-label="Account menu">
                <div className="legal-dropdown-title">
                  <span className="legal-dropdown-eyebrow">Signed in as</span>
                  <span className="legal-dropdown-name">{displayName}</span>
                  {accountEmail && <span className="legal-dropdown-email">{accountEmail}</span>}
                </div>
                <button
                  type="button"
                  className="legal-dropdown-item danger"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    onSignOut?.();
                  }}
                  disabled={signingOut}
                >
                  <LogOut size={14} /> {signingOut ? "Signing out..." : "Sign Out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="legal-chat" ref={chatRef} style={legalChatWallpaperStyle}>
        {!hasUserMessages && conversationMessages.length === 0 && (
          <div className="legal-chat-hero">
            <span className="legal-chat-hero-mark">
              <Scale size={24} />
            </span>
            <h1>{greeting}, {firstName}!</h1>
            <p>
              Counsel AI is your legal practice assistant for Ghana. Ask about a matter,
              draft a document, or analyse a file.
            </p>
            <div className="legal-chat-suggestions">
              {welcomeSuggestions.map((item) => (
                <button
                  type="button"
                  className="legal-chat-suggestion"
                  key={item.command}
                  onClick={() => applyCommand(item.command)}
                >
                  <span>{item.label}</span>
                  <small>{item.detail}</small>
                </button>
              ))}
            </div>
          </div>
        )}
        {conversationMessages.map((message) => (
          <ChatMessage key={message.id} message={message} userInitials={userInitials} />
        ))}
        {sending && (
          <div className="legal-message-row assistant">
            <span className="legal-message-avatar">
              <Scale size={15} />
            </span>
            <div className="legal-bubble legal-typing" aria-label="Assistant is responding">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      <div className="legal-composer">
        {attachments.length > 0 && (
          <div className="legal-attachments">
            {attachments.map((file, index) => (
              <span className="legal-attachment-chip" key={`${file.name}-${index}`}>
                <Paperclip size={11} /> {file.name}
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
        {voicePending && draft.trim() && (
          <div className="legal-voice-confirm">
            <div className="legal-voice-confirm-head">
              <Mic size={13} /> Confirm your words
            </div>
            <p>{draft}</p>
            <div className="legal-voice-actions">
              <button type="button" onClick={() => speakText(draft)}>
                <Volume2 size={13} /> Read again
              </button>
              <button
                type="button"
                className="legal-voice-send"
                onClick={handleSend}
                disabled={sending || !draft.trim()}
              >
                <Send size={13} /> Send confirmed
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setVoicePending(false);
                  setDraft("");
                }}
              >
                Discard
              </button>
            </div>
          </div>
        )}
        {(recording || transcribing || speaking) && (
          <div className={`legal-voice-status${recording ? " recording" : ""}`}>
            {recording ? (
              <>
                <span className="legal-voice-pulse" /> Listening. Tap the square to stop.
              </>
            ) : transcribing ? (
              <>
                <span className="legal-voice-pulse" /> Transcribing your audioâ€¦
              </>
            ) : (
              <>
                <Volume2 size={13} /> Reading aloud.
                <button type="button" onClick={stopSpeaking}>
                  Stop
                </button>
              </>
            )}
          </div>
        )}
        <div className="legal-composer-row">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            multiple
            hidden
            onChange={handleFiles}
          />
          <button
            type="button"
            className="legal-icon-button"
            aria-label="Attach document"
            onClick={() => fileRef.current?.click()}
          >
            <Paperclip size={17} />
          </button>
          <button
            type="button"
            className={`legal-icon-button legal-mic${recording ? " recording" : ""}`}
            aria-label={recording ? "Stop recording" : "Speak your instruction"}
            onClick={toggleRecording}
            disabled={transcribing || sending}
          >
            {recording ? <Square size={15} /> : <Mic size={17} />}
          </button>
          <textarea
            ref={composerRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your legal question or instruction…"
            aria-label="Type your legal question or instruction"
            rows={1}
          />
          <button
            type="button"
            className="legal-send"
            onClick={handleSend}
            disabled={sending || (!draft.trim() && attachments.length === 0)}
          >
            <Send size={14} /> <span>Send</span>
          </button>
        </div>
      </div>
    </section>
  );
};

const LegalDashboard = () => {
  return null;
};

export default LegalDashboard;



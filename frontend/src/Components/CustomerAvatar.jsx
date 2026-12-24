import { useState } from "react";
import { User } from "lucide-react";
import { resolveMediaUrl } from "../service/api";

const SIZE_STYLES = {
    sm: "h-9 w-9 rounded-xl text-xs",
    md: "h-10 w-10 rounded-xl text-xs",
    lg: "h-16 w-16 rounded-2xl text-xl",
};

const ICON_SIZES = { sm: 15, md: 16, lg: 26 };

const CustomerAvatar = ({
    src,
    initials,
    name,
    colorClass = "bg-slate-500",
    size = "md",
    className = "",
}) => {
    const resolved = resolveMediaUrl(src);
    const [failedSrc, setFailedSrc] = useState("");

    const showPhoto = Boolean(resolved) && failedSrc !== resolved;
    const sizeStyle = SIZE_STYLES[size] || SIZE_STYLES.md;

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden font-bold text-white shadow-xs ${sizeStyle} ${showPhoto ? "bg-[hsl(var(--muted))] ring-1 ring-black/5" : colorClass
                } ${className}`}
        >
            {showPhoto ? (
                <img
                    src={resolved}
                    alt={name ? `${name}'s profile picture` : "Customer profile picture"}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSrc(resolved)}
                />
            ) : initials ? (
                <span aria-hidden="true">{initials}</span>
            ) : (
                <User size={ICON_SIZES[size] || ICON_SIZES.md} aria-hidden="true" />
            )}
        </div>
    );
};

export default CustomerAvatar;

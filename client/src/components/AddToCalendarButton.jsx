import { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";

const TOKEN_KEY = "gcal_access_token";
const EXP_KEY = "gcal_access_exp";

// Session Token Cache Helpers
const getCachedToken = () => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const exp = Number(sessionStorage.getItem(EXP_KEY) || 0);
    if (token && Date.now() < exp) return token;
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(EXP_KEY);
    return null;
};

// Direct Google Calendar Event Sync Button
const AddToCalendarButton = ({ item, isPersonal = false, variant = "secondary" }) => {
    const [syncing, setSyncing] = useState(false);
    const [syncedCount, setSyncedCount] = useState(null);
    const [error, setError] = useState("");

    const d = item?.extractedDetails || {};
    const hasDate = Boolean(
        d.primaryDate || (Array.isArray(d.timetable) && d.timetable.some((r) => r.examDate))
    );

    const syncWithToken = async (accessToken) => {
        try {
            setSyncing(true);
            setError("");
            const res = await axios.post(
                `${import.meta.env.VITE_BASE_URL}/calendar/sync`,
                {
                    accessToken,
                    itemId: item._id,
                    source: isPersonal ? "personal" : "notice",
                },
                { withCredentials: true }
            );
            setSyncedCount(res.data?.createdCount || 1);
        } catch (err) {
            if (err.response?.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
                sessionStorage.removeItem(EXP_KEY);
                requestGoogleConsent();
                return;
            }
            setError(err.response?.data?.message || "Calendar sync failed");
        } finally {
            setSyncing(false);
        }
    };

    // Google OAuth Consent Popup (Calendar Scope)
    const requestGoogleConsent = useGoogleLogin({
        scope: "https://www.googleapis.com/auth/calendar.events",
        onSuccess: (tokenResponse) => {
            const token = tokenResponse.access_token;
            const expiresInMs = ((tokenResponse.expires_in || 3600) - 60) * 1000;
            sessionStorage.setItem(TOKEN_KEY, token);
            sessionStorage.setItem(EXP_KEY, String(Date.now() + expiresInMs));
            syncWithToken(token);
        },
        onError: () => setError("Google permission cancelled"),
    });

    if (!hasDate) return null;

    const handleClick = () => {
        if (syncing) return;
        const cached = getCachedToken();
        if (cached) {
            syncWithToken(cached);
        } else {
            requestGoogleConsent();
        }
    };

    const baseStyle =
        syncedCount !== null
            ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
            : variant === "primary"
              ? "bg-blue-600 text-white hover:bg-blue-500"
              : "border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800";

    return (
        <div className="inline-flex flex-col items-start">
            <button
                type="button"
                onClick={handleClick}
                disabled={syncing}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 cursor-pointer ${baseStyle}`}
            >
                {syncing
                    ? "Adding..."
                    : syncedCount !== null
                      ? `Added${syncedCount > 1 ? ` (${syncedCount})` : ""} ✓`
                      : "Add to Calendar"}
            </button>
            {error && <span className="mt-1 text-[11px] text-red-400">{error}</span>}
        </div>
    );
};

export default AddToCalendarButton;

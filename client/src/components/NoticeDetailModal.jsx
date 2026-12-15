import {
    buildGoogleMapsUrl,
    formatDate,
    formatDocType,
} from "../utils/noticeHelpers";
import AddToCalendarButton from "./AddToCalendarButton";

// Read-Only Notice & Schedule Detail Modal
const NoticeDetailModal = ({ item, onClose }) => {
    if (!item) return null;

    const d = item.extractedDetails || {};
    const mapsUrl = buildGoogleMapsUrl(d.venue);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-md">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-400">
                            {formatDocType(d.documentType)}
                        </span>
                        <h3 className="mt-2 text-xl font-bold text-white">
                            {d.eventName || item.title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-sm text-slate-400 hover:text-white cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm sm:grid-cols-3">
                    <div>
                        <p className="text-xs text-slate-500">Date</p>
                        <p className="font-medium text-white">{formatDate(d.primaryDate)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500">Time</p>
                        <p className="font-medium text-white">
                            {d.startTime || "—"}
                            {d.endTime ? ` - ${d.endTime}` : ""}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500">Venue</p>
                        <p className="font-medium text-white">{d.venue || "—"}</p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    <AddToCalendarButton
                        item={item}
                        isPersonal={Boolean(item.isPersonal)}
                        variant="primary"
                    />
                    {mapsUrl && (
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-slate-800"
                        >
                            Open Venue in Google Maps
                        </a>
                    )}
                    <a
                        href={`${import.meta.env.VITE_BASE_URL}/${
                            item.isPersonal ? "personal-docs" : "notices"
                        }/${item._id}/file`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                        View Original File
                    </a>
                </div>

                {d.timetable?.length > 0 && (
                    <div className="mt-5">
                        <h4 className="mb-2 text-sm font-semibold text-white">Schedule</h4>
                        <div className="overflow-x-auto rounded-xl border border-slate-800">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-800 bg-slate-950 text-slate-400">
                                    <tr>
                                        <th className="px-3 py-2">Subject</th>
                                        <th className="px-3 py-2">Date</th>
                                        <th className="px-3 py-2">Time</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {d.timetable.map((row, idx) => (
                                        <tr key={idx}>
                                            <td className="px-3 py-2 text-white">{row.subject}</td>
                                            <td className="px-3 py-2 text-slate-300">
                                                {formatDate(row.examDate)}
                                            </td>
                                            <td className="px-3 py-2 text-slate-300">
                                                {row.time || "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {d.instructions && (
                    <div className="mt-5">
                        <h4 className="mb-1 text-sm font-semibold text-white">Instructions</h4>
                        <p className="whitespace-pre-line rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs leading-relaxed text-slate-300">
                            {d.instructions}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NoticeDetailModal;

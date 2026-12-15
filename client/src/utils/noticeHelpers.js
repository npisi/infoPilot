// Date & Document Type Formatters
export const formatDate = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

export const formatDocType = (type) => {
    if (!type) return "Notice";
    return type
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
};

// Smart Venue Filter & Google Maps Link Builder
const MAPS_URL_REGEX = /^https?:\/\/(?:www\.)?(?:google\.com\/maps|maps\.google\.com|goo\.gl\/maps|maps\.app\.goo\.gl)\S*/i;

const INTERNAL_SEGMENT_REGEX =
    /^(?:online|virtual|zoom|google\s*meet|ms\s*teams|teams|tbd|na|n\/a|none|(?:(?:1st|2nd|3rd|\d+th|ground|first|second|third)\s+)?(?:computer\s+|it\s+|mca\s+|mba\s+|main\s+)?(?:lab|laboratory|labs|room|rooms|class\s*room|classroom|lecture\s*hall|seminar\s*hall|conference\s*room|auditorium|block|wing|floor|cabin|dept|department)(?:\s*(?:no\.?|#|-|:)?\s*[A-Za-z0-9&-]+(?:\s*(?:&|and|\/|-)\s*[A-Za-z0-9-]+)*)?)$/i;

const ADDRESS_CUE_REGEX =
    /(?:\b\d{6}\b|\b(?:road|rd|street|st|avenue|ave|lane|marg|nagar|sector|phase|colony|chowk|complex|campus|university|college|institute|academy|hotel|convention|cent(?:er|re)|stadium|ground|park|tower|plaza|mall|near|opp\.?|opposite|behind|beside|pune|mumbai|delhi|bangalore|bengaluru|hyderabad|chennai|akurdi|pradhikaran)\b)/i;

export const isMappableLocation = (venue) => {
    if (!venue || typeof venue !== "string") return false;
    const trimmed = venue.trim();
    if (trimmed.length < 3) return false;
    if (MAPS_URL_REGEX.test(trimmed)) return true;

    const segments = trimmed
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    if (segments.length > 0 && segments.every((seg) => INTERNAL_SEGMENT_REGEX.test(seg))) {
        return false;
    }

    return ADDRESS_CUE_REGEX.test(trimmed) || (segments.length >= 2 && !segments.some((s) => INTERNAL_SEGMENT_REGEX.test(s)));
};

export const buildGoogleMapsUrl = (venue) => {
    if (!isMappableLocation(venue)) return null;
    const trimmed = venue.trim();
    if (MAPS_URL_REGEX.test(trimmed)) return trimmed;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
};

// Positive lengths denote required strings. Negative lengths are optional.
export const definitions = {
  venues: {
    title: 100,
    capacity: "integer",
    location: 200,
    directions: 600,
    mapUrl: -600,
    requestNote: -500,
  },
  equipment: { title: 100, quantity: "integer", venue: -36, requestNote: 500 },
  event_requests: {
    owner: 36,
    title: 90,
    description: 1200,
    preferredDate: -40,
    stage: 32,
    eventId: -36,
  },
  attendance: { ref: 36, registration: 36, markedBy: 36 },
  feedback: { ref: 36, owner: 36, rating: "integer", comment: -1000 },
  resources: { title: 120, url: 800, description: -400 },
  gallery: { ref: 36, title: 120, caption: -500, fileId: -36, videoUrl: -500 },
  sponsors: { title: 100, url: -500, fileId: 36 },
  testimonials: { quote: 700, attribution: 120, ref: -36 },
  subscribers: {
    email: 254,
    consentedAt: 40,
    tokenHash: 64,
    unsubscribedAt: -40,
  },
  contact_messages: {
    name: 100,
    email: 254,
    category: 20,
    message: 1600,
    status: 20,
  },
};
export const published = [
  "venues",
  "equipment",
  "resources",
  "gallery",
  "sponsors",
  "testimonials",
];
export const schema = Object.entries(definitions).map(([table_id, fields]) => ({
  database_id: "cicada",
  table_id,
  name: table_id,
  permissions: published.includes(table_id) ? ['read("any")'] : [],
  row_security: false,
  columns: Object.entries(fields).map(([key, size]) =>
    typeof size === "number"
      ? { key, type: "string", size: Math.abs(size), required: size > 0 }
      : { key, type: size, required: true },
  ),
}));

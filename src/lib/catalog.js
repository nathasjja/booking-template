import D from '../data/spa.js';

export const spa = D.spa;
export const svc = (id) => D.services.find((s) => s.id === id);
export const therapist = (id) => D.therapists.find((t) => t.id === id);
export const addOn = (id) => D.addOns.find((a) => a.id === id);
export const mood = (id) => D.moods.find((m) => m.id === id);
export const therapistsFor = (s) => D.therapists.filter((t) => t.skills.includes(s.category));

export default D;

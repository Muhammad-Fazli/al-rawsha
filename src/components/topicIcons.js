import { Hand, CircleQuestionMark, House, Heart, Clock, Coffee, Zap, ShoppingBag, Plane, Users, BookText } from 'lucide-preact';

const MAP = { hand: Hand, help: CircleQuestionMark, home: House, heart: Heart, clock: Clock, coffee: Coffee, zap: Zap, bag: ShoppingBag, plane: Plane, users: Users };
export const topicIcon = (key) => MAP[key] || BookText;

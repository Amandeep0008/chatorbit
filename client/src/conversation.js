// History can finish loading after a new message has already arrived.
export function mergeHistory(history, incoming) {
  const ids = new Set(history.map(item => item._id));
  return [...history, ...incoming.filter(item => !ids.has(item._id))];
}

export const guest = { id: 'local-guest', username: 'Guest' };

const scripts = {
  general: [
    ['Priya', 'Hello from the design team! We’re planning our next meetup.'],
    ['Arjun', 'How about Saturday morning at the park?'],
    ['Priya', 'Works for me. Who else is joining?'],
  ],
  javascript: [
    ['Neha', 'What helped you get comfortable with React?'],
    ['Dev', 'I built a tiny reading list and added one feature a day.'],
  ],
  random: [
    ['Arjun', 'Share a good song for the train ride home?'],
    ['Dev', 'I’ve been listening to acoustic covers lately.'],
  ],
};

// A local session with no network connection, shared account or persistent data.
export function createPreview() {
  const rooms = new Map();
  const now = Date.now();
  let id = 0;
  for (const [room, lines] of Object.entries(scripts)) {
    const messages = lines.map(([sender, text], i) => ({
      _id: ++id, sender, senderId: sender, room, text,
      createdAt: now - (lines.length - i) * 60000,
    }));
    rooms.set(room, {
      messages,
      people: [...new Set(messages.map(message => message.sender)), guest.username],
    });
  }
  return {
    read(room) {
      const { messages, people } = rooms.get(room);
      return { messages: [...messages], people };
    },
    send(room, text) {
      const clean = text.trim().slice(0, 500);
      if (!clean) return;
      rooms.get(room).messages.push({
        _id: ++id, sender: guest.username, senderId: guest.id, room,
        text: clean, createdAt: Date.now(),
      });
    },
  };
}

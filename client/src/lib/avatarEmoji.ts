// List of fun emojis for avatar fallbacks
const AVATAR_EMOJIS = [
  '😀', '😃', '😄', '😁', '😆', '😊', '😇', '🙂', '🙃', '😉',
  '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝',
  '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒',
  '🤔', '🤗', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄',
  '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵',
  '🤯', '🤠', '🥸', '😈', '👿', '👹', '👺', '💀', '☠️', '👻',
  '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽',
  '🙀', '😿', '😾', '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻',
  '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🦄', '🦋',
  '🐝', '🦉', '🦆', '🦅', '🦇', '🐺', '🐗', '🐴', '🦓', '🦒'
];

/**
 * Generates a consistent random emoji for a user based on their identifier
 * @param identifier - User ID, email, or name
 * @returns A consistent emoji for this user
 */
export function getAvatarEmoji(identifier: string): string {
  if (!identifier) {
    return AVATAR_EMOJIS[0]; // Default fallback
  }

  // Simple hash function to convert string to number
  let hash = 0;
  for (let i = 0; i < identifier.length; i++) {
    const char = identifier.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Use absolute value and modulo to get index
  const index = Math.abs(hash) % AVATAR_EMOJIS.length;
  
  return AVATAR_EMOJIS[index];
}

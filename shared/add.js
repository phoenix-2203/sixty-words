// "I'll add it": your own words from before go to the end of your message, exactly as you typed them.
// The server and the page both use this file, so the server knows the longer message and needn't read it again.

export function addTo(message, words) {
  const before = message.trimEnd();
  return `${before}${/[\p{L}\p{N}]$/u.test(before) ? "." : ""} ${words}`;
}

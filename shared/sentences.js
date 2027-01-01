// Cuts what he says into sentences. The server and the page both use this file: with his voice on, every sentence is
// a sound of its own. So he can begin at once, while the one with a name in it is still being made.

const END = /(?<=[.?!][”"’']?)(?<!\b(?:Mr|Mrs|Ms|Dr|Prof|St)\.)\s+/u;

/** "Don't tell me. Tell Femi." becomes "Don't tell me." and "Tell Femi." */
export const sentences = (line) => String(line).trim().split(END).filter(Boolean);

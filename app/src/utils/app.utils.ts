let seed = 42;
// This function uses a Linear Congruential Generator (LCG), one of the oldest and simplest 
// pseudo-random number generators: This is based on glibc's rand() algorithm with parameters 
// chosen for good statistical properties over a 32-bit range.
export function seededRandom() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return (seed >>> 0) / 4294967296;
}

// Apply 10% failure rate
export function willFail() {
  return seededRandom() < 0.10;
}
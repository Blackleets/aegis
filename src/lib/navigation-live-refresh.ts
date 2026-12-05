export function shouldRefreshNavigationData(
  lastRefreshAt: number,
  now = Date.now(),
  minimumIntervalMs = 10_000,
) {
  return lastRefreshAt <= 0 || now - lastRefreshAt >= minimumIntervalMs;
}

// Public routes and known view state only. Never propagate preview credentials.
export function publicLink(source = location) {
  const url = new URL("https://tarikbamarouf.com/");
  url.pathname = source.pathname;
  const params = new URLSearchParams(source.search);
  for (const [key, pattern] of Object.entries({
    lang: /^(ar|en)$/,
    scene: /^(day|night|dusk)$/,
    slide: /^\d{1,3}$/,
    image: /^\d{1,3}$/,
    district: /^[a-z0-9-]{1,50}$/,
    project: /^[a-z0-9-]{1,80}$/,
  })) {
    const value = params.get(key);
    if (value && pattern.test(value)) url.searchParams.set(key, value);
  }
  if (
    /^#(?:city|door-[\w-]+|about|services|process|contact|work|view|info|projects|clients|gallery|credentials|[a-z-]+-district)$/.test(
      source.hash,
    )
  )
    url.hash = source.hash;
  return url.href;
}

// A broken pack must not fan out into a failed fetch for every material
// while the browser is offline. One bounded wait per renderer, released as
// soon as the connection returns. Workers can miss the window's online event.
let pending: Promise<void> | undefined;
export function waitForNetwork() {
  if (navigator.onLine !== false) return;
  if (!pending) {
    pending = new Promise<void>(resolve => {
      const finish = () => {
        clearTimeout(deadline);
        clearInterval(check);
        globalThis.removeEventListener("online", finish);
        resolve();
      };
      const deadline = setTimeout(finish, 4000);
      const check = setInterval(() => { if (navigator.onLine !== false) finish(); }, 150);
      globalThis.addEventListener("online", finish);
    }).finally(() => { pending = undefined; });
  }
  return pending;
}

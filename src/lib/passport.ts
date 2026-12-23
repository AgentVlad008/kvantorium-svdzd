export const expressGoal = 330;
// Каждая находка хранится отдельно, чтобы две вкладки не перезаписывали прогресс.
const prefix = "kv-passport-v1:";
const session = new Map<string,string>();
let persistent = true;
export function readMark(key:string) {
	try { return localStorage.getItem(prefix + key) ?? session.get(key); }
	catch { persistent = false; return session.get(key); }
}
export function canSave() { return persistent; }
export function record(key:string, value = "1") {
	if (readMark(key) === value) return;
	session.set(key,value);
	try { localStorage.setItem(prefix + key,value); }
	catch { persistent = false; }
	window.dispatchEvent(new CustomEvent("kv-stamp",{detail:key}));
}

export function resetProgress() {
	const progress = (key:string) => key.startsWith(prefix) && key !== prefix+"number";
	try {
		for (const key of Object.keys(localStorage)) {
			if (progress(key)) localStorage.removeItem(key);
		}
	} catch {
		if (persistent) return false;
	}
	for (const key of session.keys()) if (key !== "number") session.delete(key);
	return true;
}

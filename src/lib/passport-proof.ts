// The private signing key stays in this browser. The PNG only contains a public fingerprint.
const algorithm = { name:"ECDSA", namedCurve:"P-256" };
const signing = { name:"ECDSA", hash:"SHA-256" };
const encode = (data:ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(data)));
const decode = (text:string) => Uint8Array.from(atob(text), c=>c.charCodeAt(0));
const message = (serial:string, challenge:string) =>
	new TextEncoder().encode("kvantorium-svdzd/contest/v1/4/27/330/"+serial+"/"+challenge);

async function fingerprint(serial:string, key:string) {
	const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(serial+"."+key));
	return Array.from(new Uint8Array(bytes,0,8),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase().match(/.{4}/g)!.join("-");
}

async function keys() {
	const db = await new Promise<IDBDatabase>((resolve,reject)=>{
		const request=indexedDB.open("kv-passport-signing",1);
		request.onupgradeneeded=()=>request.result.createObjectStore("keys");
		request.onsuccess=()=>resolve(request.result);
		request.onerror=()=>reject(request.error);
	});
	try {
		const saved=await new Promise<CryptoKeyPair|undefined>((resolve,reject)=>{
			const request=db.transaction("keys").objectStore("keys").get("v1");
			request.onsuccess=()=>resolve(request.result);
			request.onerror=()=>reject(request.error);
		});
		if (saved) return saved;
		const fresh=await crypto.subtle.generateKey(algorithm,false,["sign","verify"]);
		// Check again inside the write transaction in case another tab just enrolled.
		return await new Promise<CryptoKeyPair>((resolve,reject)=>{
			const tx=db.transaction("keys","readwrite");
			const store=tx.objectStore("keys");
			const request=store.get("v1");
			request.onsuccess=()=>{if (!request.result) store.add(fresh,"v1");};
			tx.oncomplete=()=>resolve(request.result || fresh);
			tx.onabort=()=>reject(tx.error);
		});
	} finally { db.close(); }
}

export async function identity(serial:string) {
	const pair=await keys();
	const publicKey=encode(await crypto.subtle.exportKey("raw",pair.publicKey));
	const code=await fingerprint(serial,publicKey);
	return {
		code,
		async answer(challenge:string) {
			if (!/^\d{8}$/.test(challenge)) throw Error();
			const signature=await crypto.subtle.sign(signing,pair.privateKey,message(serial,challenge));
			return [serial,publicKey,encode(signature)].join(".");
		}
	};
}

export async function verify(code:string,challenge:string,response:string) {
	const fields=response.replace(/\s/g,"").split(".");
	const [serial,raw,signature]=fields;
	if (fields.length!==3 || !/^\d{6}$/.test(serial) || !/^\d{8}$/.test(challenge) ||
		raw.length!==88 || signature.length!==88 || await fingerprint(serial,raw)!==code) return false;
	const key=await crypto.subtle.importKey("raw",decode(raw),algorithm,false,["verify"]);
	return await crypto.subtle.verify(signing,key,decode(signature),message(serial,challenge));
}

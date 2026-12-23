import sharp from "sharp";
import { writeFileSync } from "node:fs";
const details = [];
// Карта в координатах SVG. У каждого участка собственный профиль хребта.
const { sin, cos, exp } = Math;
function relief(seed) {
	const a = seed * 2.39;
	const peaks = [-1, 0, 1].map((i) => ({
		x: i * (144 + 22 * cos(a + i)), y: 62 * sin(a + i * 2),
		rx: 86 + 15 * sin(a * 2 + i), ry: 74 + 18 * cos(a - i * 2),
		h: 70 + 27 * cos(a + i * 3),
	}));
	return (x, y) => {
		const u = x + 17*sin(y*.034+a) + 6*sin(x*.057+y*.072) + 2*cos(y*.23+x*.08);
		const v = y + 23*cos(x*.021-a) + 8*sin(x*.052+y*.047+a) + 2*sin(x*.187-y*.1);
		let h = 16 - (x/72)**2 - (y/44)**2;
		for (const p of peaks) h += p.h * exp(-(((u-p.x)/p.rx)**2 + ((v-p.y)/p.ry)**2));
		// Низина и русло, выходящее к южному берегу.
		const valley = x - 76*sin(a) - 25*sin(.039*y+a) - 5*sin(.14*y);
		h -= (seed % 3 === 1 ? 64 : 24) * exp(-((valley/31)**2 + ((y-83)/76)**2));
		return Math.min(h-13, 332-Math.hypot(x,y), 225-Math.abs(y));
	};
}
// Только при статической сборке. Освещение от северо-запада и изолинии
// с постоянным шагом высоты, поэтому крутые склоны читаются плотнее.
for (let seed=0; seed<14; seed++) {
	const heightAt = relief(seed);
	const width = 1440, height = 980;
	const field = new Float32Array(width*height);
	const pixels = Buffer.alloc(width*height*4);
	let random = seed + 17;
	for (let i=0; i<field.length; i++) {
		field[i] = heightAt((i%width)/2-360, Math.floor(i/width)/2-245);
	}
	for (let i=width; i<field.length-width; i++) {
		const h = field[i];
		if (h < -2.7) continue;
		const dx = field[i+1]-field[i-1], dy = field[i+width]-field[i-width];
		const slope = Math.hypot(dx,dy) || .001;
		const level = Math.round(h/7);
		const line = Math.max(0, 1-Math.abs(h-level*7)/slope/(level%4===0 ? 1.65 : 1));
		const land = h>=0;
		const rise = Math.min(1, Math.max(h,0)/85);
		random = (Math.imul(random,1664525)+1013904223)>>>0;
		const grain = (random/4294967296-.5)*8;
		const light = 22*Math.tanh((dx+dy)*.85)+grain-line*(level%4===0 ? 63 : 37);
		const k=i*4;
		pixels[k] = land ? 194-64*rise+light : 121;
		pixels[k+1] = land ? 216-35*rise+light : 184;
		pixels[k+2] = land ? 167-27*rise+light : 184;
		pixels[k+3] = land ? 195 : Math.round(80*(1+h/2.7)+line*48);
	}
	// Редкие рощи на пологих участках и высотная отметка на вершине.
	const trees = [];
	let summit = [0,0], maxHeight = 0;
	for(let x=-260;x<=260;x+=5) for(let y=-170;y<=170;y+=5){
		const h=heightAt(x,y);
		if(h>maxHeight){maxHeight=h;summit=[x,y];}
	}
	for (let n=0;n<800 && trees.length<30;n++) {
		const x=Math.round(230*cos(n*17.73+seed)), y=Math.round(130*sin(n*14.37+seed));
		const h=heightAt(x,y);
		if(h<10 || h>48 || Math.abs(heightAt(x+3,y)-h)>1.8) continue;
		if(sin(.034*x+seed)+cos(.047*y)<.85 || trees.some(([a,b])=>Math.hypot(x-a,y-b)<18)) continue;
		trees.push([x,y]);
	}
	details.push({trees,summit});
	await sharp(pixels,{raw:{width,height,channels:4}}).webp({quality:84}).toFile(`src/assets/terrain/hill-${seed}.webp`);
}
writeFileSync("src/assets/terrain/details.json",JSON.stringify(details)+"\n");

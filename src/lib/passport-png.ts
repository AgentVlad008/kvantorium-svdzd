// Take a snapshot of all three tabs, including the ones hidden on screen.
export function downloadPassport(book: HTMLDialogElement, code:string) {
	const entries = (selector: string) => [...book.querySelectorAll<HTMLElement>(selector)];
	const value = (selector: string) => book.querySelector(selector)!.textContent!.trim();
	const stamps = entries(".stamps [data-mark]");
	const crew = entries(".crew [data-mark]");
	const routes = entries("[data-route]");
	const earned = (el: HTMLElement) => el.classList.contains("earned");
	const master = [...stamps, ...crew].every(earned);
	const ink = book.dataset.tier==="4" ? "#281c50" : master ? "#193656" : "#124d43";
	const gold = "#ffda8b", paper = "#fffbee", muted = "#756f60";
	const canvas = document.createElement("canvas");
	canvas.width = 1080;
	const teamY = 570 + Math.ceil(stamps.length / 4) * 157;
	const routeY = teamY + 92 + Math.ceil(crew.length / 3) * 100;
	const footerY = routeY + 80 + Math.ceil(routes.length / 2) * 50;
	canvas.height = footerY + 205;
	const c = canvas.getContext("2d")!;
	function label(str: string, x: number, y: number, size: number, color = ink,
		align: CanvasTextAlign = "left", width = 935, heading = false) {
		c.fillStyle = color;
		c.textAlign = align;
		c.font = '700 ' + size + 'px "' + (heading ? "Unbounded" : "Golos Text") + '", sans-serif';
		c.fillText(str, x, y, width);
	}
	function ring(x: number, y: number, radius: number, color: string, width: number) {
		c.beginPath();
		c.arc(x,y,radius,0,Math.PI*2);
		c.strokeStyle = color;
		c.lineWidth = width;
		c.stroke();
	}
	function section(title: string, y: number, items: HTMLElement[]) {
		c.fillStyle = "#d6cdb6";
		c.fillRect(60,y-53,960,2);
		label(title,60,y,34,ink,"left",650,true);
		label(items.filter(earned).length + " / " + items.length,1020,y,31,ink,"right");
	}
	c.fillStyle = paper;
	c.fillRect(0,0,1080,canvas.height);
	c.fillStyle = ink;
	c.fillRect(0,0,1080,307);
	c.fillRect(0,footerY,1080,205);
	c.save();
	for (let r=120;r<560;r+=18) ring(923,154,r,"#ffdf9917",2);
	c.restore();
	c.strokeStyle = "#d8b979";
	c.lineWidth = 2;
	c.strokeRect(19,19,1042,canvas.height-38);
	const serial = value("[data-serial]");
	label("КВАНТОРИУМ   /   СвДЖД     •     "+value("[data-level]").toUpperCase(),60,76,28,gold,"left",730);
	label("Паспорт",58,155,62,paper,"left",735,true);
	label("путешественника",58,220,62,paper,"left",735,true);
	label("№ " + serial + "     •     " + new Date().toLocaleDateString("ru-RU"),60,272,27,gold);
	c.save();
	c.translate(815,46);
	c.scale(2.16,2.16);
	c.translate(50,50);
	c.rotate(.37);
	c.translate(-50,-50);
	ring(50,50,48,gold,1);
	c.setLineDash([1,3]);
	ring(50,50,43,gold,4);
	c.setLineDash([]);
	c.lineWidth = 1;
	for (const el of entries(".seal path")) {
		const path = new Path2D(el.getAttribute("d")!);
		if (el.hasAttribute("fill")) c.fill(path);
		else c.stroke(path);
	}
	c.restore();
	label(value("[data-rank]"),60,375,37,ink,"left",600,true);
	label(value("[data-total]"),1020,375,31,ink,"right");
	section("Находки",460,stamps);
	stamps.forEach((item,i) => {
		const x = 180 + i%4*240, y = 543 + Math.floor(i/4)*157;
		const found = earned(item);
		const color = found ? ["#146454","#ab3026","#28567e"][i%3] : muted;
		c.save();
		c.translate(x,y);
		c.rotate(i%3===1 ? .15 : -.15);
		if (found) ring(0,0,49,color,4);
		c.setLineDash([5,5]);
		ring(0,0,43,found ? color : "#bcb39e",2);
		c.setLineDash([]);
		if (found) {
			c.scale(1.65,1.65);
			c.translate(-20,-20);
			c.lineCap = c.lineJoin = "round";
			c.lineWidth = 2.6;
			c.stroke(new Path2D(item.querySelector("path")!.getAttribute("d")!));
		} else label("?",0,12,35,muted,"center");
		c.restore();
		label(found ? item.querySelector("b")!.textContent! : "№ "+(i+1),x,y+84,26,color,"center",226);
	});
	section("Команда",teamY,crew);
	crew.forEach((item,i) => {
		const x = 60 + i%3*324, y = teamY + 25 + Math.floor(i/3)*100;
		const found = earned(item);
		c.fillStyle = found ? (master ? "#e4e9ef" : "#dfede3") : "#f1ede1";
		c.beginPath();
		c.roundRect(x,y,312,88,16);
		c.fill();
		const name = item.querySelector("b")!;
		label(name.nextSibling!.textContent!.trim(),x+156,y+35,26,found ? ink : muted,"center",290);
		label(found ? name.textContent! : "?",x+156,y+68,23,found ? ink : muted,"center",286);
	});
	section("Маршрут",routeY,routes);
	routes.forEach((route,i) => {
		const x = 78 + i%2*486, y = routeY + 52 + Math.floor(i/2)*50;
		const found = earned(route);
		ring(x,y-9,12,found ? ink : "#bcb39e",3);
		if (found) ring(x,y-9,5,ink,6);
		label(route.textContent!,x+27,y,26,found ? ink : muted,"left",425);
	});
	label("Результат теста",60,footerY+70,27,gold);
	label(value("[data-result-name]"),1020,footerY+70,30,paper,"right",665);
	label("Код паспорта",60,footerY+151,27,gold);
	label(code,1020,footerY+151,40,paper,"right",680);
	const link = document.createElement("a");
	link.download = "kvantorium-passport-" + serial + ".png";
	link.href = canvas.toDataURL("image/png");
	if (!link.href.startsWith("data:image/png")) throw new Error("PNG unavailable");
	link.click();
}

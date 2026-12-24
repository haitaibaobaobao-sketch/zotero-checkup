// Zotero 体检 v1.0.1
// 检查 Word / WPS 的 Zotero 加载项、GB/T 7714 样式、数据目录；缺的加载项一键补齐。
// 作者：小猫Lolita日记
var ZoteroCheckup = {
	id: null,
	version: null,
	rootURI: null,
	initialized: false,
	addedIDs: ["zotero-checkup-menuitem", "zotero-checkup-sep"],

	init({ id, version, rootURI }) {
		if (this.initialized) return;
		this.id = id;
		this.version = version;
		this.rootURI = rootURI;
		this.initialized = true;
	},

	log(msg) {
		Zotero.debug("Zotero 体检: " + msg);
	},

	addToAllWindows() {
		for (let win of Zotero.getMainWindows()) {
			if (!win.ZoteroPane) continue;
			this.addToWindow(win);
		}
	},

	addToWindow(window) {
		let doc = window.document;
		if (doc.getElementById("zotero-checkup-menuitem")) return;
		let popup = doc.getElementById("menu_ToolsPopup");
		if (!popup) return;
		try {
			let sep = doc.createXULElement("menuseparator");
			sep.id = "zotero-checkup-sep";
			let item = doc.createXULElement("menuitem");
			item.id = "zotero-checkup-menuitem";
			item.setAttribute("label", "Zotero 体检…");
			item.addEventListener("command", () => {
				ZoteroCheckup.run(window);
			});
			popup.appendChild(sep);
			popup.appendChild(item);
		}
		catch (e) {
			this.log("addToWindow error: " + e);
		}
	},

	removeFromWindow(window) {
		let doc = window.document;
		for (let id of this.addedIDs) {
			try {
				let el = doc.getElementById(id);
				if (el) el.remove();
			}
			catch (e) {}
		}
	},

	removeFromAllWindows() {
		for (let win of Zotero.getMainWindows()) {
			if (!win.ZoteroPane) continue;
			this.removeFromWindow(win);
		}
	},

	// ===== 文件 / 环境小工具 =====
	_env(name) {
		try {
			if (Services.env && Services.env.get) return Services.env.get(name) || "";
		}
		catch (e) {}
		try {
			return Components.classes["@mozilla.org/process/environment;1"]
				.getService(Components.interfaces.nsIEnvironment).get(name) || "";
		}
		catch (e) {}
		return "";
	},

	_newFile(path) {
		let f = Components.classes["@mozilla.org/file/local;1"]
			.createInstance(Components.interfaces.nsIFile);
		f.initWithPath(path);
		return f;
	},

	_exists(path) {
		try { return this._newFile(path).exists(); }
		catch (e) { return false; }
	},

	_isDir(path) {
		try {
			let f = this._newFile(path);
			return f.exists() && f.isDirectory();
		}
		catch (e) { return false; }
	},

	_listDir(path) {
		let out = [];
		try {
			let d = this._newFile(path);
			if (!d.exists() || !d.isDirectory()) return out;
			let it = d.directoryEntries;
			while (it.hasMoreElements()) {
				let f = it.getNext().QueryInterface(Components.interfaces.nsIFile);
				out.push({ name: f.leafName, path: f.path, isDir: f.isDirectory() });
			}
		}
		catch (e) {}
		return out;
	},

	_ensureDir(path) {
		try {
			let f = this._newFile(path);
			if (f.exists()) return f.isDirectory();
			let parent = f.parent;
			if (parent && !parent.exists()) {
				if (!this._ensureDir(parent.path)) return false;
			}
			f.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o755);
			return true;
		}
		catch (e) {
			this.log("ensureDir fail: " + path + " " + e);
			return false;
		}
	},

	// ===== Word =====
	_wordStartupCandidates() {
		let a = [];
		let appdata = this._env("APPDATA");
		let pf = this._env("ProgramFiles") || this._env("ProgramW6432");
		let pf86 = this._env("ProgramFiles(x86)");
		if (appdata) a.push(appdata + "\\Microsoft\\Word\\STARTUP");
		for (let root of [pf, pf86]) {
			if (!root) continue;
			for (let v of ["Office16", "Office15", "Office14", "Office12"]) {
				a.push(root + "\\Microsoft Office\\root\\" + v + "\\STARTUP");
				a.push(root + "\\Microsoft Office\\" + v + "\\STARTUP");
			}
		}
		return [...new Set(a)];
	},

	_detectWord() {
		let dirs = this._wordStartupCandidates().filter(p => this._isDir(p));
		let exe = null;
		let pf = this._env("ProgramFiles") || this._env("ProgramW6432");
		let pf86 = this._env("ProgramFiles(x86)");
		for (let root of [pf, pf86]) {
			if (!root) continue;
			for (let v of ["Office16", "Office15", "Office14", "Office12"]) {
				for (let c of [
					root + "\\Microsoft Office\\root\\" + v + "\\WINWORD.EXE",
					root + "\\Microsoft Office\\" + v + "\\WINWORD.EXE",
				]) {
					if (this._exists(c)) { exe = c; break; }
				}
				if (exe) break;
			}
			if (exe) break;
		}
		return { dirs, exe, present: dirs.length > 0 || !!exe };
	},

	// ===== WPS =====
	_wpsDirs() {
		let appdata = this._env("APPDATA");
		let local = this._env("LOCALAPPDATA");
		let pf = this._env("ProgramFiles") || this._env("ProgramW6432");
		let pf86 = this._env("ProgramFiles(x86)");
		let out = [];
		if (appdata) out.push(appdata + "\\kingsoft\\wps\\startup");
		let roots = [];
		for (let base of [local, appdata]) {
			if (!base) continue;
			roots.push(base + "\\Kingsoft\\WPS Office");
			roots.push(base + "\\kingsoft\\WPS Office");
		}
		if (pf) roots.push(pf + "\\WPS Office", pf + "\\Kingsoft\\WPS Office");
		if (pf86) roots.push(pf86 + "\\WPS Office", pf86 + "\\Kingsoft\\WPS Office");
		for (let dr of ["C", "D", "E", "F"]) roots.push(dr + ":\\WPS Office");
		for (let r of roots) {
			if (!this._isDir(r)) continue;
			out.push(r + "\\office6\\startup");
			for (let e of this._listDir(r)) {
				if (e.isDir) out.push(e.path + "\\office6\\startup");
			}
		}
		out = [...new Set(out)].filter(p => this._isDir(p));
		let hasKingsoft = !!(appdata && this._isDir(appdata + "\\kingsoft\\wps"));
		return { dirs: out, present: out.length > 0 || hasKingsoft };
	},

	// ===== Zotero 自带的 Zotero.dotm =====
	_zoteroInstallDirs() {
		let out = [];
		try {
			let f = Services.dirsvc.get("XREExeF", Components.interfaces.nsIFile);
			out.push(f.parent.path);
		}
		catch (e) {}
		try {
			let f = Services.dirsvc.get("GreD", Components.interfaces.nsIFile);
			out.push(f.path);
		}
		catch (e) {}
		out.push("C:\\Program Files\\Zotero", "C:\\Program Files (x86)\\Zotero");
		return [...new Set(out)];
	},

	_findSourceDotm() {
		for (let d of this._zoteroInstallDirs()) {
			for (let rel of [
				"\\integration\\word-for-windows\\Zotero.dotm",
				"\\app\\integration\\word-for-windows\\Zotero.dotm",
				"\\extensions\\zoteroWinWordIntegration@zotero.org\\install\\Zotero.dotm",
			]) {
				if (this._exists(d + rel)) return d + rel;
			}
		}
		return null;
	},

	// ===== GB/T 7714 样式 =====
	_checkStyle() {
		try {
			let styles = Object.values(Zotero.Styles.getVisible());
			let found = [];
			for (let s of styles) {
				let id = (s.styleID || "") + " " + (s.title || "");
				if (/7714/.test(id)) found.push(s.title || s.styleID || "GB/T 7714");
			}
			return { total: styles.length, found };
		}
		catch (e) {
			this.log("style check err: " + e);
			return { total: -1, found: [] };
		}
	},

	// ===== 报告 =====
	_buildReport() {
		let lines = [];
		let fixes = { word: false, wps: false };
		let dotm = this._findSourceDotm();
		let word = this._detectWord();
		let wps = this._wpsDirs();
		let style = this._checkStyle();
		let dataDir = "";
		try { dataDir = Zotero.DataDirectory.dir; }
		catch (e) {}

		lines.push("Zotero 体检 v" + this.version);
		lines.push("");
		lines.push("✓ Zotero " + (Zotero.version || ""));
		lines.push((dataDir && this._isDir(dataDir) ? "✓" : "✗") + " 数据目录：" + (dataDir || "未知"));
		lines.push(dotm ? "✓ Zotero 自带 Zotero.dotm：正常" : "✗ Zotero 自带 Zotero.dotm：找不到（可能被安全软件删了，需要重装 Zotero）");

		// Word
		if (!word.present) {
			lines.push("– 没有检测到 Microsoft Word（跳过）");
		}
		else {
			let has = word.dirs.filter(d => this._exists(d + "\\Zotero.dotm"));
			if (has.length) {
				lines.push("✓ Word 加载项：正常");
			}
			else {
				lines.push("✗ Word 加载项：没找到 Zotero.dotm");
				if (word.dirs.length) lines.push("    启动文件夹：" + word.dirs[0]);
				if (dotm) fixes.word = true;
			}
		}

		// WPS
		if (!wps.present) {
			lines.push("– 没有检测到 WPS（跳过）");
		}
		else {
			let has = wps.dirs.filter(d => this._exists(d + "\\Zotero.dotm"));
			if (has.length) {
				lines.push("✓ WPS 加载项：正常");
			}
			else {
				lines.push("✗ WPS 加载项：没找到 Zotero.dotm");
				if (wps.dirs.length) lines.push("    启动文件夹：" + wps.dirs[0]);
				if (dotm) fixes.wps = true;
			}
		}

		// GB/T 7714
		if (style.total < 0) {
			lines.push("– 样式检查：读取样式列表失败");
		}
		else if (style.found.length) {
			lines.push("✓ 国标样式：已装 " + style.found[0]);
		}
		else {
			lines.push("✗ 国标样式：没找到 GB/T 7714 样式（Zotero 编辑 → 设置 → 引用 → 获取更多样式，搜 7714 装）");
		}

		let names = [];
		if (fixes.word) names.push("Word 加载项");
		if (fixes.wps) names.push("WPS 加载项");
		if (names.length) {
			lines.push("");
			lines.push("可以一键修复：" + names.join("、") + "（把 Zotero 自带的 Zotero.dotm 复制到启动文件夹）");
		}
		return { text: lines.join("\n"), fixes, dotm, word, wps };
	},

	// ===== 修复 =====
	_applyFixes(rep) {
		let out = [];
		if (!rep.dotm) return "找不到 Zotero 自带的 Zotero.dotm，没法修复。请重装 Zotero。";
		let appdata = this._env("APPDATA");

		if (rep.fixes.word) {
			let target = appdata ? (appdata + "\\Microsoft\\Word\\STARTUP") : (rep.word.dirs[0] || "");
			if (target && this._ensureDir(target)) {
				try {
					let dest = this._newFile(target + "\\Zotero.dotm");
					if (!dest.exists()) {
						this._newFile(rep.dotm).copyTo(this._newFile(target), "Zotero.dotm");
						out.push("✓ Word 加载项已补上 → " + target);
					}
					else {
						out.push("Word 加载项已存在，不用修");
					}
				}
				catch (e) {
					out.push("✗ Word 加载项复制失败：" + e);
				}
			}
			else {
				out.push("✗ Word 启动文件夹不可用，复制失败");
			}
		}

		if (rep.fixes.wps) {
			let target = appdata ? (appdata + "\\kingsoft\\wps\\startup") : (rep.wps.dirs[0] || "");
			if (target && this._ensureDir(target)) {
				try {
					let dest = this._newFile(target + "\\Zotero.dotm");
					if (!dest.exists()) {
						this._newFile(rep.dotm).copyTo(this._newFile(target), "Zotero.dotm");
						out.push("✓ WPS 加载项已补上 → " + target);
					}
					else {
						out.push("WPS 加载项已存在，不用修");
					}
				}
				catch (e) {
					out.push("✗ WPS 加载项复制失败：" + e);
				}
			}
			else {
				out.push("✗ WPS 启动文件夹不可用，复制失败");
			}
		}

		out.push("");
		out.push("改完要完全退出 Word / WPS 再重新打开才生效。WPS 里要是还没有 Zotero 标签，是没装 VBA 支持（WPS 需要 VBA 环境才能跑加载项）。");
		return out.join("\n");
	},

	// ===== 入口 =====
	run(window) {
		try {
			let rep = this._buildReport();
			let P = Services.prompt;
			if (rep.fixes.word || rep.fixes.wps) {
				let flags = P.BUTTON_POS_0 * P.BUTTON_TITLE_IS_STRING
					+ P.BUTTON_POS_1 * P.BUTTON_TITLE_IS_STRING;
				let r = P.confirmEx(window, "Zotero 体检", rep.text, flags, "一键修复", "关闭", null, null, {});
				if (r === 0) {
					let res = this._applyFixes(rep);
					P.alert(window, "Zotero 体检", res);
				}
			}
			else {
				let flags = P.BUTTON_POS_0 * P.BUTTON_TITLE_IS_STRING;
				P.confirmEx(window, "Zotero 体检", rep.text, flags, "关闭", null, null, null, {});
			}
		}
		catch (e) {
			this.log("run error: " + e);
			try { Services.prompt.alert(window, "Zotero 体检", "出错了：" + e); }
			catch (e2) {}
		}
	},
};

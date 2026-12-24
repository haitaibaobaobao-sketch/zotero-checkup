var ZoteroCheckup;

function log(msg) {
	Zotero.debug("Zotero 体检: " + msg);
}

function install() {
	log("Installed");
}

async function startup({ id, version, rootURI }) {
	log("Starting " + version);
	Services.scriptloader.loadSubScript(rootURI + "checkup.js");
	ZoteroCheckup.init({ id, version, rootURI });
	ZoteroCheckup.addToAllWindows();

	// 开发自测（只有设置了 extensions.zotero.checkup.autotest 才跑，平时不走）
	try {
		if (Services.prefs.getBoolPref("extensions.zotero.checkup.autotest", false)) {
			setTimeout(() => {
				try {
					let win = Zotero.getMainWindow();
					let item = win.document.getElementById("zotero-checkup-menuitem");
					log("AUTOTEST menuitem=" + (item ? item.getAttribute("label") : "MISSING"));
					let rep = ZoteroCheckup._buildReport();
					log("AUTOTEST report:\n" + rep.text);
					log("AUTOTEST fixes=" + JSON.stringify(rep.fixes));
					log("AUTOTEST dotm=" + rep.dotm);
					if (Services.prefs.getBoolPref("extensions.zotero.checkup.autofix", false)) {
						let res = ZoteroCheckup._applyFixes(rep);
						log("AUTOTEST fixresult:\n" + res);
					}
				}
				catch (e) {
					log("AUTOTEST err " + e);
				}
			}, 5000);
		}
	}
	catch (e) {}
}

function onMainWindowLoad({ window }) {
	ZoteroCheckup.addToWindow(window);
}

function onMainWindowUnload({ window }) {
	ZoteroCheckup.removeFromWindow(window);
}

function shutdown() {
	if (ZoteroCheckup) {
		ZoteroCheckup.removeFromAllWindows();
	}
	ZoteroCheckup = undefined;
}

function uninstall() {
	log("Uninstalled");
}

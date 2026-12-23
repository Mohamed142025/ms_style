// Email Account list: Frappe's indicator for an account that is neither the default inbox nor the
// default sending account applies "default_outgoing,=,No|default_incoming=No" - the second part
// lacks its commas, so clicking the indicator shows "Invalid filter: default_incoming=No".
// Same indicator, with every part written as field,=,value. When Frappe fixes it, this changes nothing.
(function () {
	const settings = frappe.listview_settings["Email Account"];
	if (!settings || typeof settings.get_indicator !== "function" || settings.__ms_style_filter_fix) return;
	const original = settings.get_indicator;
	settings.get_indicator = function (doc) {
		const out = original.call(this, doc);
		if (Array.isArray(out) && typeof out[2] === "string") {
			out[2] = out[2]
				.split("|")
				.map((part) => (part.includes(",") ? part : part.replace(/^([a-z_]+)=(.*)$/, "$1,=,$2")))
				.join("|");
		}
		return out;
	};
	settings.__ms_style_filter_fix = true;
})();

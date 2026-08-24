// Copyright (c) 2026, Safdar Ali and contributors
// For license information, please see license.txt

frappe.ui.form.on('Sample Forms', {
	refresh: function(frm) {
		frm.set_query("fabric", function() {
			return {
				filters: {
					"item_group": "Fabric"
				}
			};
		});
	}
});

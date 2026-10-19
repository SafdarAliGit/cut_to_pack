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
		frm.set_query("sample_type", function() {
			return {
				query: "cut_to_pack.cut_to_pack.doctype.sample_forms.sample_forms.get_sample_types",
				filters: {
					"customer": frm.doc.customer
				}
			};
		});
	},
	customer: function(frm) {
		if (frm.doc.sample_type) {
			frm.set_value("sample_type", "");
		}
		set_target_date(frm);
	},
	sample_type: function(frm) {
		set_target_date(frm);
	}
});

function set_target_date(frm) {
	if (!frm.doc.customer || !frm.doc.sample_type) return;

	frappe.call({
		method: "cut_to_pack.cut_to_pack.doctype.sample_forms.sample_forms.get_routing_days",
		args: {
			customer: frm.doc.customer,
			sample_type: frm.doc.sample_type
		},
		callback: function(r) {
			if (r.message === null || r.message === undefined) return;
			frm.set_value("target_date", frappe.datetime.add_days(frappe.datetime.get_today(), r.message));
		}
	});
}
